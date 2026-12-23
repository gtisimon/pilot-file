import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { storedSession, supabase, type Tables } from './supabase'

type Profile = Tables<'profiles'>
type AuthState = {
  session: Session | null
  profile: Profile | null
  loading: boolean
  refreshProfile: () => Promise<void>
  signOut: () => Promise<void>
}

const PROFILE_KEY = 'pf.profile'
function cachedProfile(uid: string): Profile | null {
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE_KEY) ?? 'null')
    return p?.id === uid ? p : null
  } catch { return null }
}

const AuthContext = createContext<AuthState>(null as unknown as AuthState)

export function AuthProvider({ children }: { children: ReactNode }) {
  // Start from what is saved on the device: renewing an expired sign-in with no signal takes half a minute to give up.
  const [saved] = useState(() => {
    const s = storedSession()
    return { session: s, profile: s && cachedProfile(s.user.id) }
  })
  const [session, setSession] = useState<Session | null>(saved.session)
  const [profile, setProfile] = useState<Profile | null>(saved.profile)
  const [loading, setLoading] = useState(!saved.profile)

  async function loadProfile(s: Session | null) {
    if (!s) return setProfile(null)
    const { data, error } = await supabase.from('profiles').select('*').eq('id', s.user.id).maybeSingle()
    if (!error) {
      if (data) localStorage.setItem(PROFILE_KEY, JSON.stringify(data))
      return setProfile(data)
    }
    // Offline: use the copy from the last visit, so the logbook still opens.
    setProfile((p) => p ?? cachedProfile(s.user.id))
  }

  useEffect(() => {
    supabase.auth.getSession().then(async ({ data }) => {
      const s = data.session ?? storedSession()
      setSession(s)
      await loadProfile(s)
      setLoading(false)
    })
    const { data: sub } = supabase.auth.onAuthStateChange((e, current) => {
      const s = current ?? (e === 'INITIAL_SESSION' ? storedSession() : null)
      if (e === 'SIGNED_OUT') localStorage.removeItem(PROFILE_KEY)
      setSession(s)
      // Defer so we never call supabase inside the auth callback itself.
      setTimeout(() => loadProfile(s), 0)
    })
    return () => sub.subscription.unsubscribe()
  }, [])

  return (
    <AuthContext.Provider
      value={{
        session,
        profile,
        loading,
        refreshProfile: () => loadProfile(session),
        signOut: async () => { await supabase.auth.signOut() },
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
