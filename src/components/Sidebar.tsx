import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import { navItems } from '@/nav'

export function Sidebar() {
  return (
    <aside
      className="hidden md:flex w-[88px] xl:w-[200px] shrink-0 flex-col border-r"
      style={{ background: 'var(--sidebar)', borderColor: 'var(--border)' }}
    >
      <div className="flex h-14 items-center gap-2 px-4 font-bold tracking-wide">
        <span
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white text-xs"
          style={{ background: 'var(--accent)' }}
        >
          TR
        </span>
        <span className="hidden xl:inline">TRADER</span>
      </div>
      <nav className="flex-1 space-y-0.5 overflow-y-auto px-2 pb-3">
        {navItems.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              clsx(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition',
                isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]',
              )
            }
            style={({ isActive }) =>
              isActive
                ? {
                    background: 'var(--accent-bg)',
                    boxShadow: 'inset 3px 0 0 var(--accent)',
                  }
                : undefined
            }
          >
            <Icon size={18} />
            <span className="hidden xl:inline">{label}</span>
          </NavLink>
        ))}
      </nav>
    </aside>
  )
}
