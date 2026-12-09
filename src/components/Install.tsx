import { useInstallState } from '@/hooks/useInstallState'
import { useSettings } from '@/hooks/useAppData'
import { updateSettings } from '@/lib/db'
import { ShareIcon, XIcon } from './Icons'
import { Button } from './ui'

/** Пошаговая инструкция установки на iPhone / iPad */
export function InstallInstructions({ compact = false }: { compact?: boolean }) {
  const { standalone } = useInstallState()
  if (standalone) {
    return (
      <div className="rounded-2xl border border-border bg-card p-4 text-sm">
        <span className="font-semibold text-primary">Приложение установлено</span> — вы уже запускаете FitPlan с экрана «Домой».
      </div>
    )
  }
  const steps = [
    'Откройте сайт в Safari на iPhone или iPad.',
    'Нажмите кнопку «Поделиться»',
    'Выберите «На экран Домой» и подтвердите «Добавить».',
  ]
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      {!compact && <div className="mb-3 text-[15px] font-semibold">Установить FitPlan</div>}
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={s} className="flex items-start gap-3 text-sm">
            <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-xs font-bold text-primary">
              {i + 1}
            </span>
            <span className="flex-1 leading-snug">
              {s}
              {i === 1 && (
                <span className="ml-1 inline-flex h-6 w-6 -translate-y-0.5 items-center justify-center rounded-md border border-border bg-background align-middle text-foreground">
                  <ShareIcon width={14} height={14} />
                </span>
              )}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs leading-relaxed text-muted-foreground">
        После установки приложение работает как обычное: полноэкранный режим, иконка на экране «Домой», офлайн-доступ к плану и технике.
      </p>
    </div>
  )
}

/** Баннер на главной с предложением установить приложение */
export function InstallBanner() {
  const { standalone } = useInstallState()
  const { settings } = useSettings()
  if (standalone || settings.installBannerDismissed) return null
  return (
    <div className="mb-5 flex items-start gap-3 rounded-2xl border border-primary/30 bg-primary-soft p-4 animate-in">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-card text-primary">
        <ShareIcon width={20} height={20} />
      </div>
      <div className="min-w-0 flex-1">
        <div className="text-[15px] font-semibold">Установите FitPlan на экран «Домой»</div>
        <div className="mt-0.5 text-sm text-muted-foreground">Safari → «Поделиться» → «На экран Домой». Работает офлайн.</div>
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" variant="outline" to="/settings#install">
            Как установить
          </Button>
          <Button size="sm" variant="ghost" onClick={() => void updateSettings({ installBannerDismissed: true })}>
            Позже
          </Button>
        </div>
      </div>
      <button
        type="button"
        aria-label="Скрыть"
        onClick={() => void updateSettings({ installBannerDismissed: true })}
        className="-mr-1 -mt-1 rounded-full p-1 text-muted-foreground hover:text-foreground"
      >
        <XIcon width={18} height={18} />
      </button>
    </div>
  )
}
