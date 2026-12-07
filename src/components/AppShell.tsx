import { Outlet, Navigate, useLocation } from 'react-router-dom'
import { useEffect } from 'react'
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
  const refreshQuotes = useLiveStore((s) => s.refreshQuotes)
  const location = useLocation()

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    const session = readAngelSession()
    setAngelConnected(Boolean(session?.jwtToken))
    refreshAll()
    const quoteTimer = setInterval(() => {
      if (readAngelSession()?.jwtToken) refreshQuotes()
    }, 5000)
    const newsTimer = setInterval(() => {
      useLiveStore.getState().refreshNews()
    }, 60000)
    return () => {
      clearInterval(quoteTimer)
      clearInterval(newsTimer)
    }
  }, [refreshAll, refreshQuotes, setAngelConnected])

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
    </div>
  )
}


