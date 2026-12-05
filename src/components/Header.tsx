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
    <header className="shell-header sticky top-0 z-30" style={{ background: 'var(--header)' }}>
      <div className="mx-auto flex h-12 max-w-[1600px] items-center gap-3 px-3 sm:h-14 sm:px-5">
        <Button
          variant="ghost"
          className="!px-2 md:hidden shrink-0"
          onClick={toggleMobileMenu}
          aria-label="Open menu"
        >
          <Menu size={20} strokeWidth={1.75} />
        </Button>

        <div className="min-w-0 shrink-0">
          <div className="truncate text-[15px] font-semibold tracking-tight sm:text-[17px]">
            <span className="md:hidden">TRADER</span>
            <span className="hidden md:inline">{titles[location.pathname] ?? 'TRADER'}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="search-pill flex min-w-0 flex-1 items-center gap-2 px-3.5 py-2 text-left text-[14px] sm:max-w-md"
          style={{ color: 'var(--text-soft)' }}
        >
          <Search size={16} strokeWidth={1.75} />
          <span className="truncate">Search</span>
        </button>

        <div className="hidden items-center gap-2 lg:flex">
          <Chip tone={session.open ? 'ok' : 'default'}>{session.open ? 'Market open' : session.label}</Chip>
          <span className="mono text-[12px]" style={{ color: 'var(--text-soft)' }}>
            {clock}
          </span>
        </div>

        <button
          type="button"
          className="chip shrink-0"
          onClick={() => setTradeMode(tradeMode === 'paper' ? 'live' : 'paper')}
        >
          {tradeMode === 'paper' ? 'Paper' : 'Live'}
        </button>

        <Chip tone={connected ? 'ok' : 'danger'} className="hidden sm:inline-flex">
          {connected ? 'Connected' : 'Offline'}
        </Chip>

        <Button variant="ghost" className="!px-2 shrink-0" onClick={toggleTheme} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
        </Button>
      </div>
    </header>
  )
}
