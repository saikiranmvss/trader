import { Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { loadInstruments } from '@/lib/instruments'
import { Toaster } from './market'
import { TickerTape } from './live'
import { useAppStore } from '@/store/appStore'
import { useAuthStore } from '@/store/authStore'
import { useLiveStore, ensureAngelSessionFresh, markAngelConnected } from '@/store/liveStore'
import {
  hydrateFromCloud,
  startWorkspaceAutoSync,
  stopWorkspaceAutoSync,
} from '@/lib/supabaseSync'
import { supabaseConfigured } from '@/lib/supabase'
import { readAngelSession } from '@/lib/angel'
import { scheduleSync, startFeed } from '@/lib/stream/feed'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { CommandPalette } from './CommandPalette'
import { MobileNav } from './MobileNav'
import { MobileDrawer } from './MobileDrawer'

export function AppShell() {
  const { theme, onboarded } = useAppStore()
  const { ready, user, init } = useAuthStore()
  const refreshAll = useLiveStore((s) => s.refreshAll)
  const location = useLocation()
  const navigate = useNavigate()
  const [cloudReady, setCloudReady] = useState(!supabaseConfigured)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => init(), [init])

  useEffect(() => {
    if (!supabaseConfigured || !user) {
      stopWorkspaceAutoSync()
      setCloudReady(!supabaseConfigured)
      return
    }
    let cancelled = false
    setCloudReady(false)
    hydrateFromCloud().finally(() => {
      if (cancelled) return
      startWorkspaceAutoSync()
      setCloudReady(true)
    })
    return () => {
      cancelled = true
      stopWorkspaceAutoSync()
    }
  }, [user?.id])

  useEffect(() => {
    loadInstruments().then(() => {
      useLiveStore.getState().reanalyzeNews()
      scheduleSync(0)
    })
    markAngelConnected(Boolean(readAngelSession()?.jwtToken))
    void ensureAngelSessionFresh().then(() => {
      refreshAll()
      startFeed()
    })
    const visible = () => document.visibilityState === 'visible'
    const hasSession = () => Boolean(readAngelSession()?.jwtToken)
    const onVisible = () => {
      if (document.visibilityState === 'visible') void ensureAngelSessionFresh()
    }
    document.addEventListener('visibilitychange', onVisible)
    // Same-day renew every 45 minutes while the tab is open.
    const refreshTimer = setInterval(() => {
      if (visible() && hasSession()) void ensureAngelSessionFresh()
    }, 45 * 60 * 1000)
    const portfolioTimer = setInterval(() => {
      if (!visible() || !hasSession()) return
      const { orders, portfolioAt } = useLiveStore.getState()
      const working = orders.some((o: any) => /open|pending|trigger/i.test(String(o.orderstatus)))
      if (Date.now() - portfolioAt > (working ? 4000 : 20000)) void useLiveStore.getState().refreshPortfolio()
    }, 2000)
    const newsTimer = setInterval(() => {
      if (visible()) void useLiveStore.getState().refreshNews()
    }, 60000)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      clearInterval(refreshTimer)
      clearInterval(portfolioTimer)
      clearInterval(newsTimer)
    }
  }, [refreshAll])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (e.ctrlKey || e.metaKey || e.altKey || t.closest('input, textarea, select, [contenteditable="true"]')) return
      const sym = useAppStore.getState().selectedSymbol
      if (e.key === '/') {
        e.preventDefault()
        useAppStore.getState().setCommandOpen(true)
      } else if (e.key === 'b') navigate(`/trade?side=BUY&symbol=${encodeURIComponent(sym)}`)
      else if (e.key === 's') navigate(`/trade?side=SELL&symbol=${encodeURIComponent(sym)}`)
      else if (e.key === 'w') navigate('/watchlists')
      else if (e.key === 'm') navigate('/movers')
      else if (e.key === 'p') navigate('/positions')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [navigate])

  const onAuth = location.pathname === '/auth'

  if (supabaseConfigured && !ready) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ color: 'var(--text-muted)' }}>
        Loading…
      </div>
    )
  }

  if (supabaseConfigured && !user && !onAuth) {
    return <Navigate to="/auth" replace />
  }

  if (supabaseConfigured && user && onAuth) {
    return <Navigate to={onboarded ? '/' : '/onboarding'} replace />
  }

  if (supabaseConfigured && user && !cloudReady && !onAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ color: 'var(--text-muted)' }}>
        Syncing your account…
      </div>
    )
  }

  if (!onboarded && location.pathname !== '/onboarding' && !onAuth) {
    return <Navigate to="/onboarding" replace />
  }

  if (onAuth) {
    return (
      <div className="app-shell min-h-screen px-4">
        <Outlet />
        <Toaster />
      </div>
    )
  }

  return (
    <div className="app-shell flex">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
        <TickerTape />
        <main className="flex-1 overflow-x-hidden overflow-y-auto px-4 pt-4 sm:px-5 md:p-6 lg:p-8 pb-[calc(5.75rem+env(safe-area-inset-bottom))] md:pb-8">
          <div className="mx-auto w-full max-w-[1600px] space-y-4 md:space-y-5">
            <Outlet />
          </div>
        </main>
      </div>
      <MobileNav />
      <MobileDrawer />
      <CommandPalette />
      <Toaster />
    </div>
  )
}
