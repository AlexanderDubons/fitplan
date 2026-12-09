import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { InstallBanner } from '@/components/Install'
import { DumbbellIcon, SettingsIcon, SparkleIcon } from '@/components/Icons'
import { EmptyState, ProgressBar, Splash, Stat } from '@/components/indicators'
import { Button, Card, IconButton, SectionTitle } from '@/components/ui'
import { useActivePlan, useCompletedDayIds, useLogs, useProfile } from '@/hooks/useAppData'
import { logVolume, streakWeeks, totals } from '@/lib/analysis'
import { setActivePlan } from '@/lib/db'
import { formatShortDate, formatVolume, formatWeekday } from '@/lib/format'
import { generatePlan } from '@/lib/generator'
import { getDaysOfWeek, getNextDay } from '@/lib/plan'
import { NextWorkoutCard } from './NextWorkoutCard'

const DAY_MS = 86_400_000

export function Home() {
  const { profile } = useProfile()
  const { plan, loading } = useActivePlan()
  const { logs } = useLogs()
  const completed = useCompletedDayIds(logs)
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [showAllNotes, setShowAllNotes] = useState(false)

  if (!profile) return null
  if (loading) return <Splash />

  const nextDay = plan ? getNextDay(plan, completed) : undefined
  const currentWeek = nextDay?.week ?? plan?.weeks ?? 1
  const weekDays = plan ? getDaysOfWeek(plan, currentWeek) : []
  const doneInWeek = weekDays.filter((d) => completed.has(d.id)).length
  const all = totals(logs)
  const volume30 = logs.filter((l) => l.date > Date.now() - 30 * DAY_MS).reduce((s, l) => s + logVolume(l), 0)
  const streak = streakWeeks(logs)

  const createPlan = async () => {
    setBusy(true)
    try {
      await setActivePlan(generatePlan(profile))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="animate-in">
      <header className="flex items-start justify-between pb-5 pt-4">
        <div>
          <div className="text-sm capitalize text-muted-foreground">
            {formatWeekday(Date.now())}, {formatShortDate(Date.now())}
          </div>
          <h1 className="text-[32px] font-bold leading-tight tracking-tight">Сегодня</h1>
        </div>
        <IconButton to="/settings" label="Профиль и настройки">
          <SettingsIcon width={22} height={22} />
        </IconButton>
      </header>

      <InstallBanner />

      {plan ? (
        nextDay ? (
          <NextWorkoutCard day={nextDay} />
        ) : (
          <EmptyState
            icon={<SparkleIcon width={26} height={26} />}
            title="План завершён!"
            description="Вы прошли все недели программы. Составим следующую — с учётом текущего профиля."
            action={
              <Button onClick={() => void createPlan()} disabled={busy} fullWidth>
                {busy ? 'Составляем…' : 'Новый план'}
              </Button>
            }
          />
        )
      ) : (
        <EmptyState
          icon={<DumbbellIcon width={26} height={26} />}
          title="План ещё не составлен"
          description="FitPlan подберёт программу под ваш профиль за секунду."
          action={
            <Button onClick={() => void createPlan()} disabled={busy} fullWidth>
              {busy ? 'Составляем…' : 'Составить план'}
            </Button>
          }
        />
      )}

      {plan && (
        <section className="mt-7">
          <SectionTitle
            action={
              <span className="text-sm font-medium text-muted-foreground tabular">
                {doneInWeek} из {weekDays.length}
              </span>
            }
          >
            Неделя {currentWeek} <span className="font-normal text-muted-foreground">из {plan.weeks}</span>
          </SectionTitle>
          <ProgressBar value={weekDays.length ? doneInWeek / weekDays.length : 0} />
          <div className="mt-3 flex gap-2 overflow-x-auto no-scrollbar">
            {weekDays.map((d) => {
              const done = completed.has(d.id)
              const isNext = d.id === nextDay?.id
              return (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => void navigate(`/plan/${d.id}`)}
                  className={`flex shrink-0 flex-col items-center rounded-xl border px-3 py-2 text-xs transition-colors ${
                    isNext ? 'border-primary bg-primary-soft' : 'border-border bg-card hover:bg-muted/60'
                  } ${done ? 'opacity-70' : ''}`}
                >
                  <span className="font-semibold">{d.title}</span>
                  <span className={`mt-0.5 ${done ? 'text-success' : 'text-muted-foreground'}`}>
                    {done ? '✓ выполнено' : `${d.estimatedMinutes} мин`}
                  </span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      <section className="mt-7 grid grid-cols-3 gap-3">
        <Stat label="Тренировок" value={all.workouts} />
        <Stat label="Объём за 30 дней" value={formatVolume(volume30)} />
        <Stat label="Серия, недель" value={streak} />
      </section>

      {plan && (
        <section className="mt-7">
          <SectionTitle
            action={
              <button type="button" onClick={() => setShowAllNotes((v) => !v)} className="text-sm font-medium text-primary">
                {showAllNotes ? 'Свернуть' : 'Все'}
              </button>
            }
          >
            Рекомендации
          </SectionTitle>
          <Card className="divide-y divide-border">
            {(showAllNotes ? plan.notes : plan.notes.slice(0, 2)).map((n) => (
              <p key={n} className="px-4 py-3 text-sm leading-relaxed text-muted-foreground">
                {n}
              </p>
            ))}
          </Card>
        </section>
      )}
    </div>
  )
}
