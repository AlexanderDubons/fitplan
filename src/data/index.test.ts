import { describe, expect, it } from 'vitest'
import { EXERCISES, getExercise } from './exercises'
import { SPLITS } from './splits'
import { EQUIPMENT_MODE_INFO } from './info'
import type { EquipmentCategory, MuscleGroup, MovementPattern } from '@/types'

const CATEGORIES: EquipmentCategory[] = ['machine', 'cable', 'barbell', 'dumbbell', 'kettlebell', 'bodyweight']
const PATTERNS: MovementPattern[] = ['squat', 'hinge', 'lunge', 'horizontal_push', 'horizontal_pull', 'vertical_push', 'vertical_pull', 'isolation', 'core']
const MUSCLES: MuscleGroup[] = ['quads', 'hamstrings', 'glutes', 'calves', 'chest', 'back', 'lats', 'traps', 'shoulders', 'rear_delts', 'biceps', 'triceps', 'forearms', 'abs', 'obliques', 'lower_back']

describe('база упражнений', () => {
  it('id уникальны и getExercise находит все', () => {
    const ids = EXERCISES.map((e) => e.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const e of EXERCISES) expect(getExercise(e.id)).toBe(e)
  })

  it('каждое упражнение полностью описано', () => {
    for (const e of EXERCISES) {
      expect(e.name.trim().length, e.id).toBeGreaterThan(0)
      expect(e.equipment.trim().length, e.id).toBeGreaterThan(0)
      expect(e.instructions.length, e.id).toBeGreaterThanOrEqual(3)
      expect(e.keyPoints.length, e.id).toBeGreaterThanOrEqual(3)
      expect(e.commonMistakes.length, e.id).toBeGreaterThanOrEqual(3)
      expect(e.primaryMuscles.length, e.id).toBeGreaterThan(0)
      expect(e.defaultRestSec, e.id).toBeGreaterThan(0)
      expect(PATTERNS, e.id).toContain(e.pattern)
      expect(CATEGORIES, e.id).toContain(e.category)
      for (const m of [...e.primaryMuscles, ...e.secondaryMuscles]) expect(MUSCLES, e.id).toContain(m)
    }
  })

  it('замены существуют и не ссылаются на себя', () => {
    for (const e of EXERCISES) {
      expect(e.replacements.length, e.id).toBeGreaterThan(0)
      for (const r of e.replacements) {
        expect(r, `${e.id} → ${r}`).not.toBe(e.id)
        expect(getExercise(r), `${e.id} → ${r}`).toBeDefined()
      }
    }
  })

  it('во всех категориях достаточно упражнений', () => {
    for (const c of CATEGORIES) {
      expect(EXERCISES.filter((e) => e.category === c).length, c).toBeGreaterThanOrEqual(3)
    }
  })

  it('в каждом режиме инвентаря есть базовые упражнения для новичка', () => {
    for (const mode of ['machines', 'free_weights', 'mixed'] as const) {
      const allowed = new Set(EQUIPMENT_MODE_INFO[mode].allowed)
      const pool = EXERCISES.filter((e) => allowed.has(e.category) && e.difficulty === 'beginner')
      const patterns = new Set(pool.map((e) => e.pattern))
      for (const p of ['squat', 'hinge', 'horizontal_push', 'horizontal_pull', 'vertical_push', 'vertical_pull', 'isolation', 'core'] as const) {
        expect(patterns.has(p), `${mode}: ${p}`).toBe(true)
      }
    }
  })

  it('сплиты покрывают 2–6 дней и ссылаются на существующие мышцы', () => {
    for (const days of [2, 3, 4, 5, 6] as const) {
      const split = SPLITS[days]
      expect(split.days).toHaveLength(days)
      for (const day of split.days) {
        expect(day.slots.length).toBeGreaterThanOrEqual(4)
        for (const slot of day.slots) {
          expect(slot.targets.length).toBeGreaterThan(0)
          for (const m of slot.targets) expect(MUSCLES).toContain(m)
          expect(PATTERNS).toContain(slot.pattern)
        }
      }
    }
  })
})
