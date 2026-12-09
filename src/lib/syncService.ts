import { dataEvents, db } from './db'
import { getSupabaseClient, isSyncConfigured } from './supabase'
import { createSupabaseRepo } from './supabaseRepo'
import { syncAll, type SyncReport } from './sync'

let inflight: Promise<SyncReport | null> | null = null
/** Пока применяем удалённые изменения к Dexie, не реагируем на собственные события 'changes' */
let applying = false
let timer: number | null = null
let initialized = false

/** Синхронизация «сейчас» (параллельные вызовы схлопываются в один) */
export function runSync(): Promise<SyncReport | null> {
  if (inflight) return inflight
  inflight = (async () => {
    const client = await getSupabaseClient()
    if (!client) return null
    const { data, error } = await client.auth.getSession()
    if (error || !data.session) return null
    const repo = createSupabaseRepo(client, data.session.user.id)
    applying = true
    try {
      return await syncAll({ db, repo })
    } finally {
      applying = false
    }
  })().finally(() => {
    inflight = null
  })
  return inflight
}

/** Отложенная синхронизация после локальных изменений (за 5 с накапливаются несколько записей) */
export function scheduleSync(delayMs = 5000): void {
  if (!isSyncConfigured) return
  if (timer !== null) window.clearTimeout(timer)
  timer = window.setTimeout(() => {
    timer = null
    void runSync()
  }, delayMs)
}

/** Вызывается один раз при старте приложения */
export function initSync(): void {
  if (initialized) return
  initialized = true
  if (!isSyncConfigured) return
  dataEvents.addEventListener('change', () => {
    if (!applying) scheduleSync()
  })
  void getSupabaseClient().then((client) => {
    if (!client) return
    client.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN') void runSync()
    })
    void runSync()
  })
}

export function describeSyncReport(r: SyncReport | null): string {
  if (!r) return 'Нет изменений'
  const parts = [
    r.applied ? `получено ${r.applied}` : '',
    r.pushed ? `отправлено ${r.pushed}` : '',
    r.deleted ? `удалено ${r.deleted}` : '',
  ].filter(Boolean)
  return parts.length ? parts.join(', ') : 'Уже всё актуально'
}
