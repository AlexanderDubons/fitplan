import type { ExerciseLog, SetLog, WorkoutLog } from '@/types'
import { weekStart } from './format'

export interface SessionPoint {
  date: number
  volume: number
  maxWeight: number
  sets: number
}

export function setVolume(s: SetLog): number {
  return s.completed ? s.weight * s.reps : 0
}

export function logVolume(log: WorkoutLog): number {
  return log.exercises.reduce((sum, ex) => sum + ex.sets.reduce((s, set) => s + setVolume(set), 0), 0)
}

export function logSets(log: WorkoutLog): number {
  return log.exercises.reduce((sum, ex) => sum + ex.sets.filter((s) => s.completed).length, 0)
}

/** Прогресс по упражнению: одна точка на тренировку */
export function exerciseProgress(logs: WorkoutLog[], exerciseId: string): SessionPoint[] {
  const points: SessionPoint[] = []
  for (const log of logs) {
    const ex = log.exercises.find((e) => e.exerciseId === exerciseId)
    if (!ex) continue
    const completed = ex.sets.filter((s) => s.completed)
    if (completed.length === 0) continue
    points.push({
      date: log.date,
      volume: completed.reduce((s, set) => s + setVolume(set), 0),
      maxWeight: Math.max(...completed.map((s) => s.weight)),
      sets: completed.length,
    })
  }
  return points.sort((a, b) => a.date - b.date)
}

export interface WeekPoint {
  weekStart: number
  volume: number
  workouts: number
}

/** Суммарный объём по неделям (последние N недель, включая пустые) */
export function weeklyVolume(logs: WorkoutLog[], weeks = 8): WeekPoint[] {
  const sorted = [...logs].sort((a, b) => a.date - b.date)
  const last = sorted.length > 0 ? sorted[sorted.length - 1]!.date : Date.now()
  const currentWeek = weekStart(Date.now())
  const endWeek = Math.max(weekStart(last), currentWeek)
  const points: WeekPoint[] = []
  for (let i = weeks - 1; i >= 0; i--) {
    const start = endWeek - i * 7 * 86_400_000
    points.push({ weekStart: start, volume: 0, workouts: 0 })
  }
  for (const log of sorted) {
    const ws = weekStart(log.date)
    const p = points.find((x) => x.weekStart === ws)
    if (!p) continue
    p.volume += logVolume(log)
    p.workouts += 1
  }
  return points
}

/** Последний лог по упражнению — чтобы подсказать вес на следующей тренировке */
export function lastLogForExercise(logs: WorkoutLog[], exerciseId: string): ExerciseLog | undefined {
  let best: ExerciseLog | undefined
  let bestDate = 0
  for (const log of logs) {
    for (const ex of log.exercises) {
      if (ex.exerciseId !== exerciseId) continue
      if (log.date > bestDate) {
        best = ex
        bestDate = log.date
      }
    }
  }
  return best
}

export function totals(logs: WorkoutLog[]): { workouts: number; volume: number; sets: number } {
  return logs.reduce(
    (acc, log) => ({ workouts: acc.workouts + 1, volume: acc.volume + logVolume(log), sets: acc.sets + logSets(log) }),
    { workouts: 0, volume: 0, sets: 0 },
  )
}

/** Сколько недель подряд есть тренировки (до текущей) */
export function streakWeeks(logs: WorkoutLog[]): number {
  if (logs.length === 0) return 0
  const weeks = new Set(logs.map((l) => weekStart(l.date)))
  let cursor = weekStart(Date.now())
  if (!weeks.has(cursor)) cursor -= 7 * 86_400_000 // текущая неделя может быть пустой
  let streak = 0
  while (weeks.has(cursor)) {
    streak += 1
    cursor -= 7 * 86_400_000
  }
  return streak
}
