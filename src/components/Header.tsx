import { Bell, Moon, Search, Sun, User } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { istNow, marketSession } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'
import { Button, Chip } from './ui'

const titles: Record<string, string> = {
  '/': 'Home',
  '/markets': 'Trading Pit',
  '/watchlists': 'Watchlists',
  '/trade': 'Angel One — Execute',
  '/positions': 'Positions',
  '/orders': 'Orders',
  '/holdings': 'Holdings',
  '/analytics': 'Analytics',
  '/strategies': 'Strategies',
  '/alerts': 'Alerts & Ops',
  '/news': 'News → Consequence',
  '/intelligence': 'Intelligence & Decision',
  '/layout': 'Layout',
  '/settings': 'Settings',
  '/onboarding': 'Setup & Onboarding',
}

export function Header() {
  const location = useLocation()
  const { theme, toggleTheme, tradeMode, setTradeMode, setCommandOpen } = useAppStore()
  const connected = useLiveStore((s) => s.connected)
  const [clock, setClock] = useState(istNow())
  const session = marketSession()


  useEffect(() => {
    const id = setInterval(() => setClock(istNow()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <header
      className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b px-3 md:px-4"
      style={{ background: 'var(--header)', borderColor: 'var(--border)' }}
    >
      <div className="hidden lg:block min-w-[160px] text-sm font-semibold">
        {titles[location.pathname] ?? 'TRADER'}
      </div>

      <button
        type="button"
        onClick={() => setCommandOpen(true)}
        className="flex flex-1 max-w-xl items-center gap-2 rounded-xl border px-3 py-2 text-left text-sm"
        style={{ borderColor: 'var(--border)', background: 'var(--surface-2)', color: 'var(--text-muted)' }}
      >
        <Search size={16} />
        <span className="truncate">Search symbols, news, orders… (Ctrl+K)</span>
      </button>

      <Chip tone={session.open ? 'ok' : 'default'}>
        <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: 'currentColor' }} />
        {session.label}
      </Chip>

      <div className="hidden md:block mono text-xs" style={{ color: 'var(--text-muted)' }}>
        {clock} IST
      </div>

      <Button
        variant="ghost"
        className="!px-2"
        onClick={() => setTradeMode(tradeMode === 'paper' ? 'live' : 'paper')}
        title="Toggle paper/live"
      >
        <Chip tone={tradeMode === 'paper' ? 'accent' : 'danger'}>
          {tradeMode === 'paper' ? 'PAPER' : 'LIVE'}
        </Chip>
      </Button>

      <Chip tone={connected ? 'ok' : 'danger'}>
        {connected ? 'Angel Live' : 'Angel Off'}
      </Chip>


      <Button variant="ghost" className="!px-2" onClick={toggleTheme} aria-label="Toggle theme">
        {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
      </Button>

      <Button variant="ghost" className="!px-2">
        <Bell size={18} />
      </Button>

      <div
        className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold"
        style={{ background: 'var(--accent-bg)', color: 'var(--accent)' }}
      >
        <User size={14} />
      </div>
    </header>
  )
}
