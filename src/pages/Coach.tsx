import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import type { CoachMessage } from '../../supabase/functions/_shared/coach'
import { SparkleIcon, XIcon } from '@/components/Icons'
import { inputClass } from '@/components/forms'
import { Badge, Splash } from '@/components/indicators'
import { Button, Card, IconButton, ScreenHeader } from '@/components/ui'
import { useActivePlan, useCompletedDayIds, useLogs, useProfile } from '@/hooks/useAppData'
import { useAuth } from '@/hooks/useAuth'
import { buildCoachContext } from '@/lib/coachContext'
import { askCoach, isCoachAvailable } from '@/lib/coach'
import { getNextDay } from '@/lib/plan'

const STORAGE_KEY = 'fitplan-coach-history'
const SUGGESTIONS = [
  'Как правильно делать первое упражнение завтрашней тренировки?',
  'Объясни, что такое RPE 8 простыми словами',
  'Не успеваю на полную тренировку — что сократить?',
  'Болит колено после приседаний, что делать?',
]

function loadHistory(): CoachMessage[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const parsed = raw ? (JSON.parse(raw) as unknown) : null
    return Array.isArray(parsed) ? (parsed as CoachMessage[]).slice(-20) : []
  } catch {
    return []
  }
}

export function Coach() {
  const { profile, loading: profileLoading } = useProfile()
  const { plan, loading: planLoading } = useActivePlan()
  const { logs } = useLogs()
  const completed = useCompletedDayIds(logs)
  const auth = useAuth()
  const [history, setHistory] = useState<CoachMessage[]>(loadHistory)
  const [input, setInput] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const listRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history.slice(-20)))
  }, [history])

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' })
  }, [history, busy])

  if (profileLoading || planLoading || auth.loading) return <Splash />

  const send = async (text: string) => {
    const content = text.trim()
    if (!content || busy || !profile) return
    setError('')
    const next: CoachMessage[] = [...history, { role: 'user', content }]
    setHistory(next)
    setInput('')
    setBusy(true)
    try {
      const answer = await askCoach(next, buildCoachContext(profile, plan, logs, completed))
      setHistory([...next, { role: 'assistant', content: answer }])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось отправить вопрос')
    } finally {
      setBusy(false)
    }
  }

  const clearChat = () => {
    setHistory([])
    localStorage.removeItem(STORAGE_KEY)
  }
  const week = plan ? (getNextDay(plan, completed)?.week ?? plan.weeks) : null

  return (
    <div className="flex min-h-[calc(100dvh-9rem)] flex-col md:min-h-[calc(100dvh-7rem)]">
      <ScreenHeader
        title="ИИ-тренер"
        subtitle="Знает ваш профиль, план и последние тренировки"
        back
        right={
          history.length > 0 ? (
            <IconButton label="Очистить диалог" onClick={clearChat}>
              <XIcon width={20} height={20} />
            </IconButton>
          ) : undefined
        }
      />

      <div className="mb-3 flex flex-wrap gap-2">
        <Badge tone="outline">Не медицинская рекомендация</Badge>
        {plan && week && <Badge tone="outline">Неделя {week}</Badge>}
      </div>

      {!isCoachAvailable ? (
        <Card className="p-5 text-sm leading-relaxed text-muted-foreground">
          <div className="mb-2 text-[15px] font-semibold text-foreground">ИИ-тренер не подключён в этой сборке</div>
          Чтобы включить, задайте VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY и разверните Edge Function ai-coach — инструкция в README.
        </Card>
      ) : !auth.session ? (
        <Card className="p-5 text-sm leading-relaxed text-muted-foreground">
          <div className="mb-2 text-[15px] font-semibold text-foreground">Нужен аккаунт</div>
          Тренер работает через ваш аккаунт Supabase — так запросы защищены и ключ API не попадает в приложение.
          <div className="mt-4">
            <Button to="/settings#sync" variant="outline">
              Войти в настройках
            </Button>
          </div>
        </Card>
      ) : (
        <>
          <div ref={listRef} className="no-scrollbar flex-1 space-y-3 overflow-y-auto pb-3">
            {history.length === 0 && (
              <div className="space-y-3">
                <Card className="p-4 text-sm leading-relaxed text-muted-foreground">
                  <span className="mb-1 flex items-center gap-2 text-[15px] font-semibold text-foreground">
                    <SparkleIcon width={18} height={18} className="text-primary" /> Привет! Я ваш тренер.
                  </span>
                  Спросите про технику упражнений из плана, нагрузку, восстановление — или выберите подсказку ниже.
                </Card>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      disabled={busy}
                      className="inline-flex h-10 items-center rounded-full border border-border bg-card px-4 text-left text-sm font-medium text-muted-foreground hover:bg-muted/60 disabled:opacity-50"
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}
            {history.map((m, i) => (
              <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${
                    m.role === 'user' ? 'bg-primary text-primary-foreground' : 'border border-border bg-card'
                  }`}
                >
                  {m.content}
                </div>
              </div>
            ))}
            {busy && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
                  <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
                  Тренер думает…
                </div>
              </div>
            )}
          </div>

          {error && <p className="mb-2 text-sm text-danger">{error}</p>}
          {logs.length === 0 && history.length === 0 && (
            <p className="mb-2 text-xs text-muted-foreground">Пока нет тренировок в дневнике — тренер видит только профиль и план.</p>
          )}

          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              void send(input)
            }}
          >
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Спросите про технику, нагрузку, восстановление…"
              className={inputClass}
              aria-label="Вопрос тренеру"
              maxLength={1500}
              disabled={busy}
            />
            <Button type="submit" size="lg" disabled={busy || !input.trim()} className="px-5">
              Отправить
            </Button>
          </form>
        </>
      )}
      <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
        <Link to="/settings" className="underline hover:text-foreground">
          Настройки
        </Link>{' '}
        · ответы ИИ могут быть неточными: при боли и травмах обращайтесь к врачу.
      </p>
    </div>
  )
}
