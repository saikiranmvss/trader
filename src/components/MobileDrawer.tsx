import { NavLink } from 'react-router-dom'
import { X } from 'lucide-react'
import clsx from 'clsx'
import { navItems } from '@/nav'
import { useAppStore } from '@/store/appStore'
import { Button } from './ui'

export function MobileDrawer() {
  const { mobileMenuOpen, setMobileMenuOpen, theme, toggleTheme, tradeMode, setTradeMode } = useAppStore()

  if (!mobileMenuOpen) return null

  return (
    <div className="md:hidden fixed inset-0 z-[60]">
      <button
        type="button"
        aria-label="Close menu overlay"
        className="absolute inset-0 bg-black/55"
        onClick={() => setMobileMenuOpen(false)}
      />
      <aside
        className="absolute inset-y-0 left-0 flex w-[min(86vw,320px)] flex-col shadow-2xl"
        style={{ background: 'var(--sidebar)', borderRight: '1px solid var(--border)' }}
      >
        <div className="flex h-14 items-center justify-between border-b px-4" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2 font-bold">
            <span
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-xs text-white"
              style={{ background: 'var(--accent)' }}
            >
              TR
            </span>
            TRADER
          </div>
          <Button variant="ghost" className="!px-2" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
            <X size={20} />
          </Button>
        </div>

        <div className="flex gap-2 border-b p-3" style={{ borderColor: 'var(--border)' }}>
          <Button
            className="flex-1 !text-xs"
            onClick={() => setTradeMode(tradeMode === 'paper' ? 'live' : 'paper')}
          >
            {tradeMode === 'paper' ? 'PAPER' : 'LIVE'}
          </Button>
          <Button className="flex-1 !text-xs" onClick={toggleTheme}>
            {theme === 'dark' ? 'Light' : 'Dark'}
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2 py-2">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                clsx(
                  'mb-0.5 flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium',
                  isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]',
                )
              }
              style={({ isActive }) =>
                isActive
                  ? { background: 'var(--accent-bg)', boxShadow: 'inset 3px 0 0 var(--accent)' }
                  : undefined
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </div>
  )
}
