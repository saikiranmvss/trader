import { create } from 'zustand'
import type { Session, User } from '@supabase/supabase-js'
import { supabase, supabaseConfigured } from '@/lib/supabase'

export type UserRole = 'user' | 'admin'
export type AccountStatus = 'active' | 'disabled'

export type UserProfile = {
  id: string
  display_name: string | null
  role: UserRole
  status: AccountStatus
  notes?: string | null
}

type AuthState = {
  ready: boolean
  session: Session | null
  user: User | null
  profile: UserProfile | null
  isAdmin: boolean
  setSession: (session: Session | null) => void
  refreshProfile: () => Promise<void>
  init: () => () => void
  signOut: () => Promise<void>
}

async function fetchProfile(userId: string): Promise<UserProfile | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('profiles').select('id, display_name, role, status, notes').eq('id', userId).maybeSingle()
  if (error || !data) return null
  return {
    id: data.id,
    display_name: data.display_name,
    role: data.role === 'admin' ? 'admin' : 'user',
    status: data.status === 'disabled' ? 'disabled' : 'active',
    notes: data.notes,
  }
}

export const useAuthStore = create<AuthState>((set, get) => ({
  ready: !supabaseConfigured,
  session: null,
  user: null,
  profile: null,
  isAdmin: false,
  setSession: (session) =>
    set({
      session,
      user: session?.user ?? null,
      ready: true,
      isAdmin: get().profile?.role === 'admin',
    }),
  refreshProfile: async () => {
    const user = get().user
    if (!user) {
      set({ profile: null, isAdmin: false })
      return
    }
    let profile = await fetchProfile(user.id)
    // Ensure a profile row exists for older accounts.
    if (!profile && supabase) {
      await supabase.from('profiles').upsert({
        id: user.id,
        display_name: user.user_metadata?.display_name || user.email?.split('@')[0] || 'Trader',
        role: user.app_metadata?.role === 'admin' ? 'admin' : 'user',
        status: 'active',
        updated_at: new Date().toISOString(),
      })
      profile = await fetchProfile(user.id)
    }
    if (profile?.status === 'disabled') {
      await get().signOut()
      return
    }
    const bootstrap = (import.meta.env.VITE_ADMIN_EMAIL as string | undefined)?.toLowerCase() || 'admin@cloudteor.com'
    const isAdmin = profile?.role === 'admin' || user.app_metadata?.role === 'admin' || (user.email || '').toLowerCase() === bootstrap
    set({ profile, isAdmin })
  },
  init: () => {
    if (!supabaseConfigured || !supabase) {
      set({ ready: true, session: null, user: null, profile: null, isAdmin: false })
      return () => {}
    }
    let alive = true
    const apply = async (session: Session | null) => {
      if (!alive) return
      set({ session, user: session?.user ?? null, ready: true })
      if (session?.user) await get().refreshProfile()
      else set({ profile: null, isAdmin: false })
    }
    supabase.auth.getSession().then(({ data }) => apply(data.session))
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      void apply(session)
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  },
  signOut: async () => {
    if (supabase) await supabase.auth.signOut()
    set({ session: null, user: null, profile: null, isAdmin: false, ready: true })
  },
}))
