import { create } from 'zustand'
import type { Session, User } from '@supabase/supabase-js'
import { supabase, supabaseConfigured } from '@/lib/supabase'

type AuthState = {
  ready: boolean
  session: Session | null
  user: User | null
  setSession: (session: Session | null) => void
  init: () => () => void
  signOut: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  ready: !supabaseConfigured,
  session: null,
  user: null,
  setSession: (session) => set({ session, user: session?.user ?? null, ready: true }),
  init: () => {
    if (!supabaseConfigured || !supabase) {
      set({ ready: true, session: null, user: null })
      return () => {}
    }
    let alive = true
    supabase.auth.getSession().then(({ data }) => {
      if (!alive) return
      set({ session: data.session, user: data.session?.user ?? null, ready: true })
    })
    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      set({ session, user: session?.user ?? null, ready: true })
    })
    return () => {
      alive = false
      sub.subscription.unsubscribe()
    }
  },
  signOut: async () => {
    if (supabase) await supabase.auth.signOut()
    set({ session: null, user: null, ready: true })
  },
}))
