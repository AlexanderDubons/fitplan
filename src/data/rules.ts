import type { Difficulty, ExerciseRole, ExperienceLevel, Goal, SessionLength } from '@/types'

// Правила подбора нагрузки: повторения, подходы, RPE, отдых

interface GoalRules {
  reps: Record<ExerciseRole, string>
  sets: Record<ExerciseRole, number>
  rpe: number
  /** Максимальный отдых (сек) для целей с плотным темпом */
  restCap?: { compound: number; other: number }
  progression: string
}

const GOAL_RULES: Record<Goal, GoalRules> = {
  strength: {
    reps: { compound: '4–6', accessory: '6–8', isolation: '10–12' },
    sets: { compound: 4, accessory: 3, isolation: 2 },
    rpe: 8,
    progression:
      'Линейная прогрессия: когда выполняете верхнюю границу повторений во всех подходах, добавляйте 2,5 кг в упражнениях на верх тела и 5 кг — на низ.',
  },
  hypertrophy: {
    reps: { compound: '6–8', accessory: '8–12', isolation: '12–15' },
    sets: { compound: 4, accessory: 3, isolation: 3 },
    rpe: 8,
    progression:
      'Двойная прогрессия: сначала дойдите до верхней границы повторений во всех подходах, затем добавьте вес и вернитесь к нижней границе.',
  },
  fat_loss: {
    reps: { compound: '8–12', accessory: '12–15', isolation: '15–20' },
    sets: { compound: 3, accessory: 3, isolation: 2 },
    rpe: 7,
    restCap: { compound: 120, other: 75 },
    progression:
      'Держите темп и короткий отдых. Когда все подходы даются легко на верхней границе повторений — добавьте вес.',
  },
  endurance: {
    reps: { compound: '12–15', accessory: '15–20', isolation: '20–25' },
    sets: { compound: 3, accessory: 3, isolation: 2 },
    rpe: 7,
    restCap: { compound: 90, other: 60 },
    progression:
      'Каждую неделю добавляйте 1–2 повторения в подходе, не увеличивая вес, пока не дойдёте до верхней границы.',
  },
  general: {
    reps: { compound: '8–10', accessory: '10–12', isolation: '12–15' },
    sets: { compound: 3, accessory: 3, isolation: 2 },
    rpe: 7,
    progression:
      'Двойная прогрессия: больше повторений → больше вес. Главный ориентир — техника и самочувствие.',
  },
}

export const PLAN_WEEKS = 8
export const DELOAD_WEEK = 5
export const WARMUP_MINUTES = 5
export const SETUP_SEC_PER_EXERCISE = 120

/** Упражнения на время, а не на повторения */
export const TIME_BASED_EXERCISES = new Set(['plank', 'side_plank', 'wall_sit'])

export function isTimeBased(exerciseId: string): boolean {
  return TIME_BASED_EXERCISES.has(exerciseId)
}

export function getReps(goal: Goal, role: ExerciseRole, level: ExperienceLevel): string {
  if (level === 'novice' && role !== 'isolation') return role === 'compound' ? '10–12' : '12–15'
  if (level === 'advanced' && goal === 'strength' && role === 'compound') return '3–5'
  if (level === 'advanced' && goal === 'hypertrophy' && role === 'compound') return '5–8'
  return GOAL_RULES[goal].reps[role]
}

export function getTimeReps(level: ExperienceLevel): string {
  if (level === 'novice') return '20–30 сек'
  if (level === 'advanced') return '45–60 сек'
  return '30–45 сек'
}

export function getSets(
  goal: Goal,
  role: ExerciseRole,
  level: ExperienceLevel,
  sessionLength: SessionLength,
  week: number,
  isDeload: boolean,
): number {
  let sets = GOAL_RULES[goal].sets[role]
  if (level === 'novice' && role === 'compound') sets -= 1
  if (week >= 3 && !isDeload && (level === 'intermediate' || level === 'advanced') && role === 'compound') sets += 1
  if (sessionLength === 30) sets -= 1
  sets = Math.max(2, Math.min(5, sets))
  if (isDeload) sets = Math.max(2, Math.round(sets * 0.6))
  return sets
}

export function getRpe(goal: Goal, level: ExperienceLevel, week: number, isDeload: boolean): number {
  let rpe = GOAL_RULES[goal].rpe
  if (level === 'novice') rpe = 6
  if (level === 'advanced' && week >= 3 && !isDeload) rpe += 1
  if (week === 1) rpe -= 1
  if (isDeload) rpe -= 2
  return Math.max(5, Math.min(9, rpe))
}

export function getRest(defaultRest: number, role: ExerciseRole, goal: Goal, sessionLength: SessionLength): number {
  let rest = defaultRest
  if (goal === 'strength' && role === 'compound') rest = Math.max(rest, 150)
  const cap = GOAL_RULES[goal].restCap
  if (cap) rest = Math.min(rest, role === 'compound' ? cap.compound : cap.other)
  if (sessionLength === 30) rest = Math.min(rest, 60)
  else if (sessionLength === 45) rest = Math.min(rest, 90)
  return rest
}

export function getProgressionText(level: ExperienceLevel, goal: Goal): string {
  const base = GOAL_RULES[goal].progression
  if (level === 'novice') {
    return 'Сначала техника: работайте с лёгким весом (RPE 6 — 3–4 повторения в запасе). Когда движение получается уверенно, переходите к двойной прогрессии: верхняя граница повторений во всех подходах → +1–2,5 кг.'
  }
  if (level === 'beginner') {
    return `${base} Каждые 2 недели можно добавлять 1 подход к базовым упражнениям, если восстановление позволяет.`
  }
  if (level === 'intermediate') return `${base} Ориентир — RPE 8: два повторения в запасе в конце подхода.`
  return `${base} Используйте волновую нагрузку: недели 1–2 — RPE 7–8, недели 3–4 — RPE 8–9, неделя 5 — разгрузка.`
}

export function maxDifficultyFor(level: ExperienceLevel): Difficulty {
  switch (level) {
    case 'novice':
      return 'beginner'
    case 'beginner':
      return 'intermediate'
    default:
      return 'advanced'
  }
}

const DIFFICULTY_ORDER: Difficulty[] = ['beginner', 'intermediate', 'advanced']

export function nextDifficulty(d: Difficulty): Difficulty | null {
  return DIFFICULTY_ORDER[DIFFICULTY_ORDER.indexOf(d) + 1] ?? null
}

export function difficultyRank(d: Difficulty): number {
  return DIFFICULTY_ORDER.indexOf(d)
}

/** Секунд на один подход в зависимости от роли */
export function setDurationSec(role: ExerciseRole): number {
  switch (role) {
    case 'compound':
      return 45
    case 'accessory':
      return 40
    default:
      return 35
  }
}

/** Минимум упражнений в тренировке для данной длительности */
export function minExercisesFor(sessionLength: SessionLength): number {
  if (sessionLength <= 30) return 3
  if (sessionLength <= 45) return 4
  return 5
}
