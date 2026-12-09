import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { TrashIcon } from '@/components/Icons'
import { useConfirm } from '@/hooks/useConfirm'
import { InstallInstructions } from '@/components/Install'
import { Chip, SegmentedControl, Stepper, Toggle } from '@/components/forms'
import { Card, ScreenHeader, SectionTitle, Button } from '@/components/ui'
import { DISCLAIMER, EQUIPMENT_MODE_INFO, GOAL_INFO, LEVEL_INFO, LIMITATION_INFO, SESSION_LENGTHS } from '@/data/info'
import { useProfile, useSettings } from '@/hooks/useAppData'
import { resetAllData, saveProfile, setActivePlan, updateSettings } from '@/lib/db'
import { generatePlan } from '@/lib/generator'
import type { DaysPerWeek, ExperienceLevel, Goal, Limitation, SessionLength, UserProfile } from '@/types'
import { DislikesPicker } from './DislikesPicker'
import { SyncSection } from './SyncSection'

const DAYS_OPTIONS: DaysPerWeek[] = [2, 3, 4, 5, 6]
const LIMITATIONS = Object.keys(LIMITATION_INFO) as Limitation[]

export function Settings() {
  const { profile } = useProfile()
  const { settings } = useSettings()
  const navigate = useNavigate()
  const location = useLocation()
  const [draft, setDraft] = useState<UserProfile | null>(null)
  const [busy, setBusy] = useState(false)
  const confirm = useConfirm()

  useEffect(() => {
    const id = location.hash.replace('#', '')
    if (id) {
      // ждём монтирования лениво загруженной страницы
      window.setTimeout(() => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
    }
  }, [location.hash])

  const d = draft ?? profile
  const dirty = draft !== null && profile !== null && JSON.stringify(draft) !== JSON.stringify(profile)

  if (!d) return null
  const update = (patch: Partial<UserProfile>) => setDraft({ ...d, ...patch })
  const toggleLimitation = (l: Limitation) =>
    update({ limitations: d.limitations.includes(l) ? d.limitations.filter((x) => x !== l) : [...d.limitations, l] })
  const toggleDislike = (id: string) =>
    update({ dislikes: d.dislikes.includes(id) ? d.dislikes.filter((x) => x !== id) : [...d.dislikes, id] })

  const save = async () => {
    const ok = await confirm({
      title: 'Сохранить и обновить план?',
      message: 'План будет составлен заново под новые параметры. История тренировок сохранится.',
      confirmLabel: 'Сохранить',
    })
    if (!ok) return
    setBusy(true)
    try {
      await saveProfile(d)
      await setActivePlan(generatePlan(d))
      setDraft(null)
    } finally {
      setBusy(false)
    }
  }

  const reset = async () => {
    const ok = await confirm({
      title: 'Удалить все данные?',
      message: 'Профиль, план и вся история тренировок будут удалены с этого устройства. Действие необратимо.',
      confirmLabel: 'Удалить всё',
      danger: true,
    })
    if (!ok) return
    await resetAllData()
    navigate('/onboarding', { replace: true })
  }

  return (
    <div className="animate-in">
      <ScreenHeader title="Профиль" subtitle="Изменения пересобирают план под новые параметры" back />

      {dirty && (
        <Card className="mb-5 flex items-center gap-3 border-primary bg-primary-soft px-4 py-3">
          <div className="min-w-0 flex-1 text-sm font-medium">Есть несохранённые изменения</div>
          <Button size="sm" onClick={() => void save()} disabled={busy}>
            {busy ? '…' : 'Сохранить'}
          </Button>
          <Button size="sm" variant="ghost" onClick={() => setDraft(null)}>
            Отмена
          </Button>
        </Card>
      )}

      <section>
        <SectionTitle>Параметры программы</SectionTitle>
        <Card className="space-y-5 divide-y divide-border px-4 py-4">
          <Field label="Опыт">
            <SegmentedControl<ExperienceLevel>
              columns={2}
              value={d.experience}
              onChange={(experience) => update({ experience })}
              options={(Object.keys(LEVEL_INFO) as ExperienceLevel[]).map((k) => ({ value: k, label: LEVEL_INFO[k].label }))}
            />
          </Field>
          <Field label="Цель">
            <SegmentedControl<Goal>
              columns={3}
              value={d.goal}
              onChange={(goal) => update({ goal })}
              options={(Object.keys(GOAL_INFO) as Goal[]).map((k) => ({ value: k, label: GOAL_INFO[k].label }))}
            />
          </Field>
          <Field label="Инвентарь">
            <SegmentedControl<UserProfile['equipmentMode']>
              columns={1}
              value={d.equipmentMode}
              onChange={(equipmentMode) => update({ equipmentMode })}
              options={(Object.keys(EQUIPMENT_MODE_INFO) as UserProfile['equipmentMode'][]).map((k) => ({
                value: k,
                label: EQUIPMENT_MODE_INFO[k].label,
                description: EQUIPMENT_MODE_INFO[k].description,
              }))}
            />
          </Field>
          <Field label="Дней в неделю">
            <SegmentedControl<DaysPerWeek>
              columns={5}
              value={d.daysPerWeek}
              onChange={(daysPerWeek) => update({ daysPerWeek })}
              options={DAYS_OPTIONS.map((n) => ({ value: n, label: String(n) }))}
            />
          </Field>
          <Field label="Длительность тренировки, мин">
            <SegmentedControl<SessionLength>
              columns={5}
              value={d.sessionLength}
              onChange={(sessionLength) => update({ sessionLength })}
              options={SESSION_LENGTHS.map((n) => ({ value: n, label: String(n) }))}
            />
          </Field>
          <Field label="Возраст">
            <Stepper value={d.age} onChange={(age) => update({ age })} min={14} max={90} suffix="лет" />
          </Field>
          <Field label="Ограничения по здоровью">
            <div className="flex flex-wrap gap-2">
              {LIMITATIONS.map((l) => (
                <Chip key={l} selected={d.limitations.includes(l)} onClick={() => toggleLimitation(l)}>
                  {LIMITATION_INFO[l].label}
                </Chip>
              ))}
            </div>
          </Field>
        </Card>
      </section>

      <section className="mt-6">
        <SectionTitle>Исключить упражнения</SectionTitle>
        <DislikesPicker dislikes={d.dislikes} onToggle={toggleDislike} />
      </section>

      <section className="mt-6" id="sync">
        <SectionTitle>Аккаунт и синхронизация</SectionTitle>
        <SyncSection />
      </section>

      <section className="mt-6">
        <SectionTitle>Приложение</SectionTitle>
        <div className="space-y-3">
          <Toggle
            checked={settings.soundEnabled !== false}
            onChange={(v) => void updateSettings({ soundEnabled: v })}
            label="Звук таймера"
            description="Сигнал и вибрация, когда отдых закончился"
          />
          <div id="install">
            <InstallInstructions />
          </div>
        </div>
      </section>

      <section className="mt-6">
        <SectionTitle>Данные</SectionTitle>
        <Card className="p-4">
          <p className="text-sm leading-relaxed text-muted-foreground">
            Профиль, план и история хранятся только на этом устройстве (в браузере). Очистка данных Safari удалит их безвозвратно.
          </p>
          <Button variant="danger" size="sm" className="mt-3" onClick={() => void reset()}>
            <TrashIcon width={14} height={14} /> Сбросить все данные
          </Button>
        </Card>
        <p className="mt-4 text-[11px] leading-relaxed text-muted-foreground">{DISCLAIMER}</p>
        <p className="mt-2 text-[11px] text-muted-foreground">FitPlan · версия 0.1 · PWA для iPhone и iPad</p>
      </section>

      {dirty && (
        <div className="sticky bottom-16 z-30 mt-6 rounded-2xl border border-border bg-card/95 p-3 shadow-lg backdrop-blur md:static md:shadow-none">
          <Button fullWidth size="lg" onClick={() => void save()} disabled={busy}>
            {busy ? 'Сохраняем…' : 'Сохранить и обновить план'}
          </Button>
        </div>
      )}
    </div>
  )
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="mb-2 text-[13px] font-semibold text-muted-foreground">{label}</div>
      {children}
    </div>
  )
}
