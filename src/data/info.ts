import type { EquipmentCategory, EquipmentMode, ExperienceLevel, Goal, Limitation, SessionLength } from '@/types'

// Справочники для интерфейса и онбординга

export const GOAL_INFO: Record<Goal, { label: string; description: string }> = {
  strength: { label: 'Сила', description: 'Тяжёлые базовые движения, мало повторений, длинный отдых' },
  hypertrophy: { label: 'Мышечная масса', description: 'Средние повторения, объёмная работа на каждую группу' },
  fat_loss: { label: 'Похудение', description: 'Плотные тренировки с коротким отдыхом и лишним расходом калорий' },
  endurance: { label: 'Выносливость', description: 'Много повторений, лёгкие веса, минимальный отдых' },
  general: { label: 'Общая форма', description: 'Сбалансированная программа для тонуса и здоровья' },
}

export const LEVEL_INFO: Record<ExperienceLevel, { label: string; description: string }> = {
  novice: { label: 'Новичок', description: 'Тренируюсь меньше 6 месяцев или только начинаю' },
  beginner: { label: 'Начинающий', description: 'От 6 месяцев до 2 лет регулярных тренировок' },
  intermediate: { label: 'Средний', description: '2–4 года, знаю технику основных упражнений' },
  advanced: { label: 'Опытный', description: 'Более 4 лет, работаю с большими весами' },
}

export const EQUIPMENT_MODE_INFO: Record<
  EquipmentMode,
  { label: string; description: string; allowed: EquipmentCategory[] }
> = {
  machines: {
    label: 'Тренажёры',
    description: 'Тренажёры и блочные системы. Безопасно, удобно для новичков.',
    allowed: ['machine', 'cable', 'bodyweight'],
  },
  free_weights: {
    label: 'Свободные веса',
    description: 'Штанги, гантели, гири и вес тела. Больше мышц-стабилизаторов.',
    allowed: ['barbell', 'dumbbell', 'kettlebell', 'bodyweight'],
  },
  mixed: {
    label: 'Смешанная',
    description: 'Базовые движения со свободными весами, изоляция — в тренажёрах.',
    allowed: ['machine', 'cable', 'barbell', 'dumbbell', 'kettlebell', 'bodyweight'],
  },
}

export const LIMITATION_INFO: Record<Limitation, { label: string; description: string }> = {
  lower_back: { label: 'Поясница', description: 'Исключаем становую тягу, наклонные тяги, гиперэкстензию' },
  shoulder: { label: 'Плечи', description: 'Исключаем жимы над головой, брусья, подтягивания' },
  knee: { label: 'Колени', description: 'Исключаем гакк, выпады, разгибания ног, глубокие приседы' },
  wrist: { label: 'Запястья', description: 'Исключаем упражнения с нагрузкой на согнутое запястье' },
  neck: { label: 'Шея', description: 'Исключаем шраги и нагрузку на трапеции' },
  hip: { label: 'Тазобедренные суставы', description: 'Исключаем глубокие приседы и выпады' },
}

export const SESSION_LENGTHS: SessionLength[] = [30, 45, 60, 75, 90]

export const PLAN_NOTES: string[] = [
  'Разминка перед каждой тренировкой: 5 минут лёгкого кардио, суставная гимнастика и 1–2 разминочных подхода в первых двух упражнениях.',
  'RPE — субъективная нагрузка от 1 до 10. RPE 8 означает, что вы могли бы сделать ещё 2 повторения.',
  'Отдых между подходами — ориентир. Для крупных мышц отдыхайте дольше, для мелких — меньше.',
  'Техника важнее веса: если упражнение «ломается», снизьте вес.',
]

export const DELOAD_NOTE =
  'Разгрузочная неделя: вес снижен ориентировочно на 30–40 %, подходов меньше. Не работайте до отказа — дайте телу восстановиться.'

export const RECOVERY_NOTE =
  'Между тренировками одной группы мышц должно пройти минимум 48 часов. Сон 7–9 часов и достаточно белка (1,6–2 г на кг веса) — обязательная часть программы.'

export const DISCLAIMER =
  'FitPlan не является медицинской рекомендацией. Перед началом тренировок проконсультируйтесь с врачом, особенно при хронических заболеваниях и травмах.'
