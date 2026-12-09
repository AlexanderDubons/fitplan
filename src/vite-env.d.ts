/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** URL проекта Supabase (https://xxxx.supabase.co) — включает синхронизацию и ИИ-тренера */
  readonly VITE_SUPABASE_URL?: string
  /** anon/public ключ Supabase (безопасен для клиента, доступ ограничен RLS) */
  readonly VITE_SUPABASE_ANON_KEY?: string
  /** Публичный адрес сайта для sitemap/robots (https://fitplan.example) */
  readonly VITE_SITE_URL?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
