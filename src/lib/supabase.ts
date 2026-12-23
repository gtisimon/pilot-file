import { createClient, type Session } from '@supabase/supabase-js'
import type { Database } from './database.types'

const url = import.meta.env.VITE_SUPABASE_URL as string
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string

// Supabase's own default name, spelled out so storedSession() can read it.
const storageKey = `sb-${new URL(url).hostname.split('.')[0]}-auth-token`

export const supabase = createClient<Database>(url, key, {
  auth: { storageKey, persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

/**
 * The sign-in saved on this device, even if it has expired. Offline, Supabase can't renew an expired sign-in and reports
 * "signed out" although it keeps the saved one; the logbook must still open. Supabase deletes it on a real sign-out.
 */
export function storedSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(storageKey) ?? 'null')
    return s?.user?.id ? s : null
  } catch { return null }
}

export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type Views<T extends keyof Database['public']['Views']> = Database['public']['Views'][T]['Row']

export const SITE_URL = (import.meta.env.VITE_SITE_URL as string) || window.location.origin
export const CONTACT_EMAIL = (import.meta.env.VITE_CONTACT_EMAIL as string) || 'info@pilotfile.co.za'
export const CONTACT_PHONE = (import.meta.env.VITE_CONTACT_PHONE as string) || '064 016 3656'

/** Calls the payments edge function. */
export async function payments<T = Record<string, unknown>>(body: Record<string, unknown>): Promise<T> {
  const { data, error } = await supabase.functions.invoke('payments', { body })
  if (error) {
    let msg = error.message
    try {
      const ctx = (error as { context?: Response }).context
      if (ctx) msg = (await ctx.json()).error ?? msg
    } catch { /* keep message */ }
    throw new Error(msg)
  }
  return data as T
}
