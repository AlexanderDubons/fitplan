import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeftIcon, ChevronRightIcon } from './Icons'

// ───────────────────────── Кнопки ─────────────────────────

type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger'
type ButtonSize = 'sm' | 'md' | 'lg'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  fullWidth?: boolean
  to?: string
}

const variantClass: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-primary-foreground hover:opacity-90 active:opacity-80',
  secondary: 'bg-muted text-foreground hover:opacity-80',
  outline: 'border border-border bg-transparent text-foreground hover:bg-muted',
  ghost: 'bg-transparent text-muted-foreground hover:text-foreground hover:bg-muted',
  danger: 'bg-danger text-white hover:opacity-90',
}

const sizeClass: Record<ButtonSize, string> = {
  sm: 'h-9 px-3 text-sm rounded-lg gap-1.5',
  md: 'h-11 px-4 text-[15px] rounded-xl gap-2',
  lg: 'h-13 px-6 text-base rounded-xl gap-2',
}

export function Button({ variant = 'primary', size = 'md', fullWidth, className = '', to, children, ...rest }: ButtonProps) {
  const classes = `inline-flex items-center justify-center font-semibold whitespace-nowrap transition-opacity active:scale-[0.98] disabled:opacity-50 disabled:pointer-events-none ${variantClass[variant]} ${sizeClass[size]} ${fullWidth ? 'w-full' : ''} ${className}`
  if (to) {
    return (
      <Link to={to} className={classes}>
        {children}
      </Link>
    )
  }
  return (
    <button type="button" className={classes} {...rest}>
      {children}
    </button>
  )
}

interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string
  to?: string
}

export function IconButton({ label, className = '', to, children, ...rest }: IconButtonProps) {
  const classes = `inline-flex h-10 w-10 items-center justify-center rounded-full hover:bg-muted active:bg-muted ${className}`
  if (to) {
    return (
      <Link to={to} aria-label={label} className={classes}>
        {children}
      </Link>
    )
  }
  return (
    <button type="button" aria-label={label} className={classes} {...rest}>
      {children}
    </button>
  )
}

// ───────────────────────── Контейнеры ─────────────────────────

export function Card({ className = '', children }: { className?: string; children: ReactNode }) {
  return <div className={`rounded-2xl border border-border bg-card shadow-[0_1px_2px_rgba(0,0,0,0.04)] ${className}`}>{children}</div>
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-[17px] font-semibold tracking-tight">{children}</h2>
      {action}
    </div>
  )
}

function goBack() {
  if (window.history.length > 1) window.history.back()
  else window.location.assign('/')
}

export function ScreenHeader({
  title,
  subtitle,
  back,
  right,
}: {
  title: string
  subtitle?: ReactNode
  back?: boolean
  right?: ReactNode
}) {
  return (
    <header className="mb-5 pt-4">
      {back && (
        <button
          type="button"
          onClick={goBack}
          className="mb-2 -ml-2 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeftIcon width={18} height={18} /> Назад
        </button>
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-[28px] font-bold leading-tight tracking-tight">{title}</h1>
          {subtitle && <div className="mt-1 text-sm text-muted-foreground">{subtitle}</div>}
        </div>
        {right && <div className="shrink-0">{right}</div>}
      </div>
    </header>
  )
}

export function RowLink({ to, children, className = '' }: { to: string; children: ReactNode; className?: string }) {
  return (
    <Link to={to} className={`flex items-center gap-3 rounded-xl border border-border bg-card px-4 py-3 hover:bg-muted/60 ${className}`}>
      <div className="min-w-0 flex-1">{children}</div>
      <ChevronRightIcon width={18} height={18} className="shrink-0 text-muted-foreground" />
    </Link>
  )
}
