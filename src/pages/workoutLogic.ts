import { useEffect, useState } from 'react'
import type { WorkoutLog } from '@/types'
import { lastLogForExercise } from '@/lib/analysis'
import type { PlanDay } from '@/types'
import type { SetInput } from './WorkoutExerciseCard'

export type Session = Record<string, SetInput[]>

/** Верхняя граница повторений из строки вида "8–10" или "30–45 сек" */
export function parseTargetReps(reps: string): number {
  const nums = reps.match(/\d+/g)
  return nums?.length ? Number(nums[nums.length - 1]) : 10
}

/** Число из текстового поля ("42,5" → 42.5), 0 при пустом или некорректном значении */
export function toNumber(s: string): number {
  const n = parseFloat(s.replace(',', '.'))
  return Number.isFinite(n) && n >= 0 ? n : 0
}

/** Секунд с начала тренировки, обновляется раз в секунду, пока active */
export function useElapsed(startedAt: number, active: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    const id = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(id)
  }, [active])
  return Math.max(0, Math.floor((now - startedAt) / 1000))
}

/** Начальное состояние: подходы из плана, вес — из последнего лога упражнения, повторения — верхняя граница */
export function initSession(day: PlanDay, logs: WorkoutLog[]): Session {
  return Object.fromEntries(
    day.exercises.map((pe) => {
      const last = lastLogForExercise(logs, pe.exerciseId)
      const lastWeight = last?.sets.filter((s) => s.completed).at(-1)?.weight
      const reps = parseTargetReps(pe.reps)
      return [
        pe.exerciseId,
        Array.from({ length: pe.sets }, () => ({ weight: lastWeight ? String(lastWeight) : '', reps: reps ? String(reps) : '', done: false })),
      ]
    }),
  )
}

export function sessionTotals(session: Session): { done: number; all: number } {
  let done = 0
  let all = 0
  for (const sets of Object.values(session)) {
    all += sets.length
    done += sets.filter((s) => s.done).length
  }
  return { done, all }
}
