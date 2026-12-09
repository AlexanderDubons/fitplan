import { useEffect, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { getSupabaseClient, isSyncConfigured } from '@/lib/supabase'

/** Состояние авторизации Supabase (email + пароль). Без настроек — configured=false */
export function useAuth() {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(isSyncConfigured)

  useEffect(() => {
    if (!isSyncConfigured) return
    let active = true
    let unsubscribe: (() => void) | undefined
    void getSupabaseClient().then(async (client) => {
      if (!client) return
      const { data } = await client.auth.getSession()
      if (active) {
        setSession(data.session)
        setLoading(false)
      }
      const { data: sub } = client.auth.onAuthStateChange((_event, s) => setSession(s))
      unsubscribe = () => sub.subscription.unsubscribe()
    })
    return () => {
      active = false
      unsubscribe?.()
    }
  }, [])

  const signIn = async (email: string, password: string) => {
    const client = await getSupabaseClient()
    if (!client) throw new Error('Синхронизация не настроена')
    const { error } = await client.auth.signInWithPassword({ email, password })
    if (error) throw error
  }

  const signUp = async (email: string, password: string) => {
    const client = await getSupabaseClient()
    if (!client) throw new Error('Синхронизация не настроена')
    const { error } = await client.auth.signUp({ email, password })
    if (error) throw error
  }

  const signOut = async () => {
    const client = await getSupabaseClient()
    if (!client) return
    await client.auth.signOut()
    setSession(null)
  }

  return { session, loading, configured: isSyncConfigured, signIn, signUp, signOut }
}
