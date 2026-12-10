import type { Overlay } from '@/lib/figure'
import { LEG_POSES } from '@/lib/poses-legs'
import { UPPER_POSES } from '@/lib/poses-upper'
import { ISO_CORE_POSES } from '@/lib/poses-iso-core'
import { CORE_POSES } from '@/lib/poses-core'

export const POSES = { ...LEG_POSES, ...UPPER_POSES, ...ISO_CORE_POSES, ...CORE_POSES }

export interface IllustrationRef {
  pose: keyof typeof POSES | string
  /** Заменяет инвентарь позы по умолчанию */
  overlays?: Overlay[]
}

const pose = (p: string, overlays?: Overlay[]): IllustrationRef => (overlays ? { pose: p, overlays } : { pose: p })

/** Привязка упражнений к иллюстрациям */
export const ILLUSTRATIONS: Record<string, IllustrationRef> = {
  // Тренажёры
  leg_press: pose('legPress'),
  hack_squat: pose('hackSquat'),
  smith_squat: pose('squatBack'),
  leg_press_single_leg: pose('legPressSingleLeg'),
  leg_extension: pose('legExtension'),
  leg_curl_seated: pose('legCurlSeated'),
  leg_curl_lying: pose('legCurlLying'),
  hip_thrust_machine: pose('hipThrust', ['hipPad']),
  glute_kickback_machine: pose('gluteKickback'),
  back_extension_machine: pose('backExtension'),
  chest_press_machine: pose('chestPressMachine'),
  incline_chest_press_machine: pose('chestPressMachineIncline'),
  shoulder_press_machine: pose('shoulderPressSeated', ['seat', 'backPad']),
  assisted_dip_machine: pose('dip'),
  assisted_pull_up: pose('pullUp'),
  seated_row_machine: pose('seatedRow'),
  pec_deck: pose('pecDeck', ['seat']),
  rear_delt_machine: pose('reverseFlyMachine', ['seat']),
  lateral_raise_machine: pose('lateralRaise', []),
  bicep_curl_machine: pose('bicepMachine'),
  preacher_curl_machine: pose('preacherCurl'),
  tricep_extension_machine: pose('tricepMachine'),
  calf_raise_machine: pose('calfRaise', ['shoulderPad']),
  seated_calf_raise_machine: pose('calfSeated'),
  ab_crunch_machine: pose('crunchMachine'),
  // Блоки
  lat_pulldown: pose('pulldown'),
  lat_pulldown_neutral: pose('pulldown'),
  cable_row: pose('seatedRowCable'),
  cable_tricep_pushdown: pose('tricepPushdown'),
  cable_overhead_triceps: pose('overheadTricepCable'),
  cable_curl: pose('curl', ['cableLow']),
  cable_face_pull: pose('facePull'),
  cable_lateral_raise: pose('cableLateralRaise'),
  cable_crunch: pose('cableCrunch'),
  cable_pull_through: pose('pullThrough'),
  cable_crossover: pose('crossover'),
  // Штанга
  barbell_back_squat: pose('squatBack'),
  barbell_front_squat: pose('squatFront'),
  barbell_deadlift: pose('deadlift'),
  barbell_romanian_deadlift: pose('rdl'),
  barbell_hip_thrust: pose('hipThrust'),
  barbell_bench_press: pose('benchPress'),
  barbell_incline_bench_press: pose('benchPressIncline'),
  barbell_close_grip_bench: pose('benchPress'),
  barbell_overhead_press: pose('shoulderPress'),
  barbell_row: pose('rowBentOver'),
  barbell_curl: pose('curl'),
  barbell_shrug: pose('shrug'),
  barbell_lunge: pose('lungeBarbell'),
  barbell_split_squat: pose('bulgarian', ['benchUnderFoot', 'barbellShoulders']),
  // Гантели
  goblet_squat: pose('squatGoblet'),
  dumbbell_squat: pose('squatDumbbellShoulders'),
  dumbbell_bench_press: pose('benchPress', ['bench', 'dumbbells']),
  dumbbell_incline_press: pose('benchPressIncline', ['bench', 'dumbbells']),
  dumbbell_floor_press: pose('floorPress'),
  dumbbell_shoulder_press: pose('shoulderPressSeated'),
  dumbbell_arnold_press: pose('shoulderPressSeated'),
  dumbbell_row: pose('rowOneArm'),
  dumbbell_romanian_deadlift: pose('rdl', ['dumbbells']),
  dumbbell_lunge: pose('lunge'),
  dumbbell_split_squat: pose('bulgarian'),
  dumbbell_step_up: pose('stepUp'),
  dumbbell_lateral_raise: pose('lateralRaise'),
  dumbbell_reverse_fly: pose('reverseFly'),
  dumbbell_fly: pose('fly', []),
  dumbbell_curl: pose('curl', ['dumbbells']),
  hammer_curl: pose('curl', ['dumbbells']),
  dumbbell_kickback: pose('kickback'),
  dumbbell_overhead_triceps: pose('overheadTricep'),
  dumbbell_shrug: pose('shrug', ['dumbbells']),
  dumbbell_calf_raise: pose('calfRaise', ['dumbbells']),
  // Вес тела
  push_up: pose('pushUp'),
  pike_push_up: pose('pikePushUp'),
  pull_up: pose('pullUp'),
  negative_pull_up: pose('pullUp'),
  scapular_pull_up: pose('scapularPullUp'),
  inverted_row: pose('invertedRow'),
  bodyweight_squat: pose('squatArmsFront'),
  bodyweight_split_squat: pose('bulgarian', ['benchUnderFoot']),
  glute_bridge: pose('gluteBridge'),
  single_leg_glute_bridge: pose('gluteBridge'),
  plank: pose('plank'),
  side_plank: pose('sidePlank'),
  hanging_knee_raise: pose('hangingKneeRaise'),
  dead_bug: pose('deadBug'),
  bird_dog: pose('birdDog'),
  mountain_climbers: pose('mountainClimber'),
  calf_raise_bodyweight: pose('calfRaise'),
  wall_sit: pose('wallSit'),
  nordic_curl: pose('nordicCurl'),
  // Гири
  kettlebell_swing: pose('kettlebellSwing'),
  kettlebell_goblet_squat: pose('squatGoblet', ['kettlebell']),
  kettlebell_deadlift: pose('deadliftKettlebell'),
}

export type PoseKey = keyof typeof POSES

/** Возвращает спецификацию иллюстрации для упражнения (с инвентарём из привязки) */
export function getIllustration(exerciseId: string): { spec: (typeof POSES)[PoseKey]; overlays: Overlay[] } | null {
  const ref = ILLUSTRATIONS[exerciseId]
  if (!ref) return null
  const spec = POSES[ref.pose]
  if (!spec) return null
  return { spec, overlays: ref.overlays ?? spec.overlays }
}
