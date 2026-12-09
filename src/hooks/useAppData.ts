import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { db, PROFILE_ID, SETTINGS_ID } from '@/lib/db'
import type { AppSettings, Plan, UserProfile, WorkoutLog } from '@/types'

/**
 * useLiveQuery возвращает defaultValue, пока запрос не выполнен,
 * поэтому null = «ещё загружается», undefined = «не найдено».
 */

export function useProfile(): { profile: UserProfile | null; loading: boolean } {
  const row = useLiveQuery(() => db.profile.get(PROFILE_ID), [], null)
  return { profile: row ?? null, loading: row === null }
}

export function useSettings(): { settings: AppSettings; loading: boolean } {
  const row = useLiveQuery(() => db.settings.get(SETTINGS_ID), [], null)
  return { settings: row ?? { id: SETTINGS_ID }, loading: row === null }
}

export function useActivePlan(): { plan: Plan | null; loading: boolean } {
  const plan = useLiveQuery(async () => {
    const s = await db.settings.get(SETTINGS_ID)
    if (!s?.activePlanId) return null
    return (await db.plans.get(s.activePlanId)) ?? null
  }, [], undefined)
  return { plan: plan ?? null, loading: plan === undefined }
}

export function useLogs(): { logs: WorkoutLog[]; loading: boolean } {
  const logs = useLiveQuery(() => db.logs.orderBy('date').toArray(), [], null)
  const sorted = useMemo(() => (logs ? [...logs].sort((a, b) => a.date - b.date) : []), [logs])
  return { logs: sorted, loading: logs === null }
}

export function useCompletedDayIds(logs: WorkoutLog[]): Set<string> {
  return useMemo(() => new Set(logs.map((l) => l.planDayId).filter((x): x is string => !!x)), [logs])
}
