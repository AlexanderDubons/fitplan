import { describe, expect, it } from 'vitest'
import type { DaysPerWeek, EquipmentMode, ExperienceLevel, Goal, SessionLength, UserProfile } from '@/types'
import { buildPool, generatePlan } from './generator'

const MODES: EquipmentMode[] = ['machines', 'free_weights', 'mixed']
const LEVELS: ExperienceLevel[] = ['novice', 'beginner', 'intermediate', 'advanced']
const GOALS: Goal[] = ['strength', 'hypertrophy', 'fat_loss', 'endurance', 'general']
const DAYS: DaysPerWeek[] = [2, 3, 4, 5, 6]

export function makeProfile(overrides: Partial<UserProfile> = {}): UserProfile {
  return {
    sex: 'male',
    age: 30,
    experience: 'beginner',
    goal: 'hypertrophy',
    daysPerWeek: 3,
    sessionLength: 60,
    equipmentMode: 'mixed',
    limitations: [],
    dislikes: [],
    ...overrides,
  }
}

function weeklyCap(role: string): number {
  return role === 'compound' ? 2 : 3
}

describe('generatePlan — инварианты для всех комбинаций', () => {
  for (const mode of MODES) {
    for (const level of LEVELS) {
      for (const days of DAYS) {
        for (const goal of GOALS) {
          it(`${mode} / ${level} / ${days} дн / ${goal}`, () => {
            const p = makeProfile({ equipmentMode: mode, experience: level, daysPerWeek: days, goal })
            const plan = generatePlan(p, { createdAt: 1 })
            const pool = new Set(buildPool(p).map((e) => e.id))

            expect(plan.days).toHaveLength(plan.weeks * days)
            expect(plan.splitName.length).toBeGreaterThan(0)
            expect(plan.notes.length).toBeGreaterThan(0)

            const weeklyCounts = new Map<string, number>()
            for (const day of plan.days) {
              if (day.dayIndex === 0) weeklyCounts.clear()
              expect(day.exercises.length, `${day.id}: слишком мало упражнений`).toBeGreaterThanOrEqual(3)
              expect(day.estimatedMinutes, `${day.id}: не укладывается в ${p.sessionLength} мин`).toBeLessThanOrEqual(p.sessionLength + 10)

              const ids = day.exercises.map((e) => e.exerciseId)
              expect(new Set(ids).size, `${day.id}: повторы в рамках одного дня`).toBe(ids.length)

              for (const ex of day.exercises) {
                expect(pool.has(ex.exerciseId), `${day.id}: ${ex.exerciseId} вне допустимого пула`).toBe(true)
                expect(ex.sets).toBeGreaterThanOrEqual(2)
                expect(ex.sets).toBeLessThanOrEqual(5)
                expect(ex.rpe).toBeGreaterThanOrEqual(5)
                expect(ex.rpe).toBeLessThanOrEqual(9)
                expect(ex.restSec).toBeGreaterThan(0)
                expect(ex.reps.length).toBeGreaterThan(0)
                const n = (weeklyCounts.get(ex.exerciseId) ?? 0) + 1
                weeklyCounts.set(ex.exerciseId, n)
                expect(n, `${ex.exerciseId} чаще ${weeklyCap(ex.role)} раз в неделю`).toBeLessThanOrEqual(weeklyCap(ex.role))
              }
            }
          })
        }
      }
    }
  }

  it('укладывается в короткие и длинные тренировки', () => {
    for (const sessionLength of [30, 45, 75, 90] as SessionLength[]) {
      for (const mode of MODES) {
        const plan = generatePlan(
          makeProfile({ sessionLength, equipmentMode: mode, daysPerWeek: 4, experience: 'advanced', goal: 'strength' }),
          { createdAt: 2 },
        )
        for (const day of plan.days) {
          expect(day.estimatedMinutes, `${mode} ${sessionLength} мин ${day.id}`).toBeLessThanOrEqual(sessionLength + 10)
        }
      }
    }
  })
})
