import { CheckIcon } from '@/components/Icons'
import { Card } from '@/components/ui'
import { formatDuration, formatVolume } from '@/lib/format'
import type { PlanDay } from '@/types'

export interface WorkoutSummaryData {
  sets: number
  volume: number
  minutes: number
}

/** Экран после сохранения тренировки */
export function WorkoutSummary({ day, summary }: { day: PlanDay; summary: WorkoutSummaryData }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center animate-in">
      <div className="flex h-20 w-20 items-center justify-center rounded-full bg-primary text-primary-foreground">
        <CheckIcon width={40} height={40} />
      </div>
      <h1 className="mt-6 text-[28px] font-bold tracking-tight">Тренировка сохранена</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Неделя {day.week} · {day.title}
      </p>
      <div className="mt-6 grid w-full grid-cols-3 gap-3">
        <Stat label="Подходы" value={summary.sets} />
        <Stat label="Объём" value={formatVolume(summary.volume)} />
        <Stat label="Время" value={formatDuration(summary.minutes * 60)} />
      </div>
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <Card className="px-3 py-3 text-center">
      <div className="text-xl font-bold tabular">{value}</div>
      <div className="mt-1 text-xs text-muted-foreground">{label}</div>
    </Card>
  )
}
