import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { CheckIcon, ChevronRightIcon, DumbbellIcon, RefreshIcon, SettingsIcon } from '@/components/Icons'
import { useConfirm } from '@/hooks/useConfirm'
import { Badge, EmptyState, Splash } from '@/components/indicators'
import { Button, Card, IconButton, ScreenHeader, SectionTitle } from '@/components/ui'
import { GOAL_INFO } from '@/data/info'
import { getProgressionText } from '@/data/rules'
import { useActivePlan, useCompletedDayIds, useLogs, useProfile } from '@/hooks/useAppData'
import { equipmentModeLabel, levelLabel } from '@/lib/labels'
import { setActivePlan } from '@/lib/db'
import { pluralize } from '@/lib/format'
import { generatePlan } from '@/lib/generator'
import { getDaysOfWeek, getNextDay } from '@/lib/plan'
import type { Plan } from '@/types'

export function Plan() {
  const { profile } = useProfile()
  const { plan, loading } = useActivePlan()
  const { logs } = useLogs()
  const completed = useCompletedDayIds(logs)
  const navigate = useNavigate()
  const nextDay = plan ? getNextDay(plan, completed) : undefined
  const [week, setWeek] = useState<number | null>(null)
  const [busy, setBusy] = useState(false)
  const confirm = useConfirm()

  if (!profile) return null
  if (loading) return <Splash />

  const selectedWeek = week ?? nextDay?.week ?? plan?.weeks ?? 1

  const regenerate = async () => {
    const ok = await confirm({
      title: 'Составить план заново?',
      message: 'Текущий план будет заменён, история тренировок сохранится.',
      confirmLabel: 'Составить',
    })
    if (!ok) return
    setBusy(true)
    try {
      await setActivePlan(generatePlan(profile, { seed: Date.now() }))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="animate-in">
      <ScreenHeader
        title="План"
        subtitle={plan ? plan.splitName : 'Программа на 8 недель'}
        back
        right={
          plan ? (
            <IconButton label="Составить заново" onClick={() => void regenerate()}>
              <RefreshIcon width={20} height={20} />
            </IconButton>
          ) : undefined
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <Badge tone="outline">{levelLabel(profile.experience)}</Badge>
        <Badge tone="outline">{GOAL_INFO[profile.goal].label}</Badge>
        <Badge tone="outline">{equipmentModeLabel(profile.equipmentMode)}</Badge>
        <Badge tone="outline">
          {profile.daysPerWeek} {pluralize(profile.daysPerWeek, 'день', 'дня', 'дней')} · {profile.sessionLength} мин
        </Badge>
        <button
          type="button"
          onClick={() => void navigate('/settings')}
          className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold text-primary hover:underline"
        >
          <SettingsIcon width={12} height={12} /> Изменить
        </button>
      </div>

      {!plan ? (
        <EmptyState
          icon={<DumbbellIcon width={26} height={26} />}
          title="План ещё не составлен"
          description="Настройте профиль, и FitPlan подберёт программу."
          action={
            <Button to="/settings" fullWidth>
              Открыть настройки
            </Button>
          }
        />
      ) : (
        <PlanWeeks plan={plan} selectedWeek={selectedWeek} onSelectWeek={setWeek} nextDayId={nextDay?.id} completed={completed} />
      )}

      {plan && (
        <section className="mt-7">
          <SectionTitle>Как прогрессировать</SectionTitle>
          <Card className="px-4 py-3 text-sm leading-relaxed text-muted-foreground">{getProgressionText(profile.experience, profile.goal)}</Card>
          <button
            type="button"
            onClick={() => void regenerate()}
            disabled={busy}
            className="mt-4 w-full rounded-xl border border-border bg-card px-4 py-3 text-sm font-medium text-muted-foreground hover:bg-muted/60"
          >
            Не подходит план? Составить другой вариант
          </button>
        </section>
      )}
    </div>
  )
}

function PlanWeeks({
  plan,
  selectedWeek,
  onSelectWeek,
  nextDayId,
  completed,
}: {
  plan: Plan
  selectedWeek: number
  onSelectWeek: (w: number) => void
  nextDayId?: string
  completed: Set<string>
}) {
  const navigate = useNavigate()
  return (
    <>
      <div className="no-scrollbar mb-4 flex gap-2 overflow-x-auto">
        {Array.from({ length: plan.weeks }, (_, i) => i + 1).map((w) => (
          <button
            key={w}
            type="button"
            onClick={() => onSelectWeek(w)}
            className={`flex h-10 shrink-0 items-center gap-1.5 rounded-full border px-4 text-sm font-semibold transition-colors ${
              w === selectedWeek ? 'border-primary bg-primary text-primary-foreground' : 'border-border bg-card text-muted-foreground hover:bg-muted/60'
            }`}
          >
            Нед {w}
            {w === plan.deloadWeek && <span className={w === selectedWeek ? 'opacity-90' : 'text-warning'}>⚡</span>}
          </button>
        ))}
      </div>

      {selectedWeek === plan.deloadWeek && (
        <Card className="mb-4 px-4 py-3 text-sm leading-relaxed text-muted-foreground">
          <span className="font-semibold text-warning">Разгрузочная неделя.</span> Вес и объём снижены, чтобы тело восстановилось перед
          следующим циклом.
        </Card>
      )}

      <div className="space-y-3">
        {getDaysOfWeek(plan, selectedWeek).map((d) => {
          const done = completed.has(d.id)
          const isNext = d.id === nextDayId
          return (
            <Card key={d.id} className={`overflow-hidden ${isNext ? 'border-primary' : ''}`}>
              <button
                type="button"
                onClick={() => void navigate(`/plan/${d.id}`)}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left hover:bg-muted/60"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[17px] font-bold">{d.title}</span>
                    {isNext && <Badge tone="primary">Далее</Badge>}
                    {d.isDeload && <Badge tone="warning">Разгрузка</Badge>}
                  </div>
                  <div className="mt-1 text-sm text-muted-foreground">
                    {d.focus} · {d.exercises.length} {pluralize(d.exercises.length, 'упражнение', 'упражнения', 'упражнений')} ·~
                    {d.estimatedMinutes} мин
                  </div>
                </div>
                {done ? (
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <CheckIcon width={14} height={14} />
                  </span>
                ) : (
                  <ChevronRightIcon width={18} height={18} className="shrink-0 text-muted-foreground" />
                )}
              </button>
            </Card>
          )
        })}
      </div>
    </>
  )
}
