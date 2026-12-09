import { formatShortDate } from '@/lib/format'

/** Столбики объёма по неделям (CSS, без библиотек) */
export function VolumeBars({ points, formatValue }: { points: { date: number; value: number }[]; formatValue: (v: number) => string }) {
  const max = Math.max(1, ...points.map((p) => p.value))
  const hasData = points.some((p) => p.value > 0)
  if (!hasData) {
    return <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">Пока нет данных — завершите первую тренировку.</div>
  }
  const maxIndex = points.findIndex((p) => p.value === max)
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="flex h-36 items-end gap-2">
        {points.map((p, i) => (
          <div key={p.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <div className="w-full rounded-t-md bg-primary/80 transition-[height] duration-500" style={{ height: `${Math.max(3, (p.value / max) * 100)}%` }} />
            <div className={`text-[10px] leading-none ${i === maxIndex ? 'font-semibold text-foreground' : 'text-muted-foreground'}`}>
              {i === maxIndex || p.value === 0 ? formatValue(p.value) : ''}
            </div>
            <div className="text-[10px] text-muted-foreground">{formatShortDate(p.date)}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

/** Линия прогресса (максимальный вес по тренировкам) */
export function ProgressLine({ points, formatValue }: { points: { date: number; value: number }[]; formatValue: (v: number) => string }) {
  if (points.length < 2) {
    return (
      <div className="rounded-2xl border border-border bg-card p-6 text-center text-sm text-muted-foreground">
        Нужно минимум две тренировки с этим упражнением.
      </div>
    )
  }
  const W = 320
  const H = 120
  const padX = 8
  const padY = 18
  const values = points.map((p) => p.value)
  const min = Math.min(...values)
  const max = Math.max(...values)
  const range = Math.max(1, max - min)
  const x = (i: number) => padX + (i / (points.length - 1)) * (W - padX * 2)
  const y = (v: number) => H - padY - ((v - min) / range) * (H - padY * 2)
  const path = points.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.value).toFixed(1)}`).join(' ')
  const last = points[points.length - 1]!
  const first = points[0]!
  const trend = last.value - first.value
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <div className="mb-2 flex items-baseline justify-between">
        <div className="text-2xl font-bold tabular">{formatValue(last.value)}</div>
        <div className={`text-sm font-semibold tabular ${trend > 0 ? 'text-success' : trend < 0 ? 'text-danger' : 'text-muted-foreground'}`}>
          {trend > 0 ? '▲' : trend < 0 ? '▼' : '—'} {formatValue(Math.abs(trend))}
        </div>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-32 w-full" role="img" aria-label="График прогресса">
        <path d={`${path} L${x(points.length - 1)},${H - padY} L${x(0)},${H - padY} Z`} className="fill-primary/10" />
        <path d={path} className="stroke-primary" strokeWidth={2.5} fill="none" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        {points.map((p, i) => (
          <circle key={p.date} cx={x(i)} cy={y(p.value)} r={3.5} className="fill-primary stroke-card" strokeWidth={1.5} />
        ))}
      </svg>
      <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
        <span>{formatShortDate(first.date)}</span>
        <span>{formatShortDate(last.date)}</span>
      </div>
    </div>
  )
}
