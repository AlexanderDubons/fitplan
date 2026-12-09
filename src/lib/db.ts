import Dexie, { type EntityTable } from 'dexie'
import type { AppSettings, Plan, UserProfile, WorkoutLog } from '@/types'

export type StoredProfile = UserProfile & { id: string }

export const db = new Dexie('fitplan') as Dexie & {
  profile: EntityTable<StoredProfile, 'id'>
  plans: EntityTable<Plan, 'id'>
  logs: EntityTable<WorkoutLog, 'id'>
  settings: EntityTable<AppSettings, 'id'>
}

db.version(1).stores({
  profile: 'id',
  plans: 'id, createdAt',
  logs: '++id, date, planDayId',
  settings: 'id',
})

export const PROFILE_ID = 'me'
export const SETTINGS_ID = 'app'

export async function saveProfile(profile: UserProfile): Promise<void> {
  await db.profile.put({ ...profile, id: PROFILE_ID })
}

/** Сохраняет план как активный (старые планы удаляются, история тренировок остаётся) */
export async function setActivePlan(plan: Plan): Promise<void> {
  await db.transaction('rw', db.plans, db.settings, async () => {
    await db.plans.where('id').notEqual(plan.id).delete()
    await db.plans.put(plan)
    const current = await db.settings.get(SETTINGS_ID)
    await db.settings.put({ ...(current ?? { id: SETTINGS_ID }), activePlanId: plan.id })
  })
}

export async function updateSettings(patch: Partial<AppSettings>): Promise<void> {
  const current = await db.settings.get(SETTINGS_ID)
  await db.settings.put({ ...(current ?? { id: SETTINGS_ID }), ...patch })
}

export async function addLog(log: WorkoutLog): Promise<number> {
  const id = (await db.logs.add(log)) as number
  return id
}

export async function deleteLog(id: number): Promise<void> {
  await db.logs.delete(id)
}

export async function resetAllData(): Promise<void> {
  await db.transaction('rw', db.profile, db.plans, db.logs, db.settings, async () => {
    await Promise.all([db.profile.clear(), db.plans.clear(), db.logs.clear(), db.settings.clear()])
  })
}
