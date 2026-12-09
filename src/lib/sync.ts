import type { Plan, Tombstone, UserProfile, WorkoutLog } from '@/types'
import type { FitPlanDb } from './db'
import { PROFILE_ID, SETTINGS_ID, TOMBSTONE_TTL_MS, ensureSyncFields, syncKey, updateSettings } from './db'

// ───────────────────────── Модель синхронизации ─────────────────────────
// Local-first: каждое устройство хранит всё в IndexedDB, при синхронизации
// обменивается с сервером записями вида {kind, key, updatedAt, data}.
// Конфликты решаются по принципу last-write-wins (updatedAt), удаления — через tombstones.

export type SyncKind = 'profile' | 'plan' | 'log'

export interface RemoteRecord<T = unknown> {
  kind: SyncKind
  key: string
  updatedAt: number
  data: T
}

export interface SyncRepo {
  pull(): Promise<{ records: RemoteRecord[]; tombstones: Tombstone[] }>
  push(records: RemoteRecord[], tombstones: Tombstone[]): Promise<void>
}

export interface Versioned<T> {
  key: string
  updatedAt: number
  data: T
}

export interface MergeResult<T> {
  toPush: Versioned<T>[]
  toApply: Versioned<T>[]
  toDeleteLocal: string[]
}

/** Чистая функция слияния: сравнивает локальные и удалённые версии с учётом tombstones */
export function mergeRecords<T>(local: Versioned<T>[], remote: Versioned<T>[], tombstones: Map<string, number>): MergeResult<T> {
  const localMap = new Map(local.map((v) => [v.key, v]))
  const remoteMap = new Map(remote.map((v) => [v.key, v]))
  const result: MergeResult<T> = { toPush: [], toApply: [], toDeleteLocal: [] }
  const alive = (v: Versioned<T> | undefined, tomb: number | undefined) => !!v && (tomb === undefined || v.updatedAt > tomb)

  for (const key of new Set([...localMap.keys(), ...remoteMap.keys()])) {
    const tomb = tombstones.get(key)
    const l = localMap.get(key)
    const r = remoteMap.get(key)
    const lAlive = alive(l, tomb)
    const rAlive = alive(r, tomb)
    if (l && !lAlive) result.toDeleteLocal.push(key)
    if (!lAlive && !rAlive) continue
    if (lAlive && !rAlive) {
      result.toPush.push(l as Versioned<T>)
    } else if (!lAlive && rAlive) {
      result.toApply.push(r as Versioned<T>)
    } else if (r!.updatedAt > l!.updatedAt) {
      result.toApply.push(r!)
    } else if (l!.updatedAt > r!.updatedAt) {
      result.toPush.push(l!)
    }
  }
  return result
}

export interface SyncReport {
  pulled: number
  pushed: number
  applied: number
  deleted: number
  tombstones: number
}

export const stripProfile = (p: UserProfile & { id?: string; updatedAt?: number }): UserProfile => {
  const { id: _id, updatedAt: _u, ...rest } = p
  return rest
}

export const stripLog = (l: WorkoutLog): WorkoutLog => ({ ...l, id: undefined })

export async function applyRemoteLog(target: FitPlanDb, log: WorkoutLog, updatedAt: number): Promise<void> {
  const clean: WorkoutLog = { ...log, id: undefined, updatedAt }
  const uuid = log.uuid
  if (!uuid) return
  const existing = await target.logs.where('uuid').equals(uuid).first()
  if (existing) await target.logs.put({ ...clean, id: existing.id })
  else await target.logs.add(clean)
}

