import Dexie, { type EntityTable } from 'dexie'
import type { AppSettings, Plan, Tombstone, UserProfile, WorkoutLog } from '@/types'

export type StoredProfile = UserProfile & { id: string; updatedAt?: number }

export type FitPlanDb = Dexie & {
  profile: EntityTable<StoredProfile, 'id'>
  plans: EntityTable<Plan, 'id'>
  logs: EntityTable<WorkoutLog, 'id'>
  settings: EntityTable<AppSettings, 'id'>
  tombstones: EntityTable<Tombstone, 'key'>
}

/** Фабрика нужна для тестов «двух устройств» — приложение использует имя fitplan */
export function createDb(name = 'fitplan'): FitPlanDb {
  const instance = new Dexie(name) as FitPlanDb
  instance.version(1).stores({
    profile: 'id',
    plans: 'id, createdAt',
    logs: '++id, date, planDayId',
    settings: 'id',
  })
  instance.version(2).stores({
    profile: 'id',
    plans: 'id, createdAt',
    logs: '++id, date, planDayId, uuid',
    settings: 'id',
    tombstones: 'key',
  })
  return instance
}

export const db = createDb('fitplan')

/** Событие «данные изменились» — на него подписывается синхронизация (без циклических импортов) */
export const dataEvents = new EventTarget()
const notify = (target: FitPlanDb) => {
  if (target === db) dataEvents.dispatchEvent(new Event('change'))
}

export const PROFILE_ID = 'me'
export const SETTINGS_ID = 'app'
export const TOMBSTONE_TTL_MS = 90 * 86_400_000

export function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export const syncKey = {
  profile: () => 'profile:me',
  plan: (id: string) => `plan:${id}`,
  log: (uuid: string) => `log:${uuid}`,
}

export async function saveProfile(profile: UserProfile, target: FitPlanDb = db): Promise<void> {
  await target.profile.put({ ...profile, id: PROFILE_ID, updatedAt: Date.now() })
  notify(target)
}

export async function addTombstone(target: FitPlanDb, key: string, deletedAt = Date.now()): Promise<void> {
  await target.tombstones.put({ key, deletedAt })
}

/** Сохраняет план как активный (старые планы удаляются с tombstone, история тренировок остаётся) */
export async function setActivePlan(plan: Plan, target: FitPlanDb = db): Promise<void> {
  await target.transaction('rw', target.plans, target.settings, target.tombstones, async () => {
    const old = await target.plans.toArray()
    const now = Date.now()
    for (const p of old) {
      if (p.id !== plan.id) await target.tombstones.put({ key: syncKey.plan(p.id), deletedAt: now })
    }
    await target.plans.where('id').notEqual(plan.id).delete()
    await target.plans.put({ ...plan, updatedAt: plan.updatedAt ?? now })
    const current = await target.settings.get(SETTINGS_ID)
    await target.settings.put({ ...(current ?? { id: SETTINGS_ID }), activePlanId: plan.id })
  })
  notify(target)
}

export async function updateSettings(patch: Partial<AppSettings>, target: FitPlanDb = db): Promise<void> {
  const current = await target.settings.get(SETTINGS_ID)
  await target.settings.put({ ...(current ?? { id: SETTINGS_ID }), ...patch })
}

export async function addLog(log: WorkoutLog, target: FitPlanDb = db): Promise<number> {
  const now = Date.now()
  const id = (await target.logs.add({ ...log, uuid: log.uuid ?? newId(), updatedAt: log.updatedAt ?? now })) as number
  notify(target)
  return id
}

export async function deleteLog(id: number, target: FitPlanDb = db): Promise<void> {
  await target.transaction('rw', target.logs, target.tombstones, async () => {
    const log = await target.logs.get(id)
    if (log?.uuid) await target.tombstones.put({ key: syncKey.log(log.uuid), deletedAt: Date.now() })
    await target.logs.delete(id)
  })
  notify(target)
}

/** Проставляет uuid/updatedAt записям, созданным до появления синхронизации */
export async function ensureSyncFields(target: FitPlanDb = db): Promise<void> {
  const now = Date.now()
  await target.transaction('rw', target.profile, target.plans, target.logs, async () => {
    await target.profile.toCollection().modify((p) => {
      if (!p.updatedAt) p.updatedAt = now
    })
    await target.plans.toCollection().modify((p) => {
      if (!p.updatedAt) p.updatedAt = now
    })
    await target.logs.toCollection().modify((l) => {
      if (!l.uuid) l.uuid = newId()
      if (!l.updatedAt) l.updatedAt = now
    })
  })
}

export async function resetAllData(): Promise<void> {
  await db.transaction('rw', db.profile, db.plans, db.logs, db.settings, db.tombstones, async () => {
    await Promise.all([db.profile.clear(), db.plans.clear(), db.logs.clear(), db.settings.clear(), db.tombstones.clear()])
  })
}
