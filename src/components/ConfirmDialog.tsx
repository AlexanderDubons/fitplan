import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { Button } from './ui'
import { ConfirmContext, type ConfirmFn, type ConfirmOptions } from '@/hooks/useConfirm'

export type { ConfirmOptions }

/** Глобальные модальные подтверждения (заменяют window.confirm) */
export function ConfirmProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<{ options: ConfirmOptions; resolve: (v: boolean) => void } | null>(null)

  const confirm = useCallback<ConfirmFn>(
    (options) => new Promise<boolean>((resolve) => setState({ options, resolve })),
    [],
  )

  useEffect(() => {
    if (!state) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        state.resolve(false)
        setState(null)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [state])

  const close = (value: boolean) => {
    state?.resolve(value)
    setState(null)
  }

  return (
    <ConfirmContext.Provider value={confirm}>
      {children}
      {state && (
        <div
          className="fixed inset-0 z-[60] flex items-end justify-center bg-black/50 p-4 sm:items-center"
          onClick={() => close(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="confirm-title"
            className="w-full max-w-sm rounded-2xl bg-card p-5 shadow-2xl animate-in"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="confirm-title" className="text-lg font-bold leading-snug">
              {state.options.title}
            </h2>
            {state.options.message && <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{state.options.message}</p>}
            <div className="mt-5 flex gap-3">
              <Button variant="outline" fullWidth onClick={() => close(false)}>
                {state.options.cancelLabel ?? 'Отмена'}
              </Button>
              <Button variant={state.options.danger ? 'danger' : 'primary'} fullWidth onClick={() => close(true)} autoFocus>
                {state.options.confirmLabel ?? 'ОК'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </ConfirmContext.Provider>
  )
}
