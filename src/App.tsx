import { lazy, Suspense, useEffect, type ReactNode } from 'react'
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { ConfirmProvider } from '@/components/ConfirmDialog'
import { Splash } from '@/components/indicators'
import { useProfile } from '@/hooks/useAppData'
import { initSync } from '@/lib/syncService'
import { Home } from '@/pages/Home'
import { Plan } from '@/pages/Plan'

// Остальные страницы загружаются по требованию (все чанки всё равно предкэшируются для офлайна)
const Onboarding = lazy(() => import('@/pages/Onboarding').then((m) => ({ default: m.Onboarding })))
const PlanDayDetail = lazy(() => import('@/pages/PlanDayDetail').then((m) => ({ default: m.PlanDayDetail })))
const ExerciseDetail = lazy(() => import('@/pages/ExerciseDetail').then((m) => ({ default: m.ExerciseDetail })))
const Workout = lazy(() => import('@/pages/Workout').then((m) => ({ default: m.Workout })))
const History = lazy(() => import('@/pages/History').then((m) => ({ default: m.History })))
const Settings = lazy(() => import('@/pages/Settings').then((m) => ({ default: m.Settings })))
const Coach = lazy(() => import('@/pages/Coach').then((m) => ({ default: m.Coach })))

function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])
  return null
}

/** Разрешает доступ только после заполнения анкеты */
function RequireProfile({ children }: { children: ReactNode }) {
  const { profile, loading } = useProfile()
  if (loading) return <Splash />
  if (!profile) return <Navigate to="/onboarding" replace />
  return <>{children}</>
}

export default function App() {
  // Автосинхронизация: после локальных изменений и при входе (только если настроен Supabase)
  useEffect(() => {
    initSync()
  }, [])

  return (
    <>
      <ScrollToTop />
      <ConfirmProvider>
        <Suspense fallback={<Splash />}>
          <Routes>
            <Route path="/onboarding" element={<Onboarding />} />

            <Route
              element={
                <RequireProfile>
                  <AppShell>
                    <Outlet />
                  </AppShell>
                </RequireProfile>
              }
            >
              <Route index element={<Home />} />
              <Route path="plan" element={<Plan />} />
              <Route path="plan/:dayId" element={<PlanDayDetail />} />
              <Route path="exercise/:exerciseId" element={<ExerciseDetail />} />
              <Route path="history" element={<History />} />
              <Route path="coach" element={<Coach />} />
              <Route path="settings" element={<Settings />} />
            </Route>

            {/* Режим тренировки — без панели вкладок, полноэкранный */}
            <Route
              path="workout/:dayId"
              element={
                <RequireProfile>
                  <Workout />
                </RequireProfile>
              }
            />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ConfirmProvider>
    </>
  )
}
