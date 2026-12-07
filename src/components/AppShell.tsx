import { Outlet, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useEffect } from 'react'
import { loadInstruments } from '@/lib/instruments'
import { Toaster } from './market'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'
import { loadSettingsFromSupabase } from '@/lib/supabaseSync'
import { readAngelSession } from '@/lib/angel'
import { Sidebar } from './Sidebar'
import { Header } from './Header'
import { CommandPalette } from './CommandPalette'
import { MobileNav } from './MobileNav'
import { MobileDrawer } from './MobileDrawer'

export function AppShell() {
  const {
    theme,
    onboarded,
    setTheme,
    setDensity,
    setTradeMode,
    setRisk,
    setAngelConnected,
  } = useAppStore()
  const refreshAll = useLiveStore((s) => s.refreshAll)
  const location = useLocation()
  const navigate = useNavigate()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    loadInstruments().then(() => useLiveStore.getState().reanalyzeNews())
    const session = readAngelSession()
    setAngelConnected(Boolean(session?.jwtToken))
    refreshAll()
    const live = () => Boolean(readAngelSession()?.jwtToken) && document.visibilityState === 'visible'
    const quoteTimer = setInterval(() => {
      if (live()) useLiveStore.getState().refreshQuotes()
    }, 5000)
    const portfolioTimer = setInterval(() => {
      if (live()) useLiveStore.getState().refreshPortfolio()
    }, 30000)
    const newsTimer = setInterval(() => {
      if (document.visibilityState === 'visible') useLiveStore.getState().refreshNews()
    }, 120000)
    const onVisible = () => {
      if (live()) useLiveStore.getState().refreshQuotes()
    }
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      clearInterval(quoteTimer)
      clearInterval(portfolioTimer)
      clearInterval(newsTimer)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [refreshAll, setAngelConnected])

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

  useEffect(() => {
    loadSettingsFromSupabase().then((remote) => {
      if (!remote) return
      if (remote.settings?.theme === 'light' || remote.settings?.theme === 'dark') {
        setTheme(remote.settings.theme)
      }
      if (
        remote.settings?.density === 'beginner' ||
        remote.settings?.density === 'pro' ||
        remote.settings?.density === 'pit'
      ) {
        setDensity(remote.settings.density)
      }
      if (remote.settings?.trade_mode === 'paper' || remote.settings?.trade_mode === 'live') {
        setTradeMode(remote.settings.trade_mode)
      }
      if (remote.risk) {
        setRisk({
          maxDailyLoss: Number(remote.risk.max_daily_loss),
          maxRiskPct: Number(remote.risk.max_risk_pct),
          maxPositions: Number(remote.risk.max_positions),
          strictStopLoss: Boolean(remote.risk.strict_stop_loss),
          killSwitch: Boolean(remote.risk.kill_switch),
        })
      }
    })
  }, [setAngelConnected, setTheme, setDensity, setTradeMode, setRisk])

  if (!onboarded && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />
  }

  return (
    <div className="app-shell flex">
      <Sidebar />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header />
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


