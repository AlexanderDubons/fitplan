import { EXERCISES } from '@/data/exercises'
import { EQUIPMENT_MODE_INFO, PLAN_NOTES, RECOVERY_NOTE } from '@/data/info'
import { DELOAD_WEEK, PLAN_WEEKS, difficultyRank, maxDifficultyFor, minExercisesFor, nextDifficulty } from '@/data/rules'
import { getSplitTemplate } from '@/data/splits'
import type { DayTemplate, SlotTemplate } from '@/data/splits'
import type { Difficulty, EquipmentCategory, Exercise, ExerciseRole, MuscleGroup, Plan, PlanDay, UserProfile } from '@/types'
import { DEFAULT_FIT, estimateDayMinutes, estimateMinutes, resolvePlanExercise, toPlanExercise } from './plan'
import type { DayFit, Pick } from './plan'
import { hashString, mulberry32 } from './rng'

export interface GenerateOptions {
  /** Дополнительный seed для «Перегенерировать» (иначе план детерминирован по профилю) */
  seed?: number
  createdAt?: number
}

interface PickContext {
  pool: Exercise[]
  profile: UserProfile
  maxDiff: Difficulty
  usedThisWeek: Map<string, number>
  usedToday: Set<string>
  rng: () => number
}

/** Пул упражнений, допустимых по инвентарю, ограничениям и «не люблю» */
export function buildPool(profile: UserProfile): Exercise[] {
  const allowed = new Set<EquipmentCategory>(EQUIPMENT_MODE_INFO[profile.equipmentMode].allowed)
  return EXERCISES.filter(
    (e) =>
      allowed.has(e.category) &&
      !profile.dislikes.includes(e.id) &&
      !e.contraindications.some((c) => profile.limitations.includes(c)),
  )
}

/** Сколько раз одно упражнение может встречаться в неделю */
function weeklyCap(role: ExerciseRole): number {
  return role === 'compound' ? 2 : 3
}

function categoryBonus(category: EquipmentCategory, role: ExerciseRole, profile: UserProfile): number {
  const { equipmentMode: mode, experience } = profile
  if (mode === 'machines') {
    switch (category) {
      case 'machine':
        return 3
      case 'cable':
        return 2
      case 'bodyweight':
        return 1
      default:
        return -100
    }
  }
  if (mode === 'free_weights') {
    if (role === 'compound') {
      switch (category) {
        case 'barbell':
        case 'dumbbell':
          return 3
        case 'kettlebell':
          return 2
        case 'bodyweight':
          return 1
        default:
          return -100
      }
    }
    switch (category) {
      case 'dumbbell':
        return 3
      case 'barbell':
      case 'kettlebell':
      case 'bodyweight':
        return 2
      default:
        return -100
    }
  }
  // Смешанная: база — свободные веса, изоляция — тренажёры. Новичкам — стабильные тренажёры.
  if (role === 'compound') {
    if (experience === 'novice') {
      switch (category) {
        case 'machine':
          return 3
        case 'dumbbell':
        case 'cable':
          return 2
        case 'barbell':
        case 'kettlebell':
        case 'bodyweight':
          return 1
        default:
          return -100
      }
    }
    switch (category) {
      case 'barbell':
      case 'dumbbell':
        return 3
      case 'machine':
      case 'kettlebell':
        return 2
      case 'cable':
        return 1
      case 'bodyweight':
        return 0
      default:
        return -100
    }
  }
  switch (category) {
    case 'machine':
    case 'cable':
      return 3
    case 'dumbbell':
      return 2
    case 'bodyweight':
    case 'kettlebell':
      return 1
    default:
      return -100
  }
}

function score(e: Exercise, slot: SlotTemplate, overlap: number, ctx: PickContext): number {
  const { profile } = ctx
  let s = overlap * 8
  s += categoryBonus(e.category, slot.role, profile)
  const dr = difficultyRank(e.difficulty)
  const max = difficultyRank(ctx.maxDiff)
  if (profile.experience === 'novice' || profile.experience === 'beginner') s += (max - dr) * 1.5
  else s += dr * 0.5
  const used = ctx.usedThisWeek.get(e.id) ?? 0
  s -= used * 20
  if (e.unilateral && slot.role === 'compound') s -= 1.5
  s += ctx.rng() * 3
  return s
}

