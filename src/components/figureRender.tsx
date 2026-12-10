import type { ReactNode } from 'react'
import type { Overlay, Pose, Pt } from '@/lib/figure'
import { line, px, rectAt, toeOf } from './figureSvg'

/** Фигура: дальние конечности светлее, затем корпус, затем ближние конечности */
export function Figure({ pose: p }: { pose: Pose }) {
  const far = 'stroke-foreground opacity-40'
  const near = 'stroke-foreground'
  const front = p.view === 'front'
  return (
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      {line(p.shoulderB, p.elbowB, far)}
      {line(p.elbowB, p.handB, far)}
      {line(p.hip, p.kneeB, far)}
      {line(p.kneeB, p.footB, far)}
      {line(p.footB, front ? [p.footB[0] - 0.09, 0.02] : toeOf(p.footB, p.toeB), far)}
      {line(p.hip, p.neck, 'stroke-foreground', 9)}
      {line(p.shoulderB, p.shoulderF, 'stroke-foreground', 7)}
      {(() => {
        const [cx, cy] = px(p.head)
        return <circle cx={cx} cy={cy} r={12} className="fill-foreground" />
      })()}
      {line(p.shoulderF, p.elbowF, near)}
      {line(p.elbowF, p.handF, near)}
      {line(p.hip, p.kneeF, near)}
      {line(p.kneeF, p.footF, near)}
      {line(p.footF, front ? [p.footF[0] + 0.09, 0.02] : toeOf(p.footF, p.toeF), near)}
    </g>
  )
}

