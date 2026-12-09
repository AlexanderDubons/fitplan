import type { SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** Синхронизация включается только если заданы VITE_SUPABASE_URL и VITE_SUPABASE_ANON_KEY */
export const isSyncConfigured = Boolean(url && anonKey)

let clientPromise: Promise<SupabaseClient> | null = null

/** Клиент создаётся лениво и только при наличии настроек, чтобы бандл без синхронизации не тянул SDK */
export function getSupabaseClient(): Promise<SupabaseClient | null> {
  if (!isSyncConfigured) return Promise.resolve(null)
  if (!clientPromise) {
    clientPromise = import('@supabase/supabase-js').then(({ createClient }) => createClient(url!, anonKey!))
  }
  return clientPromise
}
