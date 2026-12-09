import { getExercise } from '@/data/exercises'
import {
  SETUP_SEC_PER_EXERCISE,
  WARMUP_MINUTES,
  getReps,
  getRest,
  getRpe,
  getSets,
  getTimeReps,
  isTimeBased,
  setDurationSec,
} from '@/data/rules'
import type { Exercise, ExerciseRole, Plan, PlanDay, PlanExercise, UserProfile } from '@/types'

export interface Pick {
  exercise: Exercise
  role: ExerciseRole
}

/** Подгонка дня под бюджет времени: меньше подходов и/или короче отдых */
export interface DayFit {
  setDelta: number
  restCap: number | null
}

export const DEFAULT_FIT: DayFit = { setDelta: 0, restCap: null }

/** Параметры одного упражнения в плане для конкретной недели */
export function toPlanExercise(p: Pick, profile: UserProfile, week: number, isDeload: boolean, fit: DayFit = DEFAULT_FIT): PlanExercise {
  let sets = getSets(profile.goal, p.role, profile.experience, profile.sessionLength, week, isDeload)
  if (!isDeload && fit.setDelta < 0) sets = Math.max(2, sets + fit.setDelta)
  const reps = isTimeBased(p.exercise.id)
    ? getTimeReps(profile.experience)
    : getReps(profile.goal, p.role, profile.experience)
  const rpe = getRpe(profile.goal, profile.experience, week, isDeload)
  let restSec = getRest(p.exercise.defaultRestSec, p.role, profile.goal, profile.sessionLength)
  if (fit.restCap !== null) restSec = Math.min(restSec, fit.restCap)
  return { exerciseId: p.exercise.id, sets, reps, rpe, restSec, role: p.role }
}

interface ResolvedItem {
  exercise: Exercise
  sets: number
  restSec: number
  role: ExerciseRole
}

export function resolvePlanExercise(p: PlanExercise): ResolvedItem | null {
  const exercise = getExercise(p.exerciseId)
  if (!exercise) return null
  return { exercise, sets: p.sets, restSec: p.restSec, role: p.role }
}

/** Оценка длительности тренировки в минутах (отдых — между подходами, без отдыха после последнего) */
export function estimateMinutes(items: ResolvedItem[]): number {
  let sec = WARMUP_MINUTES * 60
  for (const it of items) {
    const perSet = setDurationSec(it.role) * (it.exercise.unilateral ? 1.8 : 1)
    sec += it.sets * perSet + Math.max(0, it.sets - 1) * it.restSec + SETUP_SEC_PER_EXERCISE
  }
  return Math.round(sec / 60)
}

export function estimateDayMinutes(exercises: PlanExercise[]): number {
  const items = exercises.map(resolvePlanExercise).filter((x): x is ResolvedItem => x !== null)
  return estimateMinutes(items)
}

/** Следующий день плана: первый по порядку, который ещё не выполнен */
export function getNextDay(plan: Plan, completedDayIds: Set<string>): PlanDay | undefined {
  return plan.days.find((d) => !completedDayIds.has(d.id))
}

export function getPlanDay(plan: Plan, dayId: string): PlanDay | undefined {
  return plan.days.find((d) => d.id === dayId)
}

export function getDaysOfWeek(plan: Plan, week: number): PlanDay[] {
  return plan.days.filter((d) => d.week === week)
}
