import type {
  Difficulty,
  EquipmentCategory,
  Exercise,
  Limitation,
  MuscleGroup,
  MovementPattern,
} from '@/types'

/** Компактный формат описания упражнения для наполнения базы */
export interface ExerciseInput {
  id: string
  name: string
  category: EquipmentCategory
  pattern: MovementPattern
  primary: MuscleGroup[]
  secondary?: MuscleGroup[]
  difficulty: Difficulty
  /** Инвентарь, который нужен для выполнения */
  equipment: string
  /** Пошаговая техника */
  steps: string[]
  /** Ключевые моменты */
  keys: string[]
  /** Частые ошибки */
  mistakes: string[]
  breathing?: string
  /** Отдых между подходами по умолчанию, сек */
  rest: number
  videoId?: string
  /** Чем заменить */
  replacements?: string[]
  /** Ограничения, при которых упражнение исключается */
  avoid?: Limitation[]
  unilateral?: boolean
}

export function ex(e: ExerciseInput): Exercise {
  return {
    id: e.id,
    name: e.name,
    category: e.category,
    pattern: e.pattern,
    primaryMuscles: e.primary,
    secondaryMuscles: e.secondary ?? [],
    difficulty: e.difficulty,
    equipment: e.equipment,
    unilateral: e.unilateral ?? false,
    instructions: e.steps,
    keyPoints: e.keys,
    commonMistakes: e.mistakes,
    breathing: e.breathing,
    videoId: e.videoId,
    replacements: e.replacements ?? [],
    contraindications: e.avoid ?? [],
    defaultRestSec: e.rest,
  }
}
