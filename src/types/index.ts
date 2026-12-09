// ───────────────────────── Доменная модель FitPlan ─────────────────────────

export type ExperienceLevel = 'novice' | 'beginner' | 'intermediate' | 'advanced'

export type Goal = 'strength' | 'hypertrophy' | 'fat_loss' | 'endurance' | 'general'

/** Режим инвентаря: тренажёры / свободные веса / смешанная */
export type EquipmentMode = 'machines' | 'free_weights' | 'mixed'

export type EquipmentCategory =
  | 'machine'
  | 'cable'
  | 'barbell'
  | 'dumbbell'
  | 'kettlebell'
  | 'bodyweight'

export type MovementPattern =
  | 'squat'
  | 'hinge'
  | 'lunge'
  | 'horizontal_push'
  | 'horizontal_pull'
  | 'vertical_push'
  | 'vertical_pull'
  | 'isolation'
  | 'core'

export type MuscleGroup =
  | 'quads'
  | 'hamstrings'
  | 'glutes'
  | 'calves'
  | 'chest'
  | 'back'
  | 'lats'
  | 'traps'
  | 'shoulders'
  | 'rear_delts'
  | 'biceps'
  | 'triceps'
  | 'forearms'
  | 'abs'
  | 'obliques'
  | 'lower_back'

export type Difficulty = 'beginner' | 'intermediate' | 'advanced'

/** Ограничения по здоровью, учитываемые при подборе упражнений */
export type Limitation = 'lower_back' | 'shoulder' | 'knee' | 'wrist' | 'neck' | 'hip'

export type DaysPerWeek = 2 | 3 | 4 | 5 | 6
export type SessionLength = 30 | 45 | 60 | 75 | 90

export interface UserProfile {
  sex: 'male' | 'female'
  age: number
  experience: ExperienceLevel
  goal: Goal
  daysPerWeek: DaysPerWeek
  sessionLength: SessionLength
  equipmentMode: EquipmentMode
  limitations: Limitation[]
  /** exercise.id, которые пользователь не хочет видеть в плане */
  dislikes: string[]
}

export interface Exercise {
  id: string
  name: string
  category: EquipmentCategory
  pattern: MovementPattern
  primaryMuscles: MuscleGroup[]
  secondaryMuscles: MuscleGroup[]
  difficulty: Difficulty
  /** Человеческое описание нужного инвентаря */
  equipment: string
  /** Является ли упражнение односторонним (выполняется на одну сторону) */
  unilateral: boolean
  /** Пошаговая техника */
  instructions: string[]
  /** Ключевые моменты, на которые смотреть в первую очередь */
  keyPoints: string[]
  /** Частые ошибки */
  commonMistakes: string[]
  breathing?: string
  /** ID YouTube-ролика (опционально). Если нет — показываем поиск техники. */
  videoId?: string
  /** Чем можно заменить упражнение */
  replacements: string[]
  /** При каких ограничениях упражнение исключается из подбора */
  contraindications: Limitation[]
  /** Отдых между подходами по умолчанию (сек) */
  defaultRestSec: number
}

export type ExerciseRole = 'compound' | 'accessory' | 'isolation'

export interface PlanExercise {
  exerciseId: string
  sets: number
  /** Диапазон повторений, например "8–10" или "30 сек" */
  reps: string
  /** Ожидаемая субъективная нагрузка (1–10) */
  rpe: number
  restSec: number
  role: ExerciseRole
}

export interface PlanDay {
  /** Например "w1-d1" */
  id: string
  week: number
  dayIndex: number
  title: string
  focus: string
  exercises: PlanExercise[]
  estimatedMinutes: number
  isDeload: boolean
}

export interface Plan {
  id: string
  createdAt: number
  /** Момент последнего изменения (мс) — для синхронизации */
  updatedAt?: number
  profile: UserProfile
  splitName: string
  weeks: number
  deloadWeek: number
  days: PlanDay[]
  notes: string[]
}

export interface SetLog {
  setIndex: number
  weight: number
  reps: number
  rpe?: number
  completed: boolean
}

export interface ExerciseLog {
  exerciseId: string
  name: string
  sets: SetLog[]
}

export interface WorkoutLog {
  id?: number
  /** Стабильный идентификатор для синхронизации между устройствами */
  uuid?: string
  /** Момент последнего изменения (мс) */
  updatedAt?: number
  date: number
  planDayId?: string
  planDayTitle: string
  week?: number
  dayIndex?: number
  exercises: ExerciseLog[]
  durationMin: number
  notes?: string
}

/** Запись об удалении — чтобы удаление реплицировалось на другие устройства */
export interface Tombstone {
  key: string
  deletedAt: number
}

export interface AppSettings {
  id: string
  activePlanId?: string
  installBannerDismissed?: boolean
  soundEnabled?: boolean
  /** Время последней успешной синхронизации (мс) */
  lastSyncAt?: number
}

export const DEFAULT_PROFILE: UserProfile = {
  sex: 'male',
  age: 30,
  experience: 'beginner',
  goal: 'general',
  daysPerWeek: 3,
  sessionLength: 60,
  equipmentMode: 'mixed',
  limitations: [],
  dislikes: [],
}
