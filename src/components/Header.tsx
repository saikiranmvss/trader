import { Menu, Moon, Search, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { istNow, marketSession } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'
import { Button, Chip } from './ui'

const titles: Record<string, string> = {
  '/': 'Home',
  '/markets': 'Markets',
  '/watchlists': 'Watchlists',
  '/trade': 'Trade',
  '/positions': 'Positions',
  '/orders': 'Orders',
  '/holdings': 'Holdings',
  '/analytics': 'Analytics',
  '/strategies': 'Strategies',
  '/alerts': 'Alerts',
  '/news': 'News',
  '/intelligence': 'Intelligence',
  '/layout': 'Layout',
  '/settings': 'Settings',
  '/onboarding': 'Setup',
}

export function Header() {
  const location = useLocation()
  const { theme, toggleTheme, tradeMode, setTradeMode, setCommandOpen, toggleMobileMenu } = useAppStore()
  const connected = useLiveStore((s) => s.connected)
  const [clock, setClock] = useState(istNow())
  const session = marketSession()

  useEffect(() => {
    const id = setInterval(() => setClock(istNow()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <header
      className="sticky top-0 z-30 border-b"
      style={{ background: 'var(--header)', borderColor: 'var(--border)' }}
    >
      <div className="flex h-14 items-center gap-2 px-2 sm:px-3 md:px-4">
        <Button
          variant="ghost"
          className="!px-2 md:hidden shrink-0"
          onClick={toggleMobileMenu}
          aria-label="Open menu"
        >
          <Menu size={22} />
        </Button>

        <div className="min-w-0 shrink text-sm font-semibold truncate md:min-w-[120px]">
          <span className="md:hidden">TRADER</span>
          <span className="hidden md:inline">{titles[location.pathname] ?? 'TRADER'}</span>
        </div>

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border px-2.5 py-2 text-left text-sm sm:max-w-xl"
          style={{ borderColor: 'var(--border)', background: 'var(--surface-2)', color: 'var(--text-muted)' }}
        >
          <Search size={16} className="shrink-0" />
          <span className="truncate">Search…</span>
        </button>

        <Chip tone={session.open ? 'ok' : 'default'} className="hidden xs:inline-flex sm:inline-flex shrink-0">
          <span className="hidden sm:inline">{session.open ? 'Open' : 'Closed'}</span>
          <span className="sm:hidden">{session.open ? 'On' : 'Off'}</span>
        </Chip>

        <div className="hidden lg:block mono text-xs shrink-0" style={{ color: 'var(--text-muted)' }}>
          {clock} IST
        </div>

        <Button
          variant="ghost"
          className="!px-1.5 sm:!px-2 shrink-0"
          onClick={() => setTradeMode(tradeMode === 'paper' ? 'live' : 'paper')}
          title="Toggle paper/live"
        >
          <Chip tone={tradeMode === 'paper' ? 'accent' : 'danger'}>
            {tradeMode === 'paper' ? 'PAPER' : 'LIVE'}
          </Chip>
        </Button>

        <Chip tone={connected ? 'ok' : 'danger'} className="hidden sm:inline-flex shrink-0">
          {connected ? 'Live' : 'Off'}
        </Chip>

        <Button variant="ghost" className="!px-2 shrink-0" onClick={toggleTheme} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </Button>
      </div>
    </header>
  )
}
