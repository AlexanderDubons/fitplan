import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { CheckIcon, InfoIcon, PlusIcon } from '@/components/Icons'
import { ExerciseIllustration } from '@/components/ExerciseIllustration'
import { inputClass } from '@/components/forms'
import { Card } from '@/components/ui'
import { getExercise } from '@/data/exercises'
import { formatRest, formatShortDate } from '@/lib/format'
import type { ExerciseLog, PlanExercise } from '@/types'

export interface SetInput {
  weight: string
  reps: string
  done: boolean
}

/** Карточка упражнения в режиме тренировки: ввод веса/повторений и отметка подходов */
export function WorkoutExerciseCard({
  item,
  inputs,
  dayId,
  last,
  lastDate,
  onToggle,
  onChange,
  onAddSet,
}: {
  item: PlanExercise
  inputs: SetInput[]
  dayId: string
  last?: ExerciseLog
  lastDate?: number
  onToggle: (index: number) => void
  onChange: (index: number, patch: Partial<SetInput>) => void
  onAddSet: () => void
}) {
  const ex = getExercise(item.exerciseId)
  if (!ex) return null
  const doneCount = inputs.filter((s) => s.done).length
  const lastSets = last?.sets.filter((s) => s.completed) ?? []
  const detailTo = '/exercise/' + ex.id + '?from=' + encodeURIComponent('/workout/' + dayId)

  return (
    <Card className={doneCount > 0 && doneCount === inputs.length ? 'border-primary' : ''}>
      <div className="flex items-start justify-between gap-3 px-4 pb-2 pt-3">
        <div className="flex min-w-0 items-start gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-primary-soft/70">
            <ExerciseIllustration exerciseId={ex.id} size="thumb" className="h-full w-full" />
          </div>
          <div className="min-w-0">
            <Link to={detailTo} className="text-[16px] font-bold leading-snug hover:text-primary">
              {ex.name}
            </Link>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {item.sets} × {item.reps} · RPE {item.rpe} · отдых {formatRest(item.restSec)}
              {ex.unilateral ? ' · на каждую сторону' : ''}
            </div>
          </div>
        </div>
        <span className={`text-sm font-semibold tabular ${doneCount === inputs.length && doneCount > 0 ? 'text-primary' : 'text-muted-foreground'}`}>
          {doneCount}/{inputs.length}
        </span>
      </div>
      {lastSets.length > 0 && (
        <div className="px-4 pb-2 text-[11px] text-muted-foreground">
          <InfoIcon width={12} height={12} className="mr-1 inline -translate-y-0.5" />
          Прошлый раз{lastDate ? ` (${formatShortDate(lastDate)})` : ''}: {lastSets.map((s) => `${s.weight}×${s.reps}`).join(', ')}
        </div>
      )}
      <div className="divide-y divide-border">
        {inputs.map((s, i) => (
          <SetRow key={i} index={i} value={s} onToggle={() => onToggle(i)} onChange={(patch) => onChange(i, patch)} timeBased={item.reps.includes('сек')} />
        ))}
      </div>
      {doneCount === inputs.length && (
        <button
          type="button"
          onClick={onAddSet}
          className="flex w-full items-center justify-center gap-1 border-t border-border py-2 text-sm font-medium text-primary hover:bg-muted/60"
        >
          <PlusIcon width={14} height={14} /> Добавить подход
        </button>
      )}
    </Card>
  )
}

function SetRow({
  index,
  value,
  onToggle,
  onChange,
  timeBased,
}: {
  index: number
  value: SetInput
  onToggle: () => void
  onChange: (patch: Partial<SetInput>) => void
  timeBased: boolean
}) {
  return (
    <Row label={index + 1} done={value.done}>
      <Input value={value.weight} onChange={(v) => onChange({ weight: v })} placeholder="вес" inputMode="decimal" ariaLabel={`Подход ${index + 1}: вес`} />
      <span className="w-5 text-xs text-muted-foreground">кг</span>
      <Input
        value={value.reps}
        onChange={(v) => onChange({ reps: v })}
        placeholder={timeBased ? 'сек' : 'повт'}
        inputMode="numeric"
        ariaLabel={`Подход ${index + 1}: ${timeBased ? 'секунды' : 'повторения'}`}
      />
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={value.done}
        aria-label={value.done ? `Снять отметку с подхода ${index + 1}` : `Отметить подход ${index + 1} выполненным`}
        className={`ml-auto flex h-10 w-10 shrink-0 items-center justify-center rounded-full border transition-colors ${
          value.done ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card hover:bg-muted'
        }`}
      >
        <CheckIcon width={18} height={18} />
      </button>
    </Row>
  )
}

function Row({ label, done, children }: { label: ReactNode; done: boolean; children: ReactNode }) {
  return (
    <div className={`flex items-center gap-2 px-4 py-2 ${done ? 'bg-primary-soft/40' : ''}`}>
      <span className="w-5 text-xs font-semibold text-muted-foreground tabular">{label}</span>
      {children}
    </div>
  )
}

function Input({
  value,
  onChange,
  placeholder,
  inputMode,
  ariaLabel,
}: {
  value: string
  onChange: (v: string) => void
  placeholder: string
  inputMode: 'decimal' | 'numeric'
  ariaLabel: string
}) {
  return (
    <input
      type="text"
      inputMode={inputMode}
      autoComplete="off"
      aria-label={ariaLabel}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={`${inputClass} h-10 w-[72px] px-2 text-center font-semibold tabular`}
    />
  )
}
