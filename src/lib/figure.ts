// Программные иллюстрации упражнений: фигура из суставов в нормализованных координатах
// (1 единица = 1 м, y — вверх от пола). Два вида: сбоку (фигура смотрит вправо) и спереди.

export type Pt = [number, number]

export interface Pose {
  view: 'side' | 'front'
  head: Pt
  neck: Pt
  hip: Pt
  /** F — ближняя/правая конечность, B — дальняя/левая (рисуется светлее) */
  shoulderF: Pt
  shoulderB: Pt
  elbowF: Pt
  elbowB: Pt
  handF: Pt
  handB: Pt
  kneeF: Pt
  kneeB: Pt
  footF: Pt
  footB: Pt
  /** Кончик стопы (по умолчанию — вперёд от голеностопа) */
  toeF?: Pt
  toeB?: Pt
}

/** Базовая стойка сбоку */
export const SIDE = (o: Partial<Pose> = {}): Pose => ({
  view: 'side',
  head: [0.02, 1.72],
  neck: [0, 1.56],
  hip: [0, 0.98],
  shoulderF: [0.05, 1.5],
  shoulderB: [-0.04, 1.5],
  elbowF: [0.07, 1.22],
  elbowB: [-0.04, 1.22],
  handF: [0.1, 0.92],
  handB: [0, 0.92],
  kneeF: [0.05, 0.52],
  kneeB: [-0.04, 0.52],
  footF: [0.1, 0.04],
  footB: [-0.06, 0.04],
  ...o,
})

/** Базовая стойка спереди */
export const FRONT = (o: Partial<Pose> = {}): Pose => ({
  view: 'front',
  head: [0, 1.72],
  neck: [0, 1.56],
  hip: [0, 0.98],
  shoulderF: [0.2, 1.5],
  shoulderB: [-0.2, 1.5],
  elbowF: [0.24, 1.2],
  elbowB: [-0.24, 1.2],
  handF: [0.26, 0.9],
  handB: [-0.26, 0.9],
  kneeF: [0.1, 0.52],
  kneeB: [-0.1, 0.52],
  footF: [0.1, 0.04],
  footB: [-0.1, 0.04],
  ...o,
})

/** Сдвиг всей фигуры (для поз, где нужно поднять/опустить тело целиком) */
export function shift(p: Pose, dx: number, dy: number): Pose {
  const m = (q: Pt): Pt => [q[0] + dx, q[1] + dy]
  return {
    ...p,
    head: m(p.head),
    neck: m(p.neck),
    hip: m(p.hip),
    shoulderF: m(p.shoulderF),
    shoulderB: m(p.shoulderB),
    elbowF: m(p.elbowF),
    elbowB: m(p.elbowB),
    handF: m(p.handF),
    handB: m(p.handB),
    kneeF: m(p.kneeF),
    kneeB: m(p.kneeB),
    footF: m(p.footF),
    footB: m(p.footB),
    toeF: p.toeF ? m(p.toeF) : undefined,
    toeB: p.toeB ? m(p.toeB) : undefined,
  }
}

/** Инвентарь и окружение, привязанные к суставам */
export type Overlay =
  | 'barbell' // гриф в руках
  | 'barbellShoulders' // гриф на плечах
  | 'barbellHips' // гриф на бёдрах (ягодичный мостик)
  | 'dumbbells'
  | 'kettlebell'
  | 'cableTop' // блок справа, трос сверху
  | 'cableMid'
  | 'cableLow'
  | 'cableLowBehind' // нижний блок сзади (тяга между ног)
  | 'cableTopBehind' // верхний блок сзади (французский жим на блоке)
  | 'cablesBoth' // два блока по бокам (кроссовер)
  | 'bench' // скамья под корпусом
  | 'benchBehind' // скамья за спиной (ягодичный мостик)
  | 'benchUnderFoot'
  | 'benchAhead' // скамья впереди (зашагивания)
  | 'seat' // сиденье (тренажёры сидя)
  | 'backPad' // спинка (тренажёры)
  | 'chestPad' // упор в грудь (рычажная тяга)
  | 'pullupBar'
  | 'dipBars'
  | 'wall'
  | 'platform' // платформа (жим ногами)
  | 'anklePad' // валик на голеностопе
  | 'armPad' // подушка под предплечьем (скамья Скотта)
  | 'kneePad' // валик на коленях (икры сидя)
  | 'hipPad' // упор под бёдрами (гиперэкстензия)
  | 'shoulderPad' // валики на плечах (икры стоя в тренажёре)
  | 'floor'

export interface PoseSpec {
  label: string
  start: Pose
  end: Pose
  overlays: Overlay[]
}

/** Все точки позы — для проверки, что координаты в разумных пределах */
export function posePoints(p: Pose): Pt[] {
  return [
    p.head, p.neck, p.hip, p.shoulderF, p.shoulderB, p.elbowF, p.elbowB, p.handF, p.handB, p.kneeF, p.kneeB, p.footF, p.footB,
    ...(p.toeF ? [p.toeF] : []),
    ...(p.toeB ? [p.toeB] : []),
  ]
}
