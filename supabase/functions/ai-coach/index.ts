// supabase/functions/ai-coach/index.ts
// Edge Function: проверяет JWT пользователя, строит промпт с контекстом и проксирует запрос к Anthropic.
// Ключ API хранится только на сервере: supabase secrets set ANTHROPIC_API_KEY=sk-ant-...
// Модель: supabase secrets set AI_MODEL=claude-haiku-4-5 (по умолчанию claude-haiku-4-5)

import {
  MAX_MESSAGES,
  SYSTEM_PROMPT,
  buildApiMessages,
  extractAnswer,
  isValidMessage,
  looksLikeEmergency,
  sanitizeContext,
  EMERGENCY_ANSWER,
  type CoachMessage,
} from '../_shared/coach.ts'

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Content-Type': 'application/json; charset=utf-8',
}

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: CORS })

/** Простая защита от спама: один запрос на пользователя в 4 секунды (лучшее усилие, инстансы не общаются) */
const lastCall = new Map<string, number>()
const RATE_LIMIT_MS = 4000

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS })
  if (req.method !== 'POST') return json(405, { error: 'Метод не поддерживается' })

  const supabaseUrl = Deno.env.get('SUPABASE_URL')
  const anonKey = Deno.env.get('SUPABASE_ANON_KEY')
  const apiKey = Deno.env.get('ANTHROPIC_API_KEY')
  if (!supabaseUrl || !anonKey) return json(500, { error: 'Функция не настроена: нет переменных Supabase' })
  if (!apiKey) return json(500, { error: 'ИИ-тренер не настроен: нет ANTHROPIC_API_KEY' })

  // 1. Авторизация: JWT из Authorization → пользователь Supabase
  const authHeader = req.headers.get('Authorization') ?? ''
  const token = authHeader.replace(/^Bearer\s+/i, '').trim()
  if (!token) return json(401, { error: 'Нужна авторизация' })
  const userRes = await fetch(`${supabaseUrl}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: anonKey },
  })
  if (!userRes.ok) return json(401, { error: 'Недействительный токен' })
  const user = (await userRes.json()) as { id?: string }
  const userId = user.id ?? 'unknown'

  const now = Date.now()
  const last = lastCall.get(userId) ?? 0
  if (now - last < RATE_LIMIT_MS) return json(429, { error: 'Слишком много вопросов подряд — подождите пару секунд' })
  lastCall.set(userId, now)
  if (lastCall.size > 5000) lastCall.clear()

  // 2. Валидация тела
  let body: { messages?: CoachMessage[]; context?: unknown }
  try {
    body = await req.json()
  } catch {
    return json(400, { error: 'Некорректный JSON' })
  }
  const messages = Array.isArray(body.messages) ? body.messages.slice(-MAX_MESSAGES) : []
  const lastMessage = messages[messages.length - 1]
  if (!lastMessage || lastMessage.role !== 'user' || !isValidMessage(lastMessage.content)) {
    return json(400, { error: `Сообщение должно быть от 1 до 1500 символов` })
  }

  // 3. Экстренные симптомы — без обращения к модели
  if (looksLikeEmergency(lastMessage.content)) return json(200, { answer: EMERGENCY_ANSWER })

  // 4. Запрос к Anthropic Messages API
  const context = sanitizeContext(body.context)
  const apiMessages = buildApiMessages(messages, context)
  const model = Deno.env.get('AI_MODEL') || 'claude-haiku-4-5'
  try {
    const llm = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
        'content-type': 'application/json',
      },
      body: JSON.stringify({ model, max_tokens: 700, system: SYSTEM_PROMPT, messages: apiMessages }),
    })
    if (!llm.ok) {
      const detail = await llm.text()
      console.error(`anthropic ${llm.status}: ${detail.slice(0, 300)}`)
      return json(llm.status === 429 ? 429 : 502, { error: 'Сервис ИИ временно недоступен. Попробуйте чуть позже.' })
    }
    const data = await llm.json()
    return json(200, { answer: extractAnswer(data) })
  } catch (e) {
    console.error('ai-coach failed', e)
    return json(502, { error: 'Не удалось связаться с ИИ. Проверьте соединение.' })
  }
})
