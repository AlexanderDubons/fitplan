import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RestTimer, type RestState } from '@/components/RestTimer'
import { useConfirm } from '@/hooks/useConfirm'
import { AlertIcon, XIcon } from '@/components/Icons'
import { Button, Card, IconButton } from '@/components/ui'
import { getExercise } from '@/data/exercises'
import { useLogs, useSettings } from '@/hooks/useAppData'
import { logSets, logVolume } from '@/lib/analysis'
import { addLog } from '@/lib/db'
import { formatDuration } from '@/lib/format'
import { beep, unlockAudio, vibrate } from '@/lib/sound'
import type { ExerciseLog, PlanDay, SetLog, WorkoutLog } from '@/types'
import { type SetInput, WorkoutExerciseCard } from './WorkoutExerciseCard'
import { WorkoutSummary, type WorkoutSummaryData } from './WorkoutSummary'
import { initSession, sessionTotals, toNumber, useElapsed, type Session } from './workoutLogic'

export function WorkoutSession({ day, onExit }: { day: PlanDay; onExit: () => void }) {
  const { logs } = useLogs()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const [startedAt] = useState(() => Date.now())
  const [session, setSession] = useState<Session>(() => initSession(day, logs))
  const [rest, setRest] = useState<RestState | null>(null)
  const [summary, setSummary] = useState<WorkoutSummaryData | null>(null)
  const [saving, setSaving] = useState(false)
  const confirm = useConfirm()
  const elapsed = useElapsed(startedAt, summary === null)

  // Последние логи по упражнениям — подсказка веса
  const lastMap = useMemo(() => {
    const m = new Map<string, { log: ExerciseLog; date: number }>()
    for (const l of logs) {
      for (const e of l.exercises) {
        const cur = m.get(e.exerciseId)
        if (!cur || l.date > cur.date) m.set(e.exerciseId, { log: e, date: l.date })
      }
    }
    return m
  }, [logs])

  const totals = useMemo(() => sessionTotals(session), [session])
  const anyDone = totals.done > 0

  const toggle = (exerciseId: string, restSec: number) => (index: number) => {
    const marking = !(session[exerciseId]?.[index]?.done ?? false)
    setSession((s) => ({
      ...s,
      [exerciseId]: (s[exerciseId] ?? []).map((set, i) => (i === index ? { ...set, done: !set.done } : set)),
    }))
    if (marking) {
      unlockAudio()
      vibrate(30)
      setRest({ endsAt: Date.now() + restSec * 1000, totalSec: restSec })
    }
  }

  const change = (exerciseId: string) => (index: number, patch: Partial<SetInput>) =>
    setSession((s) => ({
      ...s,
      [exerciseId]: (s[exerciseId] ?? []).map((set, i) => (i === index ? { ...set, ...patch } : set)),
    }))

  const addSet = (exerciseId: string) => () =>
    setSession((s) => ({ ...s, [exerciseId]: [...(s[exerciseId] ?? []), { weight: '', reps: '', done: false }] }))

  const adjustRest = (delta: number) =>
    setRest((r) => (r ? { endsAt: r.endsAt + delta * 1000, totalSec: Math.max(5, r.totalSec + delta) } : r))

  const exit = async () => {
    if (anyDone) {
      const ok = await confirm({
        title: 'Выйти из тренировки?',
        message: 'Отмеченные подходы не будут сохранены.',
        confirmLabel: 'Выйти',
        danger: true,
      })
      if (!ok) return
    }
    onExit()
  }

  const finish = async () => {
    if (!anyDone) {
      const ok = await confirm({
        title: 'Нет отмеченных подходов',
        message: 'Завершить тренировку без сохранения?',
        confirmLabel: 'Выйти',
      })
      if (ok) onExit()
      return
    }
    if (totals.done < totals.all) {
      const ok = await confirm({
        title: `Отмечено ${totals.done} из ${totals.all} подходов`,
        message: 'Сохранить тренировку с неполным объёмом?',
        confirmLabel: 'Сохранить',
      })
      if (!ok) return
    }
    setSaving(true)
    try {
      const exercises: ExerciseLog[] = day.exercises.flatMap((pe) => {
        const ex = getExercise(pe.exerciseId)
        const sets: SetLog[] = (session[pe.exerciseId] ?? []).map((s, i) => ({
          setIndex: i,
          weight: toNumber(s.weight),
          reps: toNumber(s.reps),
          completed: s.done,
        }))
        if (!ex || !sets.some((s) => s.completed)) return []
        return [{ exerciseId: pe.exerciseId, name: ex.name, sets }]
      })
      const log: WorkoutLog = {
        date: Date.now(),
        planDayId: day.id,
        planDayTitle: day.title,
        week: day.week,
        dayIndex: day.dayIndex,
        exercises,
        durationMin: Math.max(1, Math.round((Date.now() - startedAt) / 60_000)),
      }
      await addLog(log)
      setRest(null)
      setSummary({ sets: logSets(log), volume: logVolume(log), minutes: log.durationMin })
      beep(1)
      vibrate([80, 60, 80, 60, 120])
    } finally {
      setSaving(false)
    }
  }

  if (summary) {
    return (
      <div className="mx-auto flex min-h-dvh max-w-2xl flex-col px-5 pb-safe pt-10">
        <WorkoutSummary day={day} summary={summary} />
        <div className="flex gap-3 pt-8">
          <Button size="lg" variant="outline" fullWidth onClick={() => void navigate('/history')}>
            К истории
          </Button>
          <Button size="lg" fullWidth onClick={() => void navigate('/')}>
            На главную
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-2xl flex-col">
      <header className="sticky top-0 z-20 flex items-center gap-2 border-b border-border bg-background/90 px-3 pb-3 pt-safe backdrop-blur">
        <IconButton label="Выйти из тренировки" onClick={() => void exit()}>
          <XIcon width={20} height={20} />
        </IconButton>
        <div className="min-w-0 flex-1">
          <div className="truncate text-[17px] font-bold leading-tight">{day.title}</div>
          <div className="text-xs text-muted-foreground">
            Неделя {day.week} · {day.focus} · {totals.done}/{totals.all}
          </div>
        </div>
        <div className="text-xl font-bold tabular">{formatDuration(elapsed)}</div>
      </header>

      <main className="flex-1 space-y-3 px-4 py-4">
        {day.isDeload && (
          <Card className="flex gap-3 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
            <AlertIcon width={18} height={18} className="mt-0.5 shrink-0 text-warning" />
            <span>Разгрузочная неделя: вес на 30–40 % легче обычного, без отказа.</span>
          </Card>
        )}
        {day.exercises.map((pe) => (
          <WorkoutExerciseCard
            key={pe.exerciseId}
            item={pe}
            inputs={session[pe.exerciseId] ?? []}
            dayId={day.id}
            last={lastMap.get(pe.exerciseId)?.log}
            lastDate={lastMap.get(pe.exerciseId)?.date}
            onToggle={toggle(pe.exerciseId, pe.restSec)}
            onChange={change(pe.exerciseId)}
            onAddSet={addSet(pe.exerciseId)}
          />
        ))}
        <p className="text-center text-xs text-muted-foreground">Отмечайте подходы — таймер отдыха запустится автоматически</p>
      </main>

      <footer className="sticky bottom-0 z-20 space-y-3 border-t border-border bg-background/95 px-4 pb-safe pt-3 backdrop-blur">
        <RestTimer rest={rest} soundEnabled={settings.soundEnabled !== false} onAdjust={adjustRest} onSkip={() => setRest(null)} />
        <Button size="lg" fullWidth onClick={() => void finish()} disabled={saving}>
          {saving ? 'Сохраняем…' : 'Завершить тренировку'}
        </Button>
      </footer>
    </div>
  )
}
