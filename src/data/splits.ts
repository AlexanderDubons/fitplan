import type { DaysPerWeek, ExerciseRole, MuscleGroup, MovementPattern } from '@/types'

/** Слот в дне тренировки: какой паттерн и какие мышцы нужно закрыть */
export interface SlotTemplate {
  pattern: MovementPattern
  targets: MuscleGroup[]
  role: ExerciseRole
  /** Если по основному паттерну ничего не подошло — пробуем запасные варианты */
  fallback?: { pattern: MovementPattern; targets: MuscleGroup[] }[]
}

export interface DayTemplate {
  title: string
  focus: string
  slots: SlotTemplate[]
}

export interface SplitTemplate {
  id: string
  name: string
  daysPerWeek: DaysPerWeek
  description: string
  days: DayTemplate[]
}

const slot = (
  pattern: MovementPattern,
  targets: MuscleGroup[],
  role: ExerciseRole,
  fallback?: SlotTemplate['fallback'],
): SlotTemplate => ({ pattern, targets, role, fallback })

// Базовые слоты
const SQUAT = slot('squat', ['quads', 'glutes'], 'compound')
const HINGE = slot('hinge', ['hamstrings', 'glutes'], 'compound')
const HINGE_GLUTES = slot('hinge', ['glutes'], 'compound')
const LUNGE = slot('lunge', ['quads', 'glutes'], 'compound', [
  { pattern: 'squat', targets: ['quads', 'glutes'] },
])
const H_PUSH = slot('horizontal_push', ['chest'], 'compound')
const H_PULL = slot('horizontal_pull', ['back', 'lats'], 'compound')
const V_PUSH = slot('vertical_push', ['shoulders', 'triceps'], 'compound', [
  { pattern: 'isolation', targets: ['shoulders'] },
])
const V_PULL = slot('vertical_pull', ['lats'], 'compound', [
  { pattern: 'horizontal_pull', targets: ['lats'] },
])
const ISO = (targets: MuscleGroup[], fallback?: SlotTemplate['fallback']) =>
  slot('isolation', targets, 'isolation', fallback)
const ISO_HAMSTRINGS = ISO(['hamstrings'], [{ pattern: 'hinge', targets: ['hamstrings'] }])
const ISO_QUADS = ISO(['quads'], [{ pattern: 'squat', targets: ['quads'] }])
const CORE = slot('core', ['abs', 'obliques'], 'accessory', [
  { pattern: 'isolation', targets: ['abs'] },
])

const FULL_BODY_A: DayTemplate = {
  title: 'Фулбоди A',
  focus: 'Ноги, жим и тяга',
  slots: [SQUAT, HINGE, H_PUSH, H_PULL, ISO(['shoulders']), ISO(['triceps']), CORE],
}
const FULL_BODY_B: DayTemplate = {
  title: 'Фулбоди B',
  focus: 'Ноги, верх и ягодицы',
  slots: [SQUAT, HINGE_GLUTES, V_PUSH, V_PULL, ISO(['shoulders']), ISO(['biceps']), CORE],
}
const FULL_BODY_C: DayTemplate = {
  title: 'Фулбоди C',
  focus: 'Акцент на ноги',
  slots: [SQUAT, HINGE, H_PUSH, H_PULL, ISO_QUADS, ISO_HAMSTRINGS, CORE],
}

const UPPER_A: DayTemplate = {
  title: 'Верх A',
  focus: 'Жим и тяга',
  slots: [H_PUSH, H_PULL, V_PUSH, ISO(['shoulders']), ISO(['biceps']), ISO(['triceps'])],
}
const LOWER_A: DayTemplate = {
  title: 'Низ A',
  focus: 'Квадрицепс и бицепс бедра',
  slots: [SQUAT, HINGE, ISO_QUADS, ISO_HAMSTRINGS, ISO(['calves']), CORE],
}
const UPPER_B: DayTemplate = {
  title: 'Верх B',
  focus: 'Вертикальный жим и тяга',
  slots: [H_PUSH, V_PULL, V_PUSH, ISO(['rear_delts']), ISO(['biceps']), ISO(['triceps'])],
}
const LOWER_B: DayTemplate = {
  title: 'Низ B',
  focus: 'Ягодицы и односторонняя работа',
  slots: [HINGE_GLUTES, SQUAT, LUNGE, ISO_HAMSTRINGS, ISO(['calves']), CORE],
}

