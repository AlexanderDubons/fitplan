import { useState } from 'react'
import { Button, Card } from '@/components/ui'
import { inputClass } from '@/components/forms'
import { useAuth } from '@/hooks/useAuth'
import { useSettings } from '@/hooks/useAppData'
import { describeSyncReport, runSync } from '@/lib/syncService'
import { formatTime } from '@/lib/format'
import { RefreshIcon } from '@/components/Icons'

/** Секция «Аккаунт и синхронизация» в настройках */
export function SyncSection() {
  const auth = useAuth()
  const { settings } = useSettings()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [status, setStatus] = useState('')

  const doAuth = async (mode: 'in' | 'up') => {
    setBusy(true)
    setError('')
    setNotice('')
    try {
      if (mode === 'in') await auth.signIn(email.trim(), password)
      else {
        await auth.signUp(email.trim(), password)
        setNotice('Аккаунт создан. Если включено подтверждение почты — перейдите по ссылке из письма и войдите.')
      }
      setPassword('')
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Не удалось выполнить вход')
    } finally {
      setBusy(false)
    }
  }

  const sync = async () => {
    setBusy(true)
    setStatus('')
    try {
      setStatus(describeSyncReport(await runSync()))
    } catch (e) {
      setStatus(e instanceof Error ? e.message : 'Ошибка синхронизации')
    } finally {
      setBusy(false)
    }
  }

  if (!auth.configured) {
    return (
      <Card className="px-4 py-3 text-sm text-muted-foreground">
        Облачная синхронизация не настроена для этой сборки. Данные хранятся на устройстве.
      </Card>
    )
  }

  if (auth.loading) return <Card className="px-4 py-3 text-sm text-muted-foreground">Проверяем сессию…</Card>

  if (!auth.session) {
    return (
      <Card className="space-y-3 p-4">
        <div>
          <div className="text-[15px] font-semibold">Войдите, чтобы синхронизировать данные</div>
          <div className="mt-1 text-xs text-muted-foreground">Профиль, план и история будут доступны на всех ваших устройствах.</div>
        </div>
        <input
          type="email"
          inputMode="email"
          autoComplete="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          aria-label="Email"
        />
        <input
          type="password"
          autoComplete="current-password"
          placeholder="Пароль (минимум 8 символов)"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
          aria-label="Пароль"
        />
        {error && <p className="text-sm text-danger">{error}</p>}
        {notice && <p className="text-sm text-muted-foreground">{notice}</p>}
        <div className="flex gap-3">
          <Button fullWidth onClick={() => void doAuth('in')} disabled={busy || !email || password.length < 8}>
            Войти
          </Button>
          <Button variant="outline" fullWidth onClick={() => void doAuth('up')} disabled={busy || !email || password.length < 8}>
            Создать аккаунт
          </Button>
        </div>
      </Card>
    )
  }

  return (
    <Card className="space-y-3 p-4">
      <div className="min-w-0">
        <div className="text-[15px] font-semibold">Синхронизация включена</div>
        <div className="truncate text-xs text-muted-foreground">{auth.session.user.email}</div>
        <div className="mt-1 text-xs text-muted-foreground">
          {settings.lastSyncAt ? `Последняя синхронизация: ${formatTime(settings.lastSyncAt)}` : 'Ещё не синхронизировано'}
        </div>
      </div>
      <Button variant="outline" fullWidth onClick={() => void sync()} disabled={busy}>
        <RefreshIcon width={16} height={16} /> {busy ? 'Синхронизируем…' : 'Синхронизировать сейчас'}
      </Button>
      {status && <p className="text-xs text-muted-foreground">{status}</p>}
      <Button variant="ghost" size="sm" onClick={() => void auth.signOut()}>
        Выйти
      </Button>
    </Card>
  )
}
