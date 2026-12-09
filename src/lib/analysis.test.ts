import { describe, expect, it } from 'vitest'
import type { WorkoutLog } from '@/types'
import { exerciseProgress, lastLogForExercise, logSets, logVolume, streakWeeks, totals, weeklyVolume } from './analysis'
import { weekStart } from './format'

const DAY = 86_400_000

function log(date: number, exerciseId: string, sets: [number, number][]): WorkoutLog {
  return {
    date,
    planDayId: `d-${date}`,
    planDayTitle: 'Тренировка',
    durationMin: 45,
    exercises: [{ exerciseId, name: exerciseId, sets: sets.map(([weight, reps], i) => ({ setIndex: i, weight, reps, completed: true })) }],
  }
}

describe('analysis', () => {
  const now = Date.now()
  const thisWeek = weekStart(now)
  const logs = [
    log(thisWeek - 3 * DAY, 'bench', [
      [60, 10],
      [60, 10],
      [60, 8],
    ]),
    log(thisWeek - 7 * DAY + 2 * DAY, 'bench', [
      [55, 10],
      [55, 10],
    ]),
    log(thisWeek - 14 * DAY, 'squat', [
      [100, 5],
      [100, 5],
    ]),
    log(thisWeek - 21 * DAY, 'bench', [[50, 10]]),
  ]

  it('объём и подходы одного лога', () => {
    expect(logVolume(logs[0]!)).toBe(60 * 28)
    expect(logSets(logs[0]!)).toBe(3)
  })

  it('прогресс по упражнению — по одной точке на тренировку, по возрастанию даты', () => {
    const points = exerciseProgress(logs, 'bench')
    expect(points.map((p) => p.maxWeight)).toEqual([50, 55, 60])
    expect(points.map((p) => p.sets)).toEqual([1, 2, 3])
  })

  it('последний лог по упражнению', () => {
    expect(lastLogForExercise(logs, 'bench')?.sets[0]?.weight).toBe(60)
    expect(lastLogForExercise(logs, 'unknown')).toBeUndefined()
  })

  it('недельный объём складывает тренировки одной недели', () => {
    const weekly = weeklyVolume(logs, 8)
    expect(weekly).toHaveLength(8)
    // текущая неделя пуста, прошлая — две тренировки
    expect(weekly.find((p) => p.weekStart === thisWeek)?.workouts).toBe(0)
    const prev = weekly.find((p) => p.weekStart === thisWeek - 7 * DAY)
    expect(prev?.workouts).toBe(2)
    expect(prev?.volume).toBe(60 * 28 + 55 * 20)
  })

  it('серия недель считает подряд идущие недели', () => {
    // −3d и −5d → прошлая неделя, −14d → две недели назад, −21d → три недели назад: все подряд
    expect(streakWeeks(logs)).toBe(3)
    const prevWeek = thisWeek - 7 * DAY
    const consecutive = [log(prevWeek + 3600_000, 'a', [[1, 1]]), log(prevWeek - 7 * DAY + 3600_000, 'a', [[1, 1]])]
    expect(streakWeeks(consecutive)).toBe(2)
    expect(streakWeeks([log(prevWeek + 3600_000, 'a', [[1, 1]]), log(prevWeek - 14 * DAY + 3600_000, 'a', [[1, 1]])])).toBe(1)
    expect(streakWeeks([log(thisWeek + 3600_000, 'a', [[1, 1]]), log(prevWeek + 3600_000, 'a', [[1, 1]])])).toBe(2)
    expect(streakWeeks([])).toBe(0)
  })

  it('итоги', () => {
    expect(totals(logs)).toEqual({ workouts: 4, volume: 60 * 28 + 55 * 20 + 100 * 10 + 50 * 10, sets: 8 })
  })
})
