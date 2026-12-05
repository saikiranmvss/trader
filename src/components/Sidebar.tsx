import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import { navItems } from '@/nav'

export function Sidebar() {
  return (
    <aside
      className="shell-sidebar hidden md:flex w-[84px] xl:w-[240px] shrink-0 flex-col"
      style={{ background: 'var(--sidebar)' }}
    >
      <div className="flex h-14 items-center gap-3 px-4 xl:px-5">
        <span className="brand-mark inline-flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-semibold">
          Tr
        </span>
        <div className="hidden xl:block">
          <div className="text-[15px] font-semibold tracking-tight">TRADER</div>
        </div>
      </div>

      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2.5 pb-6 xl:px-3">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              clsx(
                'nav-link flex items-center gap-3 px-3 py-2.5 text-[14px] font-medium transition',
                isActive ? 'text-[var(--text)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]',
              )
            }
            style={({ isActive }) =>
              isActive
                ? {
                    background: 'var(--surface-2)',
                  }
                : undefined
            }
          >
            <Icon size={18} strokeWidth={1.75} />
            <span className="hidden xl:inline">{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
