import { useState } from 'react'
import { ChartIcon } from '@/components/Icons'
import { useConfirm } from '@/hooks/useConfirm'
import { ProgressLine, VolumeBars } from '@/components/charts'
import { EmptyState, Splash } from '@/components/indicators'
import { Button, Card, ScreenHeader, SectionTitle } from '@/components/ui'
import { useLogs } from '@/hooks/useAppData'
import { exerciseProgress, logSets, logVolume, totals, weeklyVolume } from '@/lib/analysis'
import { deleteLog } from '@/lib/db'
import { formatDate, formatWeight, formatWeekday } from '@/lib/format'
import { inputClass } from '@/components/forms'

export function History() {
  const { logs, loading } = useLogs()
  const [exerciseId, setExerciseId] = useState('')
  const confirm = useConfirm()

  if (loading) return <Splash />

  const exerciseNames = new Map<string, string>()
  for (const l of logs) for (const e of l.exercises) if (!exerciseNames.has(e.exerciseId)) exerciseNames.set(e.exerciseId, e.name)
  const selected = exerciseId && exerciseNames.has(exerciseId) ? exerciseId : (exerciseNames.keys().next().value as string | undefined)
  const points = selected ? exerciseProgress(logs, selected) : []
  const weekly = weeklyVolume(logs, 8)
  const all = totals(logs)

  return (
    <div className="animate-in">
      <ScreenHeader title="История" subtitle={`${all.workouts} тренировок · ${formatWeight(all.volume)} · ${all.sets} подходов`} back />

      {logs.length === 0 ? (
        <EmptyState
          icon={<ChartIcon width={26} height={26} />}
          title="Пока пусто"
          description="Завершите первую тренировку — здесь появятся объём, графики прогресса и список занятий."
          action={
            <Button to="/plan" fullWidth>
              К плану
            </Button>
          }
        />
      ) : (
        <>
          <section>
            <SectionTitle>Объём по неделям</SectionTitle>
            <VolumeBars points={weekly.map((p) => ({ date: p.weekStart, value: p.volume }))} formatValue={(v) => `${Math.round(v / 1000)} т`} />
          </section>

          <section className="mt-6">
            <SectionTitle>Прогресс по упражнению</SectionTitle>
            <div className="relative mb-3">
              <select
                value={selected}
                onChange={(e) => setExerciseId(e.target.value)}
                className={`${inputClass} appearance-none pr-10 font-medium`}
                aria-label="Выберите упражнение"
              >
                {[...exerciseNames.entries()].map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground">▾</span>
            </div>
            <ProgressLine points={points.map((p) => ({ date: p.date, value: p.maxWeight }))} formatValue={formatWeight} />
          </section>

          <section className="mt-6">
            <SectionTitle>Тренировки</SectionTitle>
            <Card className="divide-y divide-border">
              {[...logs].reverse().map((l) => (
                <div key={l.id} className="flex items-center gap-3 px-4 py-3">
                  <div className="w-14 shrink-0 text-center">
                    <div className="text-lg font-bold tabular leading-none">{new Date(l.date).getDate()}</div>
                    <div className="text-[11px] text-muted-foreground">{formatDate(l.date).split(' ')[1]}</div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="truncate text-[15px] font-semibold">{l.planDayTitle}</div>
                    <div className="text-xs text-muted-foreground">
                      {formatWeekday(l.date)} · {logSets(l)} подходов · {formatWeight(logVolume(l))} · {l.durationMin} мин
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Удалить тренировку"
                    onClick={() => {
                      if (l.id === undefined) return
                      void (async () => {
                        const ok = await confirm({
                          title: 'Удалить тренировку?',
                          message: `${l.planDayTitle} · ${formatDate(l.date)}. Действие нельзя отменить.`,
                          confirmLabel: 'Удалить',
                          danger: true,
                        })
                        if (ok) await deleteLog(l.id!)
                      })()
                    }}
                    className="rounded-lg p-2 text-sm text-muted-foreground hover:bg-muted hover:text-danger"
                  >
                    Удалить
                  </button>
                </div>
              ))}
            </Card>
          </section>
        </>
      )}
    </div>
  )
}
