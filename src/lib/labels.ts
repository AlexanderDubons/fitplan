import type {
  Difficulty,
  EquipmentCategory,
  ExerciseRole,
  MuscleGroup,
  MovementPattern,
} from '@/types'
import { EQUIPMENT_MODE_INFO, GOAL_INFO, LEVEL_INFO } from '@/data/info'

export const MUSCLE_LABELS: Record<MuscleGroup, string> = {
  quads: 'Квадрицепс',
  hamstrings: 'Бицепс бедра',
  glutes: 'Ягодицы',
  calves: 'Икры',
  chest: 'Грудь',
  back: 'Спина',
  lats: 'Широчайшие',
  traps: 'Трапеции',
  shoulders: 'Плечи',
  rear_delts: 'Задние дельты',
  biceps: 'Бицепс',
  triceps: 'Трицепс',
  forearms: 'Предплечья',
  abs: 'Пресс',
  obliques: 'Косые мышцы',
  lower_back: 'Поясница',
}

export const PATTERN_LABELS: Record<MovementPattern, string> = {
  squat: 'Приседания',
  hinge: 'Тазодоминантное',
  lunge: 'Одностороннее',
  horizontal_push: 'Горизонтальный жим',
  horizontal_pull: 'Горизонтальная тяга',
  vertical_push: 'Вертикальный жим',
  vertical_pull: 'Вертикальная тяга',
  isolation: 'Изоляция',
  core: 'Кор',
}

export const CATEGORY_LABELS: Record<EquipmentCategory, string> = {
  machine: 'Тренажёр',
  cable: 'Блоки',
  barbell: 'Штанга',
  dumbbell: 'Гантели',
  kettlebell: 'Гиря',
  bodyweight: 'Вес тела',
}

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  beginner: 'Начальный',
  intermediate: 'Средний',
  advanced: 'Продвинутый',
}

export const ROLE_LABELS: Record<ExerciseRole, string> = {
  compound: 'Базовое',
  accessory: 'Вспомогательное',
  isolation: 'Изоляция',
}

export const muscleLabel = (m: MuscleGroup) => MUSCLE_LABELS[m]
export const goalLabel = (g: keyof typeof GOAL_INFO) => GOAL_INFO[g].label
export const levelLabel = (l: keyof typeof LEVEL_INFO) => LEVEL_INFO[l].label
export const equipmentModeLabel = (m: keyof typeof EQUIPMENT_MODE_INFO) => EQUIPMENT_MODE_INFO[m].label
