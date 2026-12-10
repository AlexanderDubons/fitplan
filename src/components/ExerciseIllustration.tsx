import type { Pose } from '@/lib/figure'
import { getIllustration } from '@/data/illustrations'
import { Scene } from './figureRender'
import { frameViewBox, squareViewBox } from './figureSvg'

/**
 * Иллюстрация упражнения: две фазы движения (full) или стартовая поза (thumb).
 * Программная SVG-схема: фигура + инвентарь, работает офлайн и весит несколько КБ.
 */
export function ExerciseIllustration({
  exerciseId,
  size = 'full',
  className = '',
  showCaption = true,
}: {
  exerciseId: string
  size?: 'full' | 'thumb'
  className?: string
  showCaption?: boolean
}) {
  const ref = getIllustration(exerciseId)
  if (!ref) return null
  const { spec, overlays } = ref

  if (size === 'thumb') {
    return (
      <svg viewBox={squareViewBox(spec.start)} className={className} aria-hidden="true" role="presentation">
        <Scene pose={spec.start} overlays={overlays} />
      </svg>
    )
  }

  const frame = frameViewBox([spec.start, spec.end], overlays)
  const panel = (pose: Pose, n: number) => (
    <div className="relative flex-1">
      <svg viewBox={frame} className="block h-auto w-full">
        <Scene pose={pose} overlays={overlays} />
      </svg>
      <span className="absolute left-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-primary text-[11px] font-bold text-primary-foreground">
        {n}
      </span>
    </div>
  )

  return (
    <figure className={`overflow-hidden rounded-2xl border border-border bg-card ${className}`}>
      <div className="flex items-center gap-1 px-2 py-2">
        {panel(spec.start, 1)}
        <div className="shrink-0 text-muted-foreground" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </div>
        {panel(spec.end, 2)}
      </div>
      {showCaption && (
        <figcaption className="border-t border-border px-4 py-2 text-xs text-muted-foreground">
          Схема движения: <span className="font-medium text-foreground">1</span> — исходное положение,{' '}
          <span className="font-medium text-foreground">2</span> — конечная точка. Иллюстрация схематична —
          сверяйте детали с техникой и видео.
        </figcaption>
      )}
    </figure>
  )
}
