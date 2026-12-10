import { posePoints, type Overlay, type Pose, type Pt } from '@/lib/figure'

// Примитивы SVG для иллюстраций: координаты позы (метры, y вверх) → px (100 px на метр, y вниз)

export const W = 260
export const H = 230
const SX = 100
const SY = 225
export const px = (p: Pt): [number, number] => [130 + p[0] * SX, SY - p[1] * SX]

export const line = (a: Pt, b: Pt, cls: string, width = 7, extra?: Record<string, unknown>) => {
  const [x1, y1] = px(a)
  const [x2, y2] = px(b)
  return <line x1={x1} y1={y1} x2={x2} y2={y2} className={cls} strokeWidth={width} strokeLinecap="round" {...extra} />
}

export const rectAt = (x: number, y: number, w: number, h: number, cls: string, rx = 3) => (
  <rect x={130 + x * SX} y={SY - (y + h) * SX} width={w * SX} height={h * SX} className={cls} rx={rx} />
)

/** Общий кадр для нескольких фаз: охватывает все точки с полями (и кабельные стойки), обе фазы в одном масштабе */
export function frameViewBox(poses: Pose[], overlays: Overlay[] = []): string {
  const pts = poses.flatMap((p) => posePoints(p))
  const xs = pts.map((q) => q[0])
  const ys = pts.map((q) => q[1])
  const hasCable = overlays.some((o) => o.startsWith('cable'))
  const minX = hasCable && overlays.some((o) => o.includes('Behind') || o === 'cablesBoth') ? -1.3 : Math.min(...xs) - 0.45
  const maxX = hasCable ? 1.3 : Math.max(...xs) + 0.45
  const maxY = hasCable ? 2.15 : Math.max(...ys) + 0.18
  const minY = Math.min(0, ...ys) - 0.03
  const height = Math.max(maxY - minY, 1.7)
  const [x0, yTop] = px([minX, minY + height])
  const [x1, yBottom] = px([maxX, minY])
  return `${x0.toFixed(1)} ${yTop.toFixed(1)} ${(x1 - x0).toFixed(1)} ${(yBottom - yTop).toFixed(1)}`
}


export const toeOf = (foot: Pt, toe?: Pt): Pt => toe ?? [foot[0] + 0.18, 0.02]

/** Квадратный viewBox вокруг фигуры — для миниатюр */
export function squareViewBox(p: Pose): string {
  const pts = posePoints(p)
  const xs = pts.map((q) => q[0])
  const ys = pts.map((q) => q[1])
  const minX = Math.min(...xs) - 0.35
  const maxX = Math.max(...xs) + 0.35
  const minY = Math.min(...ys) - 0.2
  const maxY = Math.max(...ys) + 0.2
  const [x0, yTop] = px([minX, maxY])
  const [x1, yBottom] = px([maxX, minY])
  const side = Math.max(x1 - x0, yBottom - yTop)
  const cx = (x0 + x1) / 2
  const cy = (yTop + yBottom) / 2
  return `${cx - side / 2} ${cy - side / 2} ${side} ${side}`
}