const PUSH_A: DayTemplate = {
  title: 'Push A',
  focus: 'Грудь, плечи, трицепс',
  slots: [H_PUSH, V_PUSH, ISO(['shoulders']), ISO(['triceps']), ISO(['chest'])],
}
const PULL_A: DayTemplate = {
  title: 'Pull A',
  focus: 'Спина, бицепс, задние дельты',
  slots: [V_PULL, H_PULL, ISO(['biceps']), ISO(['rear_delts']), CORE],
}
const LEGS_A: DayTemplate = {
  title: 'Ноги A',
  focus: 'Квадрицепс и бицепс бедра',
  slots: [SQUAT, HINGE, ISO_QUADS, ISO_HAMSTRINGS, ISO(['calves']), CORE],
}
const PUSH_B: DayTemplate = {
  title: 'Push B',
  focus: 'Грудь, плечи, трицепс',
  slots: [H_PUSH, V_PUSH, ISO(['triceps']), ISO(['shoulders']), ISO(['chest'])],
}
const PULL_B: DayTemplate = {
  title: 'Pull B',
  focus: 'Спина и задние дельты',
  slots: [V_PULL, H_PULL, ISO(['rear_delts']), ISO(['biceps']), CORE],
}
const LEGS_B: DayTemplate = {
  title: 'Ноги B',
  focus: 'Ягодицы и односторонняя работа',
  slots: [HINGE_GLUTES, SQUAT, LUNGE, ISO_HAMSTRINGS, ISO(['calves']), CORE],
}

const UPPER_SHORT: DayTemplate = {
  title: 'Верх',
  focus: 'Жим и тяга',
  slots: [H_PUSH, H_PULL, V_PUSH, ISO(['shoulders']), ISO(['biceps'])],
}
const LOWER_SHORT: DayTemplate = {
  title: 'Низ',
  focus: 'Квадрицепс и бицепс бедра',
  slots: [SQUAT, HINGE, ISO_QUADS, ISO(['calves']), CORE],
}
const PUSH_SHORT: DayTemplate = {
  title: 'Push',
  focus: 'Грудь, плечи, трицепс',
  slots: [H_PUSH, V_PUSH, ISO(['triceps']), ISO(['shoulders']), ISO(['chest'])],
}
const PULL_SHORT: DayTemplate = {
  title: 'Pull',
  focus: 'Спина и бицепс',
  slots: [V_PULL, H_PULL, ISO(['biceps']), ISO(['rear_delts']), CORE],
}
const LEGS_SHORT: DayTemplate = {
  title: 'Ноги',
  focus: 'Акцент на ноги',
  slots: [SQUAT, HINGE, LUNGE, ISO_HAMSTRINGS, ISO(['calves'])],
}

export const SPLITS: Record<DaysPerWeek, SplitTemplate> = {
  2: {
    id: 'full_body_2',
    name: 'Фулбоди ×2',
    daysPerWeek: 2,
    description: 'Две тренировки на всё тело — минимум для стабильного прогресса.',
    days: [FULL_BODY_A, FULL_BODY_B],
  },
  3: {
    id: 'full_body_3',
    name: 'Фулбоди ×3',
    daysPerWeek: 3,
    description: 'Три тренировки на всё тело с разными акцентами.',
    days: [FULL_BODY_A, FULL_BODY_B, FULL_BODY_C],
  },
  4: {
    id: 'upper_lower_4',
    name: 'Верх/низ ×4',
    daysPerWeek: 4,
    description: 'Классический сплит верх/низ — по два раза в неделю на каждую группу.',
    days: [UPPER_A, LOWER_A, UPPER_B, LOWER_B],
  },
  5: {
    id: 'ul_ppl_5',
    name: 'Верх/низ + Push/Pull/Ноги',
    daysPerWeek: 5,
    description: 'Пять тренировок: два дня верх/низ и три специализированных дня.',
    days: [UPPER_SHORT, LOWER_SHORT, PUSH_SHORT, PULL_SHORT, LEGS_SHORT],
  },
  6: {
    id: 'ppl_6',
    name: 'Push/Pull/Ноги ×2',
    daysPerWeek: 6,
    description: 'Шесть тренировок — каждая группа мышц прорабатывается дважды в неделю.',
    days: [PUSH_A, PULL_A, LEGS_A, PUSH_B, PULL_B, LEGS_B],
  },
}

export function getSplitTemplate(days: DaysPerWeek): SplitTemplate {
  const t = SPLITS[days]
  if (!t) throw new Error(`Нет сплита для ${days} дней`)
  return t
}