function pickForSlot(slot: SlotTemplate, ctx: PickContext): Pick | null {
  const attempts: { pattern: SlotTemplate['pattern']; targets: MuscleGroup[] }[] = [
    slot,
    ...(slot.fallback ?? []),
  ]
  const relaxed = nextDifficulty(ctx.maxDiff)
  const passes: Difficulty[] = relaxed ? [ctx.maxDiff, relaxed] : [ctx.maxDiff]

  for (const attempt of attempts) {
    for (const maxDiff of passes) {
      const localCtx = { ...ctx, maxDiff }
      let best: { e: Exercise; s: number } | null = null
      for (const e of ctx.pool) {
        if (e.pattern !== attempt.pattern) continue
        if (difficultyRank(e.difficulty) > difficultyRank(maxDiff)) continue
        if (ctx.usedToday.has(e.id)) continue
        const used = ctx.usedThisWeek.get(e.id) ?? 0
        if (used >= weeklyCap(slot.role)) continue
        const overlap = e.primaryMuscles.filter((m) => attempt.targets.includes(m)).length
        if (overlap === 0) continue
        const s = score(e, slot, overlap, localCtx)
        if (!best || s > best.s) best = { e, s }
      }
      if (best) return { exercise: best.e, role: slot.role }
    }
  }
  return null
}

function estimatePicks(picks: Pick[], profile: UserProfile, fit: DayFit): number {
  // Оцениваем по 3-й неделе — самой объёмной в блоке (после неё идёт разгрузка)
  const items = picks
    .map((p) => resolvePlanExercise(toPlanExercise(p, profile, 3, false, fit)))
    .filter((x): x is NonNullable<typeof x> => x !== null)
  return estimateMinutes(items)
}

/** Подгонка дня под бюджет времени: сначала убираем упражнения, затем сокращаем подходы и отдых */
function fitDay(picks: Pick[], profile: UserProfile): { picks: Pick[]; fit: DayFit } {
  const minCount = minExercisesFor(profile.sessionLength)
  const budget = profile.sessionLength
  const trimmed = [...picks]
  let fit: DayFit = DEFAULT_FIT
  while (trimmed.length > minCount && estimatePicks(trimmed, profile, fit) > budget) {
    let idx = -1
    for (let i = trimmed.length - 1; i >= 0; i--) {
      if (trimmed[i]?.role === 'isolation') {
        idx = i
        break
      }
    }
    if (idx === -1) idx = trimmed.length - 1
    trimmed.splice(idx, 1)
  }
  if (estimatePicks(trimmed, profile, fit) > budget + 5) fit = { setDelta: -1, restCap: null }
  if (estimatePicks(trimmed, profile, fit) > budget + 5) fit = { setDelta: -1, restCap: 90 }
  if (estimatePicks(trimmed, profile, fit) > budget + 5) fit = { setDelta: -2, restCap: 60 }
  return { picks: trimmed, fit }
}

/**
 * Генерация плана тренировок. Полностью детерминирована профилем (+ seed),
 * работает офлайн и не требует сервера.
 */
export function generatePlan(profile: UserProfile, options: GenerateOptions = {}): Plan {
  const template = getSplitTemplate(profile.daysPerWeek)
  const seed = (hashString(JSON.stringify(profile)) ^ (options.seed ?? 0)) >>> 0
  const rng = mulberry32(seed)
  const pool = buildPool(profile)
  const maxDiff = maxDifficultyFor(profile.experience)
  const usedThisWeek = new Map<string, number>()

  // Подбираем упражнения для каждого дня один раз — структура блока фиксирована на все недели
  const daySelections: { day: DayTemplate; picks: Pick[]; fit: DayFit }[] = template.days.map((day) => {
    const usedToday = new Set<string>()
    const ctx: PickContext = { pool, profile, maxDiff, usedThisWeek, usedToday, rng }
    const picks: Pick[] = []
    for (const slot of day.slots) {
      const found = pickForSlot(slot, ctx)
      if (!found) continue
      picks.push(found)
      usedToday.add(found.exercise.id)
      usedThisWeek.set(found.exercise.id, (usedThisWeek.get(found.exercise.id) ?? 0) + 1)
    }
    const { picks: trimmed, fit } = fitDay(picks, profile)
    for (const p of picks) {
      if (!trimmed.includes(p)) usedThisWeek.set(p.exercise.id, (usedThisWeek.get(p.exercise.id) ?? 1) - 1)
    }
    return { day, picks: trimmed, fit }
  })

  const days: PlanDay[] = []
  for (let week = 1; week <= PLAN_WEEKS; week++) {
    const isDeload = week === DELOAD_WEEK
    daySelections.forEach((sel, dayIndex) => {
      const exercises = sel.picks.map((p) => toPlanExercise(p, profile, week, isDeload, sel.fit))
      days.push({
        id: `w${week}-d${dayIndex + 1}`,
        week,
        dayIndex,
        title: sel.day.title,
        focus: sel.day.focus,
        exercises,
        estimatedMinutes: estimateDayMinutes(exercises),
        isDeload,
      })
    })
  }

  const createdAt = options.createdAt ?? Date.now()
  return {
    id: `plan-${createdAt}`,
    createdAt,
    profile,
    splitName: template.name,
    weeks: PLAN_WEEKS,
    deloadWeek: DELOAD_WEEK,
    days,
    notes: [...PLAN_NOTES, RECOVERY_NOTE],
  }
}
