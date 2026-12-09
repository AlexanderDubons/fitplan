import type { ReactNode } from 'react'
import { Card } from './ui'

type BadgeTone = 'muted' | 'primary' | 'warning' | 'danger' | 'outline'

const badgeTone: Record<BadgeTone, string> = {
  muted: 'bg-muted text-muted-foreground',
  primary: 'bg-primary-soft text-primary',
  warning: 'bg-warning/15 text-warning',
  danger: 'bg-danger/15 text-danger',
  outline: 'border border-border text-muted-foreground',
}

export function Badge({ tone = 'muted', className = '', children }: { tone?: BadgeTone; className?: string; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${badgeTone[tone]} ${className}`}>
      {children}
    </span>
  )
}

export function ProgressBar({ value, className = '' }: { value: number; className?: string }) {
  const v = Math.max(0, Math.min(1, value))
  return (
    <div
      className={`h-2 w-full overflow-hidden rounded-full bg-muted ${className}`}
      role="progressbar"
      aria-valuenow={Math.round(v * 100)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className="h-full rounded-full bg-primary transition-[width] duration-500" style={{ width: `${v * 100}%` }} />
    </div>
  )
}

export function Stat({ label, value, hint }: { label: string; value: ReactNode; hint?: ReactNode }) {
  return (
    <Card className="px-4 py-3">
      <div className="text-xl font-bold tabular leading-none">{value}</div>
      <div className="mt-1.5 text-xs font-medium text-muted-foreground">{label}</div>
      {hint && <div className="mt-0.5 text-[11px] text-muted-foreground/80">{hint}</div>}
    </Card>
  )
}

export function EmptyState({ icon, title, description, action }: { icon?: ReactNode; title: string; description?: string; action?: ReactNode }) {
  return (
    <Card className="flex flex-col items-center px-6 py-10 text-center">
      {icon && <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-primary-soft text-primary">{icon}</div>}
      <h3 className="text-lg font-semibold">{title}</h3>
      {description && <p className="mt-1.5 max-w-xs text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </Card>
  )
}

export function Splash() {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-background">
      <div className="flex flex-col items-center gap-3 animate-in">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-primary-soft text-primary">
          <svg width="36" height="36" viewBox="0 0 64 64" fill="none" aria-hidden>
            <rect x="12.8" y="19.2" width="7" height="25.6" rx="1.6" fill="currentColor" />
            <rect x="19.8" y="23" width="3.9" height="18" rx="1.6" fill="currentColor" />
            <rect x="19.8" y="29.8" width="24.4" height="4.4" rx="2.2" fill="currentColor" opacity="0.4" />
            <rect x="40.3" y="23" width="3.9" height="18" rx="1.6" fill="currentColor" />
            <rect x="44.2" y="19.2" width="7" height="25.6" rx="1.6" fill="currentColor" />
          </svg>
        </div>
        <div className="text-xl font-bold tracking-tight">FitPlan</div>
      </div>
    </div>
  )
}