/** Полный цикл синхронизации: pull → merge → apply → push */
export async function syncAll(deps: { db: FitPlanDb; repo: SyncRepo; now?: number }): Promise<SyncReport> {
  const { db, repo } = deps
  const now = deps.now ?? Date.now()
  await ensureSyncFields(db)

  const remote = await repo.pull()
  const report: SyncReport = { pulled: remote.records.length, pushed: 0, applied: 0, deleted: 0, tombstones: 0 }

  // 1. Tombstones: забираем удалённые на сервере, чистим устаревшие локальные
  const localTomb = new Map((await db.tombstones.toArray()).map((t) => [t.key, t.deletedAt]))
  for (const t of remote.tombstones) {
    if ((localTomb.get(t.key) ?? 0) < t.deletedAt) {
      localTomb.set(t.key, t.deletedAt)
      await db.tombstones.put(t)
    }
  }
  await db.tombstones.filter((t) => now - t.deletedAt > TOMBSTONE_TTL_MS).delete()

  // 2. Локальное состояние
  const profileRow = await db.profile.get(PROFILE_ID)
  const localProfile: Versioned<UserProfile & { updatedAt?: number }>[] = profileRow
    ? [{ key: syncKey.profile(), updatedAt: profileRow.updatedAt ?? 0, data: profileRow }]
    : []
  const localPlans: Versioned<Plan>[] = (await db.plans.toArray()).map((p) => ({ key: syncKey.plan(p.id), updatedAt: p.updatedAt ?? 0, data: p }))
  const localLogs: Versioned<WorkoutLog>[] = (await db.logs.toArray())
    .filter((l) => !!l.uuid)
    .map((l) => ({ key: syncKey.log(l.uuid!), updatedAt: l.updatedAt ?? 0, data: l }))
  const remoteOf = <T>(kind: SyncKind): Versioned<T>[] =>
    remote.records.filter((r) => r.kind === kind).map((r) => ({ key: r.key, updatedAt: r.updatedAt, data: r.data as T }))

  // 3. Профиль
  const pm = mergeRecords(localProfile, remoteOf<UserProfile & { updatedAt?: number }>('profile'), localTomb)
  for (const v of pm.toApply) {
    await db.profile.put({ ...stripProfile(v.data), id: PROFILE_ID, updatedAt: v.updatedAt })
    report.applied += 1
  }

  // 4. Планы
  const planMerge = mergeRecords(localPlans, remoteOf<Plan>('plan'), localTomb)
  for (const v of planMerge.toApply) {
    await db.plans.put({ ...v.data, updatedAt: v.updatedAt })
    report.applied += 1
  }
  for (const key of planMerge.toDeleteLocal) {
    await db.plans.delete(key.slice('plan:'.length))
    report.deleted += 1
  }

  // 5. Тренировки
  const logMerge = mergeRecords(localLogs, remoteOf<WorkoutLog>('log'), localTomb)
  for (const v of logMerge.toApply) {
    await applyRemoteLog(db, v.data, v.updatedAt)
    report.applied += 1
  }
  for (const key of logMerge.toDeleteLocal) {
    await db.logs.where('uuid').equals(key.slice('log:'.length)).delete()
    report.deleted += 1
  }

  // 6. Инвариант: один активный план (самый свежий при расхождении устройств)
  let allPlans = await db.plans.toArray()
  if (allPlans.length > 1) {
    allPlans = allPlans.sort((a, b) => (b.updatedAt ?? 0) - (a.updatedAt ?? 0))
    for (const p of allPlans.slice(1)) {
      await db.plans.delete(p.id)
      await db.tombstones.put({ key: syncKey.plan(p.id), deletedAt: now })
      report.deleted += 1
    }
  }
  const active = (await db.plans.toArray())[0]
  const settings = await db.settings.get(SETTINGS_ID)
  if (settings?.activePlanId !== active?.id) await updateSettings({ activePlanId: active?.id }, db)

  // 7. Push: локально изменённое + все tombstones
  const toPush: RemoteRecord[] = [
    ...pm.toPush.map((v) => ({ kind: 'profile' as const, key: v.key, updatedAt: v.updatedAt, data: stripProfile(v.data) })),
    ...planMerge.toPush.map((v) => ({ kind: 'plan' as const, key: v.key, updatedAt: v.updatedAt, data: v.data })),
    ...logMerge.toPush.map((v) => ({ kind: 'log' as const, key: v.key, updatedAt: v.updatedAt, data: stripLog(v.data) })),
  ]
  const tombstones = (await db.tombstones.toArray()).filter((t) => now - t.deletedAt <= TOMBSTONE_TTL_MS)
  await repo.push(toPush, tombstones)
  report.pushed = toPush.length
  report.tombstones = tombstones.length

  await updateSettings({ lastSyncAt: now }, db)
  return report
}
