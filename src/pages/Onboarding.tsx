import { useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { ChevronRightIcon } from '@/components/Icons'
import { ProgressBar } from '@/components/indicators'
import { Chip, SegmentedControl, Stepper } from '@/components/forms'
import { Button } from '@/components/ui'
import { EQUIPMENT_MODE_INFO, GOAL_INFO, LEVEL_INFO, LIMITATION_INFO, SESSION_LENGTHS } from '@/data/info'
import { useProfile } from '@/hooks/useAppData'
import { setActivePlan, saveProfile } from '@/lib/db'
import { generatePlan } from '@/lib/generator'
import { DEFAULT_PROFILE } from '@/types'
import type { DaysPerWeek, ExperienceLevel, Goal, Limitation, SessionLength, UserProfile } from '@/types'
import { Step, Summary, Welcome } from './OnboardingParts'

const TOTAL_STEPS = 8
const DAYS_OPTIONS: DaysPerWeek[] = [2, 3, 4, 5, 6]
const LIMITATIONS = Object.keys(LIMITATION_INFO) as Limitation[]

export function Onboarding() {
  const { profile, loading } = useProfile()
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [draft, setDraft] = useState<UserProfile>(DEFAULT_PROFILE)
  const [busy, setBusy] = useState(false)

  if (loading) return null
  if (profile) return <Navigate to="/" replace />

  const update = (patch: Partial<UserProfile>) => setDraft((d) => ({ ...d, ...patch }))
  const toggleLimitation = (l: Limitation) =>
    update({ limitations: draft.limitations.includes(l) ? draft.limitations.filter((x) => x !== l) : [...draft.limitations, l] })

  const finish = async () => {
    setBusy(true)
    try {
      const plan = generatePlan(draft)
      await saveProfile(draft)
      await setActivePlan(plan)
      navigate('/', { replace: true })
    } finally {
      setBusy(false)
    }
  }

  const isLast = step === TOTAL_STEPS
  const next = async () => {
    if (isLast) await finish()
    else setStep((s) => Math.min(TOTAL_STEPS, s + 1))
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <div className="px-5 pt-safe">
        <div className="flex items-center gap-3 pb-4 pt-4">
          <span className="text-sm font-semibold text-muted-foreground tabular">
            {step + 1} / {TOTAL_STEPS + 1}
          </span>
          <ProgressBar value={step / TOTAL_STEPS} className="flex-1" />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 pb-6">
        <div key={step} className="animate-in">
          {step === 0 && <Welcome />}
          {step === 1 && (
            <Step title="Ваш пол" hint="Влияет на рекомендации по объёму и восстановлению">
              <SegmentedControl
                columns={2}
                value={draft.sex}
                onChange={(sex) => update({ sex })}
                options={[
                  { value: 'male', label: 'Мужской' },
                  { value: 'female', label: 'Женский' },
                ]}
              />
            </Step>
          )}
          {step === 2 && (
            <Step title="Сколько вам лет?">
              <Stepper value={draft.age} onChange={(age) => update({ age })} min={14} max={90} suffix="лет" />
            </Step>
          )}
          {step === 3 && (
            <Step title="Ваш опыт тренировок" hint="От этого зависит сложность упражнений и темп прогрессии">
              <SegmentedControl<ExperienceLevel>
                columns={1}
                value={draft.experience}
                onChange={(experience) => update({ experience })}
                options={(Object.keys(LEVEL_INFO) as ExperienceLevel[]).map((k) => ({
                  value: k,
                  label: LEVEL_INFO[k].label,
                  description: LEVEL_INFO[k].description,
                }))}
              />
            </Step>
          )}
          {step === 4 && (
            <Step title="Главная цель" hint="Определяет повторения, отдых и прогрессию">
              <SegmentedControl<Goal>
                columns={1}
                value={draft.goal}
                onChange={(goal) => update({ goal })}
                options={(Object.keys(GOAL_INFO) as Goal[]).map((k) => ({
                  value: k,
                  label: GOAL_INFO[k].label,
                  description: GOAL_INFO[k].description,
                }))}
              />
            </Step>
          )}
          {step === 5 && (
            <Step title="Где вы тренируетесь?" hint="Программа будет состоять только из доступного инвентаря">
              <SegmentedControl<UserProfile['equipmentMode']>
                columns={1}
                value={draft.equipmentMode}
                onChange={(equipmentMode) => update({ equipmentMode })}
                options={(Object.keys(EQUIPMENT_MODE_INFO) as UserProfile['equipmentMode'][]).map((k) => ({
                  value: k,
                  label: EQUIPMENT_MODE_INFO[k].label,
                  description: EQUIPMENT_MODE_INFO[k].description,
                }))}
              />
            </Step>
          )}
          {step === 6 && (
            <Step title="Расписание" hint="Реалистичный график важнее амбициозного">
              <div className="space-y-5">
                <div>
                  <div className="mb-2 text-[15px] font-semibold">Дней в неделю</div>
                  <SegmentedControl<DaysPerWeek>
                    columns={5}
                    value={draft.daysPerWeek}
                    onChange={(daysPerWeek) => update({ daysPerWeek })}
                    options={DAYS_OPTIONS.map((d) => ({ value: d, label: String(d) }))}
                  />
                </div>
                <div>
                  <div className="mb-2 text-[15px] font-semibold">Длительность тренировки</div>
                  <SegmentedControl<SessionLength>
                    columns={5}
                    value={draft.sessionLength}
                    onChange={(sessionLength) => update({ sessionLength })}
                    options={SESSION_LENGTHS.map((s) => ({ value: s, label: `${s}` }))}
                  />
                  <p className="mt-2 text-xs text-muted-foreground">минут, включая разминку</p>
                </div>
              </div>
            </Step>
          )}
          {step === 7 && (
            <Step title="Есть ли ограничения?" hint="Такие упражнения будут исключены и заменены безопасными аналогами">
              <div className="flex flex-wrap gap-2">
                {LIMITATIONS.map((l) => (
                  <Chip key={l} selected={draft.limitations.includes(l)} onClick={() => toggleLimitation(l)}>
                    {LIMITATION_INFO[l].label}
                  </Chip>
                ))}
              </div>
              {draft.limitations.length > 0 && (
                <div className="mt-4 space-y-2">
                  {draft.limitations.map((l) => (
                    <p key={l} className="text-sm text-muted-foreground">
                      <span className="font-medium text-foreground">{LIMITATION_INFO[l].label}:</span> {LIMITATION_INFO[l].description}
                    </p>
                  ))}
                </div>
              )}
            </Step>
          )}
          {step === 8 && (
            <div>
              <h1 className="text-[28px] font-bold leading-tight tracking-tight">Проверьте данные</h1>
              <p className="mb-5 mt-1.5 text-sm text-muted-foreground">План на 8 недель с разгрузочной неделей. Любой параметр можно изменить позже.</p>
              <Summary draft={draft} onEdit={setStep} />
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-border bg-card px-5 pb-safe pt-4">
        <div className="mx-auto flex max-w-2xl gap-3">
          {step > 0 && (
            <Button variant="outline" size="lg" onClick={() => setStep((s) => s - 1)} disabled={busy}>
              Назад
            </Button>
          )}
          <Button size="lg" fullWidth onClick={() => void next()} disabled={busy}>
            {busy ? 'Составляем план…' : isLast ? 'Составить план' : step === 0 ? 'Начать' : 'Далее'}
            {!isLast && <ChevronRightIcon width={18} height={18} />}
          </Button>
        </div>
      </div>
    </div>
  )
}