/** Инвентарь и окружение (рисуются под фигурой) */
export function Overlays({ pose: p, overlays }: { pose: Pose; overlays: Overlay[] }) {
  const pad = 'fill-primary/15 stroke-primary/70'
  const env = 'stroke-muted-foreground'
  const has = (o: Overlay) => overlays.includes(o)
  const items: ReactNode[] = []

  if (has('floor')) items.push(line([-1.25, 0.01], [1.25, 0.01], 'stroke-border', 3, { strokeDasharray: '6 6' }))
  if (has('wall')) {
    const x = Math.min(p.hip[0], p.neck[0], p.shoulderB[0], p.footB[0]) - 0.08
    items.push(line([x, 0], [x, 2.2], env, 4))
  }
  const benchLike = (x0: number, x1: number, top: number) => {
    items.push(rectAt(x0, top - 0.08, x1 - x0, 0.08, 'fill-card stroke-border'))
    items.push(line([x0 + 0.08, top - 0.08], [x0 + 0.08, 0], 'stroke-border', 5))
    items.push(line([x1 - 0.08, top - 0.08], [x1 - 0.08, 0], 'stroke-border', 5))
  }
  if (has('bench')) benchLike(Math.min(p.hip[0], p.neck[0]) - 0.3, Math.max(p.hip[0], p.neck[0]) + 0.25, Math.min(p.hip[1], p.neck[1]) - 0.06)
  if (has('benchBehind')) benchLike(p.shoulderB[0] - 0.45, p.shoulderB[0] - 0.02, p.shoulderB[1] - 0.04)
  if (has('benchUnderFoot')) benchLike(p.footB[0] - 0.3, p.footB[0] + 0.2, p.footB[1] - 0.03)
  if (has('benchAhead')) benchLike(0.3, 0.95, 0.45)
  if (has('seat')) {
    const top = p.hip[1] - 0.06
    items.push(rectAt(p.hip[0] - 0.22, top - 0.08, 0.5, 0.08, pad))
    items.push(line([p.hip[0] + 0.03, top - 0.08], [p.hip[0] + 0.03, 0], 'stroke-primary/50', 5))
  }
  const side = p.view === 'side'
  if (side && (has('backPad') || has('chestPad') || has('armPad'))) {
    items.push(line([p.neck[0] - 0.16, p.hip[1] - 0.1], [p.neck[0] - 0.16, p.neck[1] + 0.12], 'stroke-primary/60', 12))
  }
  if (has('hipPad')) items.push(rectAt(p.hip[0] - 0.28, p.hip[1] - 0.14, 0.5, 0.1, pad))
  if (side && has('chestPad')) items.push(line([p.shoulderF[0] + 0.18, p.shoulderF[1] - 0.3], [p.shoulderF[0] + 0.18, p.shoulderF[1] + 0.1], 'stroke-primary/60', 12))
  if (has('platform')) {
    const t = p.toeF ?? p.footF
    items.push(line([t[0] + 0.1, t[1] - 0.55], [t[0] + 0.1, t[1] + 0.45], env, 6))
  }
  if (has('pullupBar')) {
    const y = Math.max(p.handF[1], p.handB[1]) + 0.06
    items.push(line([-0.75, y], [0.75, y], env, 5))
    items.push(line([-0.75, y], [-0.75, 0], env, 5))
    items.push(line([0.75, y], [0.75, 0], env, 5))
  }
  if (has('dipBars')) {
    for (const h of [p.handF, p.handB]) items.push(line([h[0] - 0.2, h[1] - 0.03], [h[0] + 0.2, h[1] - 0.03], env, 5))
    items.push(line([p.handF[0] + 0.15, p.handF[1] - 0.03], [p.handF[0] + 0.15, 0], env, 5))
    items.push(line([p.handB[0] + 0.15, p.handB[1] - 0.03], [p.handB[0] + 0.15, 0], env, 5))
  }
  if (has('anklePad')) for (const f of [p.footF, p.footB]) items.push(rectAt(f[0] - 0.07, f[1] - 0.05, 0.14, 0.1, pad, 5))
  if (has('kneePad')) for (const k of [p.kneeF, p.kneeB]) items.push(rectAt(k[0] - 0.09, k[1] + 0.02, 0.18, 0.08, pad, 5))
  if (has('shoulderPad')) items.push(rectAt(p.neck[0] - 0.2, p.shoulderF[1] + 0.1, 0.4, 0.1, pad, 5))
  if (has('armPad')) {
    items.push(line([p.elbowF[0], p.elbowF[1] - 0.08], [p.shoulderF[0], p.shoulderF[1] - 0.08], 'stroke-primary/60', 12))
    items.push(line([p.elbowF[0], p.elbowF[1] - 0.1], [p.elbowF[0], 0], 'stroke-primary/50', 5))
  }
  const cable = (colX: number, pulleyY: number, to: Pt[]) => {
    items.push(line([colX, 0.05], [colX, 2.1], 'stroke-muted-foreground/50', 4, { strokeDasharray: '4 5' }))
    const [cx, cy] = px([colX, pulleyY])
    items.push(<circle key={`c${colX}-${pulleyY}`} cx={cx} cy={cy} r={6} className="fill-primary" />)
    for (const t of to) items.push(line([colX, pulleyY], t, 'stroke-primary', 2))
  }
  if (has('cableTop')) cable(1.18, 2.05, [p.handF, p.handB])
  if (has('cableMid')) cable(1.18, 1.1, [p.handF, p.handB])
  if (has('cableLow')) cable(1.18, 0.15, [p.handF])
  if (has('cableLowBehind')) cable(-1.18, 0.15, [p.handF, p.handB])
  if (has('cableTopBehind')) cable(-1.18, 2.05, [p.handF, p.handB])
  if (has('cablesBoth')) {
    cable(1.18, 2.05, [p.handF])
    cable(-1.18, 2.05, [p.handB])
  }
  return <g fill="none" strokeLinecap="round">{items}</g>
}
/** Инвентарь в руках — рисуется поверх фигуры */
export function HandEquipment({ pose: p, overlays }: { pose: Pose; overlays: Overlay[] }) {
  const items: ReactNode[] = []
  const has = (o: Overlay) => overlays.includes(o)
  const barbell = (center: Pt, half: number, plateH: number) => {
    items.push(line([center[0] - half, center[1]], [center[0] + half, center[1]], 'stroke-muted-foreground', 4))
    for (const s of [-1, 1]) {
      const x = center[0] + s * (half - 0.03)
      items.push(rectAt(x - 0.04, center[1] - plateH / 2, 0.08, plateH, 'fill-primary/30 stroke-primary', 3))
    }
  }
  if (has('barbell')) barbell(p.handF, 0.62, 0.36)
  if (has('barbellShoulders')) barbell([p.shoulderF[0] - 0.03, p.shoulderF[1] + 0.05], 0.62, 0.3)
  if (has('barbellHips')) barbell([p.hip[0], p.hip[1] + 0.06], 0.62, 0.3)
  if (has('dumbbells')) {
    for (const h of [p.handF, p.handB]) {
      items.push(line([h[0] - 0.1, h[1]], [h[0] + 0.1, h[1]], 'stroke-primary', 7))
      items.push(line([h[0] - 0.11, h[1] - 0.05], [h[0] - 0.11, h[1] + 0.05], 'stroke-primary', 7))
      items.push(line([h[0] + 0.11, h[1] - 0.05], [h[0] + 0.11, h[1] + 0.05], 'stroke-primary', 7))
    }
  }
  if (has('kettlebell')) {
    for (const h of [p.handF, p.handB]) {
      const [cx, cy] = px([h[0], h[1] - 0.14])
      items.push(<circle cx={cx} cy={cy} r={11} className="fill-primary/30 stroke-primary" strokeWidth={3} />)
      const [hx, hy] = px(h)
      items.push(<path d={`M${hx - 6} ${hy + 2} Q${hx} ${hy - 10} ${hx + 6} ${hy + 2}`} className="stroke-primary" strokeWidth={3} fill="none" />)
    }
  }
  return <g fill="none" strokeLinecap="round" strokeLinejoin="round">{items}</g>
}

/** Полная сцена: окружение → фигура → инвентарь в руках */
export function Scene({ pose, overlays }: { pose: Pose; overlays: Overlay[] }) {
  return (
    <>
      <Overlays pose={pose} overlays={overlays} />
      <Figure pose={pose} />
      <HandEquipment pose={pose} overlays={overlays} />
    </>
  )
}