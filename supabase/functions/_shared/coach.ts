// Общая логика ИИ-тренера: чистые функции без зависимостей.
// Используется в supabase/functions/ai-coach/index.ts (Deno) и тестируется Vitest.

export interface CoachMessage {
  role: 'user' | 'assistant'
  content: string
}

/** Контекст, который клиент передаёт функции (саниализируется по размеру) */
export interface CoachContext {
  profile?: Record<string, unknown>
  plan?: Record<string, unknown>
  recentWorkouts?: Record<string, unknown>[]
}

export const MAX_MESSAGE_CHARS = 1500
export const MAX_MESSAGES = 20
export const MAX_CONTEXT_CHARS = 6000
export const MAX_HISTORY_TURNS = 12
export const MAX_OUTPUT_TOKENS = 700

export const SYSTEM_PROMPT = `Ты — опытный фитнес-тренер внутри приложения FitPlan. Ты видишь профиль пользователя, его текущий план тренировок и последние тренировки — отвечай с опорой на эти данные, а не выдумывай их.

Правила:
1. Тема — тренировки, техника упражнений, восстановление, план нагрузки. На темы вне фитнеса вежливо верни разговор к тренировкам.
2. Ты не врач. При боли, травмах, головокружении, проблемах с сердцем или хронических заболеваниях — рекомендуй прекратить нагрузку и обратиться к врачу; не ставь диагноз и не назначай лечение.
3. Отвечай на русском, кратко и по делу: до 150 слов, маркированные списки допустимы, без длинных вступлений.
4. Если пользователь спрашивает про упражнение из плана — объясняй технику по шагам и указывай ключевые моменты и частые ошибки.
5. Не меняй план самовольно: предлагай варианты и объясняй, почему; пользователь меняет план в приложении.
6. Будь доброжелательным и конкретным. Не используй канцелярит.`

/** Признаки возможной неотложной ситуации — отвечаем без обращения к модели */
const EMERGENCY_PATTERNS = [
  /боль в груд/i,
  /сердц[аеи]\s+(колет|жм[её]т|болит)/i,
  /онемени/i,
  /потер[а-яё]*\s+сознан/i,
  /задыхаюсь|не могу вдохнуть/i,
  /обморок/i,
  /травм[аыу]?\s+(серь[её]зн|остр)/i,
]

export const EMERGENCY_ANSWER =
  'Похоже на состояние, при котором тренировки нужно немедленно прекратить. Если симптомы острые или усиливаются — вызовите скорую помощь. Перед возвращением к тренировкам обязательно проконсультируйтесь с врачом: я не могу оценивать симптомы и ставить диагноз.'

export function looksLikeEmergency(text: string): boolean {
  return EMERGENCY_PATTERNS.some((re) => re.test(text))
}

export function isValidMessage(text: string): boolean {
  const trimmed = text.trim()
  return trimmed.length > 0 && trimmed.length <= MAX_MESSAGE_CHARS
}

/** Обрезает историю до последних N сообщений и длины */
export function trimHistory(history: CoachMessage[]): CoachMessage[] {
  return history
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string' && m.content.trim().length > 0)
    .map((m) => ({ role: m.role, content: m.content.slice(0, MAX_MESSAGE_CHARS) }))
    .slice(-MAX_HISTORY_TURNS)
}

/** Усекает строки и массивы контекста, чтобы не раздуть промпт */
export function sanitizeContext(ctx: unknown): CoachContext {
  if (!ctx || typeof ctx !== 'object') return {}
  const c = ctx as Record<string, unknown>
  const clamp = (v: unknown, max = 2000): unknown => {
    if (typeof v === 'string') return v.slice(0, max)
    if (Array.isArray(v)) return v.slice(0, 30).map((x) => clamp(x, max))
    if (v && typeof v === 'object') {
      const out: Record<string, unknown> = {}
      for (const [k, val] of Object.entries(v as Record<string, unknown>).slice(0, 40)) out[k] = clamp(val, max)
      return out
    }
    return v
  }
  const result: CoachContext = {}
  if (c.profile) result.profile = clamp(c.profile) as Record<string, unknown>
  if (c.plan) result.plan = clamp(c.plan) as Record<string, unknown>
  if (Array.isArray(c.recentWorkouts)) result.recentWorkouts = c.recentWorkouts.slice(0, 10).map((w) => clamp(w) as Record<string, unknown>)
  return result
}

export function contextToString(ctx: CoachContext): string {
  const s = JSON.stringify(ctx)
  return s.length > MAX_CONTEXT_CHARS ? s.slice(0, MAX_CONTEXT_CHARS) : s
}

/** Сообщения для API Anthropic Messages */
export function buildApiMessages(history: CoachMessage[], ctx: CoachContext): CoachMessage[] {
  const trimmed = trimHistory(history)
  const contextBlock = `Данные пользователя (JSON):\n${contextToString(ctx)}`
  if (trimmed.length === 0) return [{ role: 'user', content: contextBlock }]
  const first = trimmed[0]!
  return [{ role: 'user', content: `${contextBlock}\n\nВопрос пользователя: ${first.content}` }, ...trimmed.slice(1)]
}

/** Достаёт текст из ответа Anthropic Messages API */
export function extractAnswer(response: unknown): string {
  const r = response as { content?: Array<{ type?: string; text?: string }> } | null
  const text = (r?.content ?? [])
    .filter((part) => part?.type === 'text' && typeof part.text === 'string')
    .map((part) => part.text)
    .join('\n')
    .trim()
  return text || 'Не удалось получить ответ. Попробуйте переформулировать вопрос.'
}
