import type { EquipmentCategory, Exercise } from '@/types'
import { BARBELL_EXERCISES } from './barbell'
import { BODYWEIGHT_EXERCISES } from './bodyweight'
import { CABLE_EXERCISES } from './cables'
import { DUMBBELL_EXERCISES } from './dumbbell'
import { KETTLEBELL_EXERCISES } from './kettlebell'
import { MACHINE_EXERCISES } from './machines'

export const EXERCISES: Exercise[] = [
  ...MACHINE_EXERCISES,
  ...CABLE_EXERCISES,
  ...BARBELL_EXERCISES,
  ...DUMBBELL_EXERCISES,
  ...BODYWEIGHT_EXERCISES,
  ...KETTLEBELL_EXERCISES,
]

const byId = new Map<string, Exercise>()
for (const e of EXERCISES) {
  if (byId.has(e.id)) {
    throw new Error(`Дубликат exercise id: ${e.id}`)
  }
  byId.set(e.id, e)
}

export function getExercise(id: string): Exercise | undefined {
  return byId.get(id)
}

export function exercisesByCategory(category: EquipmentCategory): Exercise[] {
  return EXERCISES.filter((e) => e.category === category)
}

export { BARBELL_EXERCISES, BODYWEIGHT_EXERCISES, CABLE_EXERCISES, DUMBBELL_EXERCISES, KETTLEBELL_EXERCISES, MACHINE_EXERCISES }
