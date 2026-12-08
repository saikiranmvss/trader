import { Menu, Moon, Search, Sun } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { istNow, marketSession } from '@/lib/format'
import { titleFor } from '@/nav'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'
import { AlertBell } from './AlertBell'
import { Button, Chip } from './ui'

export function confirmModeSwitch(next: 'paper' | 'live') {
  if (next === 'paper') return true
  return window.confirm(
    'Switch to live trading?\n\nOrders will be sent to Angel One and executed with real money.',
  )
}

export function Header() {
  const location = useLocation()
  const { theme, toggleTheme, tradeMode, setTradeMode, setCommandOpen, toggleMobileMenu } = useAppStore()
  const connected = useLiveStore((s) => s.connected)
  const [clock, setClock] = useState(istNow())
  const session = marketSession()

  useEffect(() => {
    const id = setInterval(() => setClock(istNow()), 15000)
    return () => clearInterval(id)
  }, [])

  const toggleMode = () => {
    const next = tradeMode === 'paper' ? 'live' : 'paper'
    if (confirmModeSwitch(next)) setTradeMode(next)
  }

  return (
    <header className="shell-header sticky top-0 z-30" style={{ background: 'var(--header)' }}>
      <div className="mx-auto flex h-12 max-w-[1600px] items-center gap-2 px-3 sm:h-14 sm:gap-3 sm:px-5">
        <Button
          variant="ghost"
          className="!px-2 md:hidden shrink-0"
          onClick={toggleMobileMenu}
          aria-label="Open menu"
        >
          <Menu size={20} strokeWidth={1.75} />
        </Button>

        <div className="min-w-0 shrink-0">
          <div className="ty-headline truncate">
            <span className="md:hidden">TRADER</span>
            <span className="hidden md:inline">{titleFor(location.pathname)}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setCommandOpen(true)}
          className="search-pill ml-auto flex min-w-0 flex-1 items-center gap-2 px-4 py-2 text-left sm:max-w-sm md:ml-4"
          style={{ color: 'var(--text-soft)' }}
          aria-label="Search stocks and pages"
        >
          <Search size={16} strokeWidth={1.75} />
          <span className="truncate text-[15px]">Search</span>
          <kbd className="ml-auto hidden rounded-md px-1.5 text-[11px] lg:inline" style={{ background: 'var(--surface)' }}>
            Ctrl K
          </kbd>
        </button>

        <div className="ml-auto hidden items-center gap-2 lg:flex">
          <Chip tone={session.open ? 'ok' : 'default'}>{session.label}</Chip>
          <span className="ty-caption whitespace-nowrap" style={{ color: 'var(--text-soft)' }}>
            {clock} IST
          </span>
        </div>

        <button
          type="button"
          className={tradeMode === 'live' ? 'chip chip-danger shrink-0' : 'chip shrink-0'}
          onClick={toggleMode}
          title={tradeMode === 'paper' ? 'Paper trading: orders are simulated' : 'Live trading: orders use real money'}
        >
          {tradeMode === 'paper' ? 'Paper' : 'Live'}
        </button>

        <AlertBell />

        <span
          className="hidden sm:inline-flex"
          title={connected ? 'Angel One session is active on this device' : 'Sign in under Connect / onboarding to load your portfolio'}
        >
          <Chip tone={connected ? 'ok' : 'default'}>
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ background: connected ? 'var(--buy)' : 'var(--text-soft)' }}
            />
            {connected ? 'Angel One' : 'Not connected'}
          </Chip>
        </span>

        <Button
          variant="ghost"
          className="!px-2 shrink-0"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light appearance' : 'Switch to dark appearance'}
        >
          {theme === 'dark' ? <Sun size={18} strokeWidth={1.75} /> : <Moon size={18} strokeWidth={1.75} />}
        </Button>
      </div>
    </header>
  )
}
