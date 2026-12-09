import { useEffect, useRef, useState } from 'react'
import { beep, vibrate } from '@/lib/sound'
import { formatDuration } from '@/lib/format'
import { TimerIcon, XIcon } from './Icons'

export interface RestState {
  endsAt: number
  totalSec: number
}

/** Тикающее «сейчас», пока идёт отсчёт */
function useNow(active: boolean): number {
  const [now, setNow] = useState(() => Date.now())
  useEffect(() => {
    if (!active) return
    setNow(Date.now())
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [active])
  return now
}

/** Таймер отдыха: отсчёт до endsAt, сигнал и вибрация при завершении */
export function RestTimer({
  rest,
  soundEnabled,
  onAdjust,
  onSkip,
}: {
  rest: RestState | null
  soundEnabled: boolean
  onAdjust: (deltaSec: number) => void
  onSkip: () => void
}) {
  const now = useNow(rest !== null)
  const finishedRef = useRef(false)

  const remaining = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0
  const isDone = rest !== null && remaining === 0

  useEffect(() => {
    if (rest === null) {
      finishedRef.current = false
      return
    }
    if (remaining === 0 && !finishedRef.current) {
      finishedRef.current = true
      if (soundEnabled) beep(2)
      vibrate([120, 80, 120])
    }
  }, [remaining, rest, soundEnabled])

  if (!rest) {
    return (
      <div className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        <TimerIcon width={20} height={20} />
        Отметьте подход — таймер отдыха запустится сам
      </div>
    )
  }

  const total = Math.max(1, rest.totalSec)
  const progress = isDone ? 1 : Math.min(1, Math.max(0, 1 - remaining / total))

  return (
    <div className={`rounded-2xl border p-4 ${isDone ? 'border-primary bg-primary-soft' : 'border-border bg-card'}`} role="timer" aria-live="polite">
      <div className="flex items-center gap-4">
        <div className={`text-4xl font-bold tabular leading-none ${isDone ? 'text-primary' : ''}`}>{formatDuration(remaining)}</div>
        <div className="min-w-0 flex-1">
          <div className="text-sm font-semibold">{isDone ? 'Отдых закончен — следующий подход' : 'Отдых'}</div>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div className="h-full rounded-full bg-primary transition-[width] duration-300" style={{ width: `${progress * 100}%` }} />
          </div>
        </div>
        <button type="button" onClick={onSkip} aria-label="Пропустить отдых" className="rounded-full p-2 text-muted-foreground hover:bg-muted hover:text-foreground">
          <XIcon width={18} height={18} />
        </button>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => onAdjust(-15)}
          className="h-9 rounded-lg bg-muted text-sm font-semibold hover:opacity-80"
        >
          −15 с
        </button>
        <button
          type="button"
          onClick={() => onAdjust(15)}
          className="h-9 rounded-lg bg-muted text-sm font-semibold hover:opacity-80"
        >
          +15 с
        </button>
      </div>
    </div>
  )
}
