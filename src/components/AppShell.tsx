import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { HistoryIcon, HomeIcon, PlanIcon, SettingsIcon, SparkleIcon } from './Icons'

const tabs = [
  { to: '/', label: 'Главная', icon: HomeIcon, end: true },
  { to: '/plan', label: 'План', icon: PlanIcon },
  { to: '/history', label: 'История', icon: HistoryIcon },
  { to: '/coach', label: 'Тренер', icon: SparkleIcon },
  { to: '/settings', label: 'Профиль', icon: SettingsIcon },
]

export function Brand() {
  return (
    <div className="flex items-center gap-2.5">
      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
        <svg width="20" height="20" viewBox="0 0 64 64" fill="none" aria-hidden>
          <rect x="12.8" y="19.2" width="7" height="25.6" rx="1.6" fill="currentColor" />
          <rect x="19.8" y="23" width="3.9" height="18" rx="1.6" fill="currentColor" />
          <rect x="19.8" y="29.8" width="24.4" height="4.4" rx="2.2" fill="currentColor" opacity="0.4" />
          <rect x="40.3" y="23" width="3.9" height="18" rx="1.6" fill="currentColor" />
          <rect x="44.2" y="19.2" width="7" height="25.6" rx="1.6" fill="currentColor" />
        </svg>
      </div>
      <span className="text-lg font-bold tracking-tight">FitPlan</span>
    </div>
  )
}

/** Оболочка приложения: нижняя панель вкладок на iPhone, боковая — на iPad и шире */
export function AppShell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-dvh">
      {/* Сайдбар для iPad / десктопа */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-card pt-safe md:flex">
        <div className="px-5 py-5">
          <Brand />
        </div>
        <nav className="flex flex-col gap-1 px-3">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-medium transition-colors ${
                  isActive ? 'bg-primary-soft text-primary' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
                }`
              }
            >
              <t.icon width={20} height={20} />
              {t.label}
            </NavLink>
          ))}
        </nav>
        <p className="mt-auto px-5 pb-6 text-[11px] leading-relaxed text-muted-foreground">
          Не является медицинской рекомендацией. Консультируйтесь с врачом.
        </p>
      </aside>

      <div className="md:pl-64">
        <main className="mx-auto w-full max-w-2xl px-4 pb-28 pt-safe md:px-6 md:pb-12">{children}</main>
      </div>

      {/* Нижняя панель вкладок для iPhone */}
      <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/85 pb-safe backdrop-blur md:hidden">
        <div className="grid grid-cols-5">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                `flex h-14 flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                  isActive ? 'text-primary' : 'text-muted-foreground'
                }`
              }
            >
              <t.icon width={22} height={22} />
              {t.label}
            </NavLink>
          ))}
        </div>
      </nav>
    </div>
  )
}
