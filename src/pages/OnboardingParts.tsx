import type { ReactNode } from 'react'
import { LIMITATION_INFO } from '@/data/info'
import { equipmentModeLabel, goalLabel, levelLabel } from '@/lib/labels'
import type { UserProfile } from '@/types'
import { DumbbellIcon, SparkleIcon } from '@/components/Icons'
import { Card } from '@/components/ui'

export function Step({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) {
  return (
    <div>
      <h1 className="text-[28px] font-bold leading-tight tracking-tight">{title}</h1>
      {hint && <p className="mb-5 mt-1.5 text-sm text-muted-foreground">{hint}</p>}
      <div className={hint ? '' : 'mt-5'}>{children}</div>
    </div>
  )
}

export function Welcome() {
  const items: [string, string][] = [
    ['Персональная программа', 'Под уровень, количество дней и длительность'],
    ['Техника и видео', 'Пошаговые инструкции и частые ошибки'],
    ['Дневник и прогресс', 'Логирование подходов, таймер отдыха, графики'],
  ]
  return (
    <div className="flex min-h-[60vh] flex-col justify-center py-6">
      <div className="mb-6 flex h-20 w-20 items-center justify-center rounded-3xl bg-primary-soft text-primary">
        <DumbbellIcon width={40} height={40} />
      </div>
      <h1 className="text-[32px] font-bold leading-tight tracking-tight">План тренировок под вас</h1>
      <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
        Ответьте на несколько вопросов — FitPlan составит программу на 8 недель с учётом вашего опыта, цели и инвентаря:
        тренажёры, свободные веса или смешанная тренировка. К каждому упражнению — техника и видео.
      </p>
      <ul className="mt-6 space-y-3">
        {items.map(([t, d]) => (
          <li key={t} className="flex gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-primary">
              <SparkleIcon width={16} height={16} />
            </span>
            <span>
              <span className="block text-[15px] font-semibold">{t}</span>
              <span className="block text-sm text-muted-foreground">{d}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  )
}

const EDIT_STEPS = { sex: 1, age: 2, experience: 3, goal: 4, equipment: 5, schedule: 6, limitations: 7 } as const

/** Итоговая сводка с переходами к редактированию шагов */
export function Summary({ draft, onEdit }: { draft: UserProfile; onEdit: (step: number) => void }) {
  const rows: { label: string; value: string; step: number }[] = [
    { label: 'Пол', value: draft.sex === 'male' ? 'Мужской' : 'Женский', step: EDIT_STEPS.sex },
    { label: 'Возраст', value: `${draft.age} ${draft.age >= 20 && draft.age % 10 >= 2 && draft.age % 10 <= 4 && (draft.age % 100 < 12 || draft.age % 100 > 14) ? 'года' : 'лет'}`, step: EDIT_STEPS.age },
    { label: 'Опыт', value: levelLabel(draft.experience), step: EDIT_STEPS.experience },
    { label: 'Цель', value: goalLabel(draft.goal), step: EDIT_STEPS.goal },
    { label: 'Инвентарь', value: equipmentModeLabel(draft.equipmentMode), step: EDIT_STEPS.equipment },
    {
      label: 'График',
      value: `${draft.daysPerWeek} ${draft.daysPerWeek === 2 || draft.daysPerWeek === 3 || draft.daysPerWeek === 4 ? 'дня' : 'дней'} в неделю · ${draft.sessionLength} мин`,
      step: EDIT_STEPS.schedule,
    },
    {
      label: 'Ограничения',
      value: draft.limitations.length ? draft.limitations.map((l) => LIMITATION_INFO[l].label).join(', ') : 'Нет',
      step: EDIT_STEPS.limitations,
    },
  ]
  return (
    <Card className="divide-y divide-border">
      {rows.map((r) => (
        <button
          key={r.label}
          type="button"
          onClick={() => onEdit(r.step)}
          className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/60"
        >
          <span className="text-sm text-muted-foreground">{r.label}</span>
          <span className="text-right text-[15px] font-semibold">{r.value}</span>
        </button>
      ))}
    </Card>
  )
}
