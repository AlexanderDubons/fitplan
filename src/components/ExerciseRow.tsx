import type { PlanExercise } from '@/types'
import { getExercise } from '@/data/exercises'
import { formatRest } from '@/lib/format'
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
    <div className={`flex items-center gap-3 px-4 py-3 ${className}`}>
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
        <svg width="18" height="18" viewBox="0 0 64 64" fill="none" aria-hidden>
          <rect x="12.8" y="19.2" width="7" height="25.6" rx="1.6" fill="currentColor" />
          <rect x="19.8" y="23" width="3.9" height="18" rx="1.6" fill="currentColor" />
          <rect x="19.8" y="29.8" width="24.4" height="4.4" rx="2.2" fill="currentColor" opacity="0.5" />
          <rect x="40.3" y="23" width="3.9" height="18" rx="1.6" fill="currentColor" />
          <rect x="44.2" y="19.2" width="7" height="25.6" rx="1.6" fill="currentColor" />
        </svg>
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
