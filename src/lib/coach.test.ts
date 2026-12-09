import { describe, expect, it } from 'vitest'
import {
  MAX_HISTORY_TURNS,
  buildApiMessages,
  contextToString,
  extractAnswer,
  isValidMessage,
  looksLikeEmergency,
  sanitizeContext,
  trimHistory,
  type CoachMessage,
} from '../../supabase/functions/_shared/coach'
import { buildCoachContext } from './coachContext'
import { generatePlan } from './generator'
import { makeProfile } from './generator.test'
import type { WorkoutLog } from '@/types'

describe('ИИ-тренер — ограничители и промпт', () => {
  it('валидация сообщения', () => {
    expect(isValidMessage('')).toBe(false)
    expect(isValidMessage('   ')).toBe(false)
    expect(isValidMessage('Как делать жим?')).toBe(true)
    expect(isValidMessage('a'.repeat(1501))).toBe(false)
  })

  it('экстренные симптомы распознаются, обычная боль в суставе — нет', () => {
    expect(looksLikeEmergency('Появилась боль в груди при жиме')).toBe(true)
    expect(looksLikeEmergency('Чуть не потерял сознание на тренировке')).toBe(true)
    expect(looksLikeEmergency('Болит колено после приседаний, что делать?')).toBe(false)
    expect(looksLikeEmergency('Как делать становую тягу?')).toBe(false)
  })

  it('история обрезается и чистится', () => {
    const many: CoachMessage[] = Array.from({ length: MAX_HISTORY_TURNS + 5 }, (_, i) => ({ role: i % 2 ? 'assistant' : 'user', content: `m${i}` }))
    const trimmed = trimHistory([...many, { role: 'user', content: '   ' }, { role: 'system', content: 'x' } as unknown as CoachMessage])
    expect(trimmed).toHaveLength(MAX_HISTORY_TURNS)
    expect(trimmed[0]?.content).toBe('m5')
    expect(trimmed.every((m) => m.role === 'user' || m.role === 'assistant')).toBe(true)
    expect(trimHistory([{ role: 'user', content: 'a'.repeat(3000) }])[0]?.content).toHaveLength(1500)
  })

  it('контекст саниализируется по размеру', () => {
    const ctx = sanitizeContext({
      profile: { цель: 'Сила', список: Array.from({ length: 100 }, (_, i) => i) },
      plan: { длиннаяСтрока: 'x'.repeat(5000) },
      recentWorkouts: Array.from({ length: 20 }, () => ({ a: 1 })),
      мусор: 'ignore',
    })
    expect(ctx.profile?.список).toHaveLength(30)
    expect(ctx.recentWorkouts).toHaveLength(10)
    expect(contextToString(ctx).length).toBeLessThanOrEqual(6000)
    expect(sanitizeContext(null)).toEqual({})
  })

  it('сообщения для API: контекст в первом сообщении пользователя', () => {
    const history: CoachMessage[] = [
      { role: 'user', content: 'Что такое RPE?' },
      { role: 'assistant', content: 'Это субъективная нагрузка.' },
      { role: 'user', content: 'А RPE 8?' },
    ]
    const msgs = buildApiMessages(history, { profile: { цель: 'Сила' } })
    expect(msgs).toHaveLength(3)
    expect(msgs[0]?.role).toBe('user')
    expect(msgs[0]?.content).toContain('Данные пользователя')
    expect(msgs[0]?.content).toContain('Что такое RPE?')
    expect(msgs[1]).toEqual({ role: 'assistant', content: 'Это субъективная нагрузка.' })
    const only = buildApiMessages([], {})
    expect(only).toHaveLength(1)
    expect(only[0]?.content).toContain('Данные пользователя')
  })

  it('ответ достаётся из ответа Anthropic', () => {
    const ok = extractAnswer({ content: [{ type: 'text', text: 'Всё просто: делаешь подход.' }] })
    expect(ok).toBe('Всё просто: делаешь подход.')
    expect(extractAnswer({ content: [{ type: 'tool_use' }] })).toContain('Не удалось')
    expect(extractAnswer(null)).toContain('Не удалось')
  })
})

describe('ИИ-тренер — контекст из данных приложения', () => {
  it('содержит профиль, текущую неделю плана и последние тренировки', () => {
    const profile = makeProfile({ equipmentMode: 'machines', goal: 'strength', limitations: ['knee'] })
    const plan = generatePlan(profile, { createdAt: 1 })
    const logs: WorkoutLog[] = [
      { date: 1000, planDayTitle: 'Фулбоди A', exercises: [{ exerciseId: 'leg_press', name: 'Жим ногами', sets: [{ setIndex: 0, weight: 100, reps: 10, completed: true }] }], durationMin: 50 },
      { date: 2000, planDayTitle: 'Фулбоди B', exercises: [], durationMin: 45 },
    ]
    const ctx = buildCoachContext(profile, plan, logs, new Set(['w1-d1']))
    expect(ctx.profile).toMatchObject({ цель: 'Сила', инвентарь: 'Тренажёры', ограничения: ['Колени'] })
    expect(ctx.plan).toMatchObject({ неделя: 1, всегоНедель: 8 })
    const days = (ctx.plan?.дни as Array<{ упражнения: string[] }>).length
    expect(days).toBe(profile.daysPerWeek)
    expect(ctx.recentWorkouts?.[0]).toMatchObject({ тренировка: 'Фулбоди B' })
    expect(ctx.recentWorkouts?.[1]).toMatchObject({ тренировка: 'Фулбоди A', подходы: 1, объёмКг: 1000 })
    expect(JSON.stringify(ctx)).toContain('Жим ногами в тренажёре')
  })
})
