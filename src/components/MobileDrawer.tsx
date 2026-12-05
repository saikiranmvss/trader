import { NavLink } from 'react-router-dom'
import { X } from 'lucide-react'
import clsx from 'clsx'
import { navItems } from '@/nav'
import { useAppStore } from '@/store/appStore'
import { Button, Chip } from './ui'
import { useLiveStore } from '@/store/liveStore'

export function MobileDrawer() {
  const { mobileMenuOpen, setMobileMenuOpen, theme, toggleTheme, tradeMode, setTradeMode } = useAppStore()
  const connected = useLiveStore((s) => s.connected)

  if (!mobileMenuOpen) return null

  return (
    <div className="md:hidden fixed inset-0 z-[60]">
      <button
        type="button"
        aria-label="Close menu overlay"
        className="absolute inset-0 bg-black/40"
        onClick={() => setMobileMenuOpen(false)}
      />
      <aside
        className="absolute inset-y-0 left-0 flex w-[min(86vw,340px)] flex-col"
        style={{
          background: 'var(--sidebar)',
          backdropFilter: 'saturate(180%) blur(20px)',
          borderRight: '1px solid var(--border)',
        }}
      >
        <div className="flex h-14 items-center justify-between px-4" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-center gap-3">
            <span className="brand-mark inline-flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-semibold">
              Tr
            </span>
            <span className="text-[17px] font-semibold tracking-tight">TRADER</span>
          </div>
          <Button variant="ghost" className="!px-2" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
            <X size={20} strokeWidth={1.75} />
          </Button>
        </div>

        <div className="flex items-center gap-2 px-4 py-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <Chip tone={connected ? 'ok' : 'danger'}>{connected ? 'Connected' : 'Offline'}</Chip>
          <button type="button" className="chip" onClick={() => setTradeMode(tradeMode === 'paper' ? 'live' : 'paper')}>
            {tradeMode === 'paper' ? 'Paper' : 'Live'}
          </button>
          <button type="button" className="chip" onClick={toggleTheme}>
            {theme === 'dark' ? 'Light' : 'Dark'}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-3">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                clsx(
                  'nav-link mb-0.5 flex items-center gap-3 px-3 py-3 text-[15px] font-medium',
                  isActive ? 'text-[var(--text)]' : 'text-[var(--text-muted)]',
                )
              }
              style={({ isActive }) =>
                isActive ? { background: 'var(--surface-2)' } : undefined
              }
            >
              <Icon size={18} strokeWidth={1.75} />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </div>
  )
}
