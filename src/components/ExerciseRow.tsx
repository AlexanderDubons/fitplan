import type { PlanExercise } from '@/types'
import { getExercise } from '@/data/exercises'
import { formatRest } from '@/lib/format'
import { ExerciseIllustration } from './ExerciseIllustration'
import { ChevronRightIcon } from './Icons'
import { Link } from 'react-router-dom'

/** Строка упражнения в списке дня/тренировки */
export function ExerciseRow({
  item,
  to,
  right,
  className = '',
}: {
  item: PlanExercise
  to?: string
  right?: React.ReactNode
  className?: string
}) {
  const ex = getExercise(item.exerciseId)
  if (!ex) return null
  const body = (
    <div className={`flex items-center gap-3 px-4 py-2.5 ${className}`}>
      <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary-soft/70">
        <ExerciseIllustration exerciseId={ex.id} size="thumb" className="h-full w-full" />
      </div>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[15px] font-semibold leading-snug">{ex.name}</div>
        <div className="mt-0.5 text-xs text-muted-foreground tabular">
          {item.sets} × {item.reps} · RPE {item.rpe} · отдых {formatRest(item.restSec)}
          {ex.unilateral ? ' · на каждую сторону' : ''}
        </div>
      </div>
      {right}
      {to && <ChevronRightIcon width={18} height={18} className="shrink-0 text-muted-foreground" />}
    </div>
  )
  if (to) {
    return (
      <Link to={to} className="block hover:bg-muted/60">
        {body}
      </Link>
    )
  }
  return body
}
