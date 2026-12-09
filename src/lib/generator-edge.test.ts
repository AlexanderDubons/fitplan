import { describe, expect, it } from 'vitest'
import { getExercise } from '@/data/exercises'
import { TIME_BASED_EXERCISES } from '@/data/rules'
import type { Plan } from '@/types'
import { generatePlan } from './generator'
import { makeProfile } from './generator.test'
import { getNextDay, toPlanExercise } from './plan'

describe('generatePlan — логика нагрузки', () => {
  it('разгрузочная неделя легче обычной', () => {
    const plan = generatePlan(makeProfile(), { createdAt: 3 })
    const regular = plan.days.filter((d) => d.week === 2)
    const deload = plan.days.filter((d) => d.week === plan.deloadWeek)
    expect(deload.every((d) => d.isDeload)).toBe(true)
    const total = (d: Plan['days'][number]) => d.exercises.reduce((s, e) => s + e.sets, 0)
    expect(deload).toHaveLength(regular.length)
    for (let i = 0; i < regular.length; i++) {
      const r = regular[i]
      const d = deload[i]
      if (!r || !d) throw new Error('нет дня')
      expect(total(d)).toBeLessThan(total(r))
      expect(d.exercises[0]!.rpe).toBeLessThan(r.exercises[0]!.rpe)
    }
  })

  it('объём растёт к 3-й неделе у опытных и остаётся стабильным у новичков', () => {
    const compounds = (plan: Plan, week: number) =>
      plan.days
        .filter((d) => d.week === week)
        .flatMap((d) => d.exercises.filter((e) => e.role === 'compound').map((e) => e.sets))
    const advanced = generatePlan(makeProfile({ experience: 'advanced', goal: 'hypertrophy' }), { createdAt: 4 })
    const novice = generatePlan(makeProfile({ experience: 'novice', goal: 'hypertrophy' }), { createdAt: 4 })
    const w1 = compounds(advanced, 1)
    expect(compounds(advanced, 3).some((s, i) => s > (w1[i] ?? 0))).toBe(true)
    expect(compounds(novice, 3)).toEqual(compounds(novice, 1))
  })

  it('первая неделя — RPE ниже, чем вторая', () => {
    const plan = generatePlan(makeProfile({ experience: 'intermediate' }), { createdAt: 5 })
    const w1 = plan.days.find((d) => d.week === 1)
    const w2 = plan.days.find((d) => d.week === 2)
    if (!w1 || !w2) throw new Error('нет дней')
    expect(w1.exercises[0]!.rpe).toBeLessThan(w2.exercises[0]!.rpe)
  })

  it('упражнения на время получают временные повторения', () => {
    const plank = getExercise('plank')
    if (!plank) throw new Error('нет планки')
    const pe = toPlanExercise({ exercise: plank, role: 'accessory' }, makeProfile(), 1, false)
    expect(pe.reps).toMatch(/сек/)
    expect(pe.sets).toBe(3)
    // и ни одно упражнение на время не получает повторения в сгенерированных планах
    for (const days of [2, 3, 4, 5, 6] as const) {
      const plan = generatePlan(makeProfile({ daysPerWeek: days, sessionLength: 90 }), { createdAt: 6 })
      for (const d of plan.days) {
        for (const e of d.exercises) {
          if (TIME_BASED_EXERCISES.has(e.exerciseId)) expect(e.reps).toMatch(/сек/)
        }
      }
    }
  })
})

describe('generatePlan — исключения и режимы', () => {
  it('исключает упражнения по ограничениям и «не люблю»', () => {
    const p = makeProfile({
      limitations: ['lower_back', 'shoulder', 'knee', 'wrist', 'neck', 'hip'],
      dislikes: ['leg_press', 'chest_press_machine'],
      daysPerWeek: 6,
    })
    const plan = generatePlan(p, { createdAt: 7 })
    for (const day of plan.days) {
      for (const ex of day.exercises) {
        const e = getExercise(ex.exerciseId)!
        expect(p.dislikes).not.toContain(e.id)
        expect(e.contraindications.some((c) => p.limitations.includes(c)), e.id).toBe(false)
        if (e.pattern === 'vertical_push') throw new Error(`вертикальный жим при боли в плечах: ${e.id}`)
      }
    }
  })

  it('режим «тренажёры» не выдаёт свободные веса, «свободные веса» — тренажёры', () => {
    const machines = generatePlan(makeProfile({ equipmentMode: 'machines', daysPerWeek: 6, experience: 'advanced' }), {
      createdAt: 8,
    })
    const free = generatePlan(makeProfile({ equipmentMode: 'free_weights', daysPerWeek: 6, experience: 'advanced' }), {
      createdAt: 8,
    })
    for (const day of machines.days)
      for (const ex of day.exercises) expect(['machine', 'cable', 'bodyweight']).toContain(getExercise(ex.exerciseId)!.category)
    for (const day of free.days)
      for (const ex of day.exercises) expect(['barbell', 'dumbbell', 'kettlebell', 'bodyweight']).toContain(getExercise(ex.exerciseId)!.category)
  })

  it('в смешанном режиме база — свободные веса', () => {
    const plan = generatePlan(makeProfile({ equipmentMode: 'mixed', experience: 'intermediate', daysPerWeek: 3 }), { createdAt: 10 })
    const compounds = plan.days.filter((d) => d.week === 1).flatMap((d) => d.exercises.filter((e) => e.role === 'compound'))
    const free = compounds.filter((c) => ['barbell', 'dumbbell', 'kettlebell'].includes(getExercise(c.exerciseId)!.category))
    expect(free.length / compounds.length).toBeGreaterThan(0.5)
  })

  it('новичок не получает advanced-упражнения', () => {
    const plan = generatePlan(makeProfile({ experience: 'novice', daysPerWeek: 3, equipmentMode: 'mixed' }), { createdAt: 11 })
    const difficulties = plan.days.flatMap((d) => d.exercises.map((e) => getExercise(e.exerciseId)!.difficulty))
    expect(difficulties).not.toContain('advanced')
  })
})

describe('generatePlan — детерминированность и навигация', () => {
  it('одинаковый профиль → одинаковый план', () => {
    const p = makeProfile({ equipmentMode: 'mixed' })
    expect(generatePlan(p, { createdAt: 12 })).toEqual(generatePlan(p, { createdAt: 12 }))
  })

  it('другой seed даёт другой план', () => {
    const p = makeProfile({ equipmentMode: 'mixed', daysPerWeek: 3 })
    const ids = (plan: Plan) =>
      plan.days
        .filter((d) => d.week === 1)
        .flatMap((d) => d.exercises.map((e) => e.exerciseId))
        .join(',')
    const base = ids(generatePlan(p, { createdAt: 13, seed: 0 }))
    const variants = [1, 2, 3, 4, 5].map((seed) => ids(generatePlan(p, { createdAt: 13, seed })))
    expect(variants.some((v) => v !== base)).toBe(true)
  })

  it('getNextDay возвращает первый невыполненный день', () => {
    const plan = generatePlan(makeProfile(), { createdAt: 14 })
    expect(getNextDay(plan, new Set())?.id).toBe('w1-d1')
    expect(getNextDay(plan, new Set(['w1-d1', 'w1-d2']))?.id).toBe('w1-d3')
    expect(getNextDay(plan, new Set(plan.days.map((d) => d.id)))).toBeUndefined()
  })
})
