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
        className="absolute inset-0 bg-black/60 backdrop-blur-[2px]"
        onClick={() => setMobileMenuOpen(false)}
      />
      <aside
        className="absolute inset-y-0 left-0 flex w-[min(88vw,340px)] flex-col shadow-2xl"
        style={{
          background: 'var(--sidebar)',
          borderRight: '1px solid var(--border)',
          backdropFilter: 'blur(20px)',
        }}
      >
        <div className="flex h-[58px] items-center justify-between border-b px-4" style={{ borderColor: 'var(--border)' }}>
          <div className="flex items-center gap-2.5 font-bold">
            <span className="brand-mark inline-flex h-9 w-9 items-center justify-center rounded-xl text-xs text-white">
              TR
            </span>
            <div>
              <div className="tracking-[0.08em]">TRADER</div>
              <div className="text-[10px] font-medium uppercase tracking-[0.14em]" style={{ color: 'var(--text-soft)' }}>
                Mobile desk
              </div>
            </div>
          </div>
          <Button variant="ghost" className="!px-2" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
            <X size={20} />
          </Button>
        </div>

        <div className="flex items-center gap-2 border-b p-3" style={{ borderColor: 'var(--border)' }}>
          <Chip tone={connected ? 'ok' : 'danger'}>{connected ? 'Angel live' : 'Offline'}</Chip>
          <Button className="flex-1 !text-xs" onClick={() => setTradeMode(tradeMode === 'paper' ? 'live' : 'paper')}>
            {tradeMode === 'paper' ? 'PAPER' : 'LIVE'}
          </Button>
          <Button className="flex-1 !text-xs" onClick={toggleTheme}>
            {theme === 'dark' ? 'Light' : 'Dark'}
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto px-2.5 py-3">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              end={to === '/'}
              onClick={() => setMobileMenuOpen(false)}
              className={({ isActive }) =>
                clsx(
                  'nav-link mb-1 flex items-center gap-3 rounded-2xl px-3 py-3 text-sm font-medium',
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
