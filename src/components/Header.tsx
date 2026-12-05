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
      <div className="flex h-[58px] items-center gap-2 px-2.5 sm:px-4">
        <Button
          variant="ghost"
          className="!px-2 md:hidden shrink-0"
          onClick={toggleMobileMenu}
          aria-label="Open menu"
        >
          <Menu size={22} />
        </Button>

        <div className="flex min-w-0 items-center gap-2.5">
          <span className="brand-mark hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-xl text-[11px] font-bold text-white">
            TR
          </span>
          <div className="min-w-0">
            <div className="truncate text-sm font-semibold tracking-wide">
              <span className="md:hidden">TRADER</span>
              <span className="hidden md:inline">{titles[location.pathname] ?? 'TRADER'}</span>
            </div>
            <div className="hidden text-[10px] uppercase tracking-[0.14em] sm:block" style={{ color: 'var(--text-soft)' }}>
              Terminal
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="search-pill flex min-w-0 flex-1 items-center gap-2 px-3 py-2 text-left text-sm sm:max-w-md lg:max-w-xl"
          style={{ color: 'var(--text-muted)' }}
        >
          <Search size={16} className="shrink-0 opacity-70" />
          <span className="truncate">Search symbols, news, actions…</span>
          <kbd
            className="ml-auto hidden rounded-md border px-1.5 py-0.5 text-[10px] font-semibold lg:inline"
            style={{ borderColor: 'var(--border)', color: 'var(--text-soft)' }}
          >
            ⌘K
          </kbd>
        </button>

        <div className="hidden items-center gap-2 md:flex">
          <Chip tone={session.open ? 'ok' : 'default'}>
            <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ background: 'currentColor' }} />
            {session.label}
          </Chip>
          <span className="mono text-[11px]" style={{ color: 'var(--text-soft)' }}>
            {clock} IST
          </span>
        </div>

        <Button
          variant="ghost"
          className="!px-1.5 shrink-0"
          onClick={() => setTradeMode(tradeMode === 'paper' ? 'live' : 'paper')}
        >
          <Chip tone={tradeMode === 'paper' ? 'accent' : 'danger'}>
            {tradeMode === 'paper' ? 'PAPER' : 'LIVE'}
          </Chip>
        </Button>

        <Chip tone={connected ? 'ok' : 'danger'} className="hidden sm:inline-flex shrink-0">
          {connected ? 'Angel' : 'Offline'}
        </Chip>

        <Button variant="ghost" className="!px-2 shrink-0" onClick={toggleTheme} aria-label="Toggle theme">
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </Button>
      </div>
    </header>
  )
}
