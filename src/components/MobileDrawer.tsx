import { NavLink } from 'react-router-dom'
import { X } from 'lucide-react'
import clsx from 'clsx'
import { navGroupsFor } from '@/nav'
import { useAppStore } from '@/store/appStore'
import { useAuthStore } from '@/store/authStore'
import { useLiveStore } from '@/store/liveStore'
import { confirmModeSwitch } from './Header'
import { Button, Segmented } from './ui'

export function MobileDrawer() {
  const { mobileMenuOpen, setMobileMenuOpen, theme, setTheme, tradeMode, setTradeMode } = useAppStore()
  const isAdmin = useAuthStore((s) => s.isAdmin)
  const connected = useLiveStore((s) => s.connected)
  const groups = navGroupsFor(isAdmin)

  if (!mobileMenuOpen) return null

  return (
    <div className="md:hidden fixed inset-0 z-[60]">
      <button
        type="button"
        aria-label="Close menu"
        className="absolute inset-0 bg-black/40"
        onClick={() => setMobileMenuOpen(false)}
      />
      <aside
        className="absolute inset-y-0 left-0 flex w-[min(86vw,340px)] flex-col"
        style={{
          background: 'var(--bg-elevated)',
          borderRight: '1px solid var(--border)',
        }}
      >
        <div className="flex h-14 items-center justify-between px-4" style={{ borderBottom: '1px solid var(--border)' }}>
          <div className="flex items-center gap-3">
            <span className="brand-mark inline-flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-semibold">
              Tr
            </span>
            <div>
              <div className="ty-headline">TRADER</div>
              <div className="ty-caption" style={{ color: connected ? 'var(--buy)' : 'var(--text-soft)' }}>
                {connected ? 'Angel One connected' : 'Angel One not connected'}
              </div>
            </div>
          </div>
          <Button variant="ghost" className="!px-2" onClick={() => setMobileMenuOpen(false)} aria-label="Close menu">
            <X size={20} strokeWidth={1.75} />
          </Button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-2" aria-label="Main">
          {groups.map((group) => (
            <div key={group.label} className="mt-3">
              <div className="px-3 pb-1 text-[12px] font-medium" style={{ color: 'var(--text-soft)' }}>
                {group.label}
              </div>
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    clsx(
                      'nav-link mb-0.5 flex items-center gap-3 px-3 py-2.5',
                      isActive ? 'font-medium text-[var(--text)]' : 'text-[var(--text-muted)]',
                    )
                  }
                  style={({ isActive }) => (isActive ? { background: 'var(--surface-2)' } : undefined)}
                >
                  <Icon size={18} strokeWidth={1.75} />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="space-y-3 px-4 py-4" style={{ borderTop: '1px solid var(--border)' }}>
          <div className="flex items-center justify-between gap-3">
            <span className="ty-footnote" style={{ color: 'var(--text-muted)' }}>
              Order mode
            </span>
            <Segmented
              value={tradeMode}
              onChange={(v) => confirmModeSwitch(v) && setTradeMode(v)}
              options={[
                { id: 'paper', label: 'Paper' },
                { id: 'live', label: 'Live' },
              ]}
            />
          </div>
          <div className="flex items-center justify-between gap-3">
            <span className="ty-footnote" style={{ color: 'var(--text-muted)' }}>
              Appearance
            </span>
            <Segmented
              value={theme}
              onChange={setTheme}
              options={[
                { id: 'light', label: 'Light' },
                { id: 'dark', label: 'Dark' },
              ]}
            />
          </div>
        </div>
      </aside>
    </div>
  )
}
