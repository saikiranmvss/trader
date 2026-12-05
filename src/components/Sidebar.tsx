import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import { navItems } from '@/nav'

export function Sidebar() {
  return (
    <aside
      className="shell-sidebar hidden md:flex w-[92px] xl:w-[220px] shrink-0 flex-col"
      style={{ background: 'var(--sidebar)' }}
    >
      <div className="flex h-[58px] items-center gap-3 px-4">
        <span className="brand-mark inline-flex h-9 w-9 items-center justify-center rounded-xl text-xs font-bold text-white">
          TR
        </span>
        <div className="hidden xl:block">
          <div className="text-sm font-bold tracking-[0.08em]">TRADER</div>
          <div className="text-[10px] uppercase tracking-[0.16em]" style={{ color: 'var(--text-soft)' }}>
            Pro desk
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-2.5 pb-4">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              clsx(
                'nav-link flex items-center gap-3 rounded-2xl px-3 py-2.5 text-sm font-medium transition',
                isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]',
              )
            }
            style={({ isActive }) =>
              isActive
                ? {
                    background: 'var(--accent-bg)',
                    boxShadow: 'inset 3px 0 0 var(--accent), 0 8px 18px rgba(0,0,0,0.08)',
                  }
                : undefined
            }
          >
            <Icon size={18} strokeWidth={2.1} />
            <span className="hidden xl:inline tracking-wide">{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
