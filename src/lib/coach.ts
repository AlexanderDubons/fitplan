import type { CoachContext, CoachMessage } from '../../supabase/functions/_shared/coach'
import { getSupabaseClient, isSyncConfigured } from './supabase'

export const isCoachAvailable = isSyncConfigured

/** Вопрос ИИ-тренеру через Edge Function (JWT пользователя + ключ API только на сервере) */
export async function askCoach(messages: CoachMessage[], context: CoachContext): Promise<string> {
  const url = import.meta.env.VITE_SUPABASE_URL
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY
  if (!url || !anonKey) throw new Error('ИИ-тренер не настроен')
  const client = await getSupabaseClient()
  if (!client) throw new Error('ИИ-тренер не настроен')
  const { data } = await client.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Войдите в аккаунт, чтобы спросить тренера')

  const res = await fetch(`${url}/functions/v1/ai-coach`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, apikey: anonKey, 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages, context }),
  })
  const json = (await res.json().catch(() => ({}))) as { answer?: string; error?: string }
  if (!res.ok || !json.answer) throw new Error(json.error ?? 'Не удалось получить ответ')
  return json.answer
}
