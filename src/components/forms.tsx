import type { ReactNode } from 'react'

export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="block">
      <span className="mb-2 block text-[15px] font-semibold">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-xs text-muted-foreground">{hint}</span>}
    </div>
  )
}

export interface SegmentOption<T> {
  value: T
  label: string
  description?: string
  icon?: ReactNode
}

const gridCols = { 1: 'grid-cols-1', 2: 'grid-cols-2', 3: 'grid-cols-3', 4: 'grid-cols-4', 5: 'grid-cols-5' } as const

/** Переключатель вариантов — как «карточки» (с описанием) или компактные сегменты */
export function SegmentedControl<T extends string | number>({
  options,
  value,
  onChange,
  columns = 2,
  className = '',
}: {
  options: SegmentOption<T>[]
  value: T
  onChange: (v: T) => void
  columns?: 1 | 2 | 3 | 4 | 5
  className?: string
}) {
  const rich = options.some((o) => o.description || o.icon)
  return (
    <div className={`grid gap-2 ${gridCols[columns]} ${className}`} role="radiogroup">
      {options.map((o) => {
        const selected = o.value === value
        return (
          <button
            key={String(o.value)}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(o.value)}
            className={`flex flex-col text-left transition-colors ${
              rich ? 'rounded-2xl border p-3.5' : 'h-11 items-center justify-center rounded-xl border text-center'
            } ${
              selected
                ? 'border-primary bg-primary-soft text-foreground'
                : 'border-border bg-card text-muted-foreground hover:bg-muted/60'
            }`}
          >
            {o.icon && <span className="mb-2 text-current">{o.icon}</span>}
            <span className="text-[15px] font-semibold leading-tight">{o.label}</span>
            {o.description && <span className="mt-1 text-xs leading-snug text-muted-foreground">{o.description}</span>}
          </button>
        )
      })}
    </div>
  )
}

export function Chip({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={selected}
      className={`inline-flex h-10 items-center rounded-full border px-4 text-sm font-medium transition-colors ${
        selected ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:bg-muted/60'
      }`}
    >
      {children}
    </button>
  )
}

export function Stepper({
  value,
  onChange,
  min,
  max,
  step = 1,
  suffix,
  format,
}: {
  value: number
  onChange: (v: number) => void
  min: number
  max: number
  step?: number
  suffix?: string
  format?: (v: number) => string
}) {
  const clamp = (v: number) => Math.max(min, Math.min(max, v))
  return (
    <div className="flex items-center justify-between rounded-2xl border border-border bg-card p-2">
      <button
        type="button"
        aria-label="Меньше"
        onClick={() => onChange(clamp(value - step))}
        disabled={value <= min}
        className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-2xl font-bold disabled:opacity-40"
      >
        −
      </button>
      <div className="text-center">
        <div className="text-3xl font-bold tabular">
          {format ? format(value) : value}
          {suffix && <span className="ml-1 text-base font-medium text-muted-foreground">{suffix}</span>}
        </div>
      </div>
      <button
        type="button"
        aria-label="Больше"
        onClick={() => onChange(clamp(value + step))}
        disabled={value >= max}
        className="flex h-12 w-12 items-center justify-center rounded-xl bg-muted text-2xl font-bold disabled:opacity-40"
      >
        +
      </button>
    </div>
  )
}

export function Toggle({ checked, onChange, label, description }: { checked: boolean; onChange: (v: boolean) => void; label: string; description?: string }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-3 rounded-xl border border-border bg-card px-4 py-3 text-left"
    >
      <span>
        <span className="block text-[15px] font-semibold">{label}</span>
        {description && <span className="block text-xs text-muted-foreground">{description}</span>}
      </span>
      <span className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? 'bg-primary' : 'bg-muted'}`}>
        <span
          className={`absolute top-0.5 h-6 w-6 rounded-full bg-white shadow transition-transform ${checked ? 'translate-x-5' : 'translate-x-0.5'}`}
        />
      </span>
    </button>
  )
}

export const inputClass =
  'h-11 w-full rounded-xl border border-border bg-card px-3 text-foreground placeholder:text-muted-foreground/60 focus:border-primary focus:outline-none'
