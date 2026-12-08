import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import { navGroupsFor } from '@/nav'
import { useAuthStore } from '@/store/authStore'

export function Sidebar() {
  const isAdmin = useAuthStore((s) => s.isAdmin)
  const groups = navGroupsFor(isAdmin)

  return (
    <aside
      className="shell-sidebar hidden md:flex w-[76px] xl:w-[232px] shrink-0 flex-col"
      style={{ background: 'var(--sidebar)' }}
    >
      <div className="flex h-14 items-center gap-3 px-4 xl:px-5">
        <span className="brand-mark inline-flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-semibold">
          Tr
        </span>
        <div className="ty-headline hidden xl:block">TRADER</div>
      </div>

      <nav className="flex-1 overflow-y-auto px-2.5 pb-6 xl:px-3" aria-label="Main">
        {groups.map((group) => (
          <div key={group.label} className="mt-4 first:mt-1">
            <div
              className="hidden px-3 pb-1.5 text-[12px] font-medium xl:block"
              style={{ color: 'var(--text-soft)' }}
            >
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={to === '/'}
                  title={label}
                  className={({ isActive }) =>
                    clsx(
                      'nav-link flex items-center justify-center gap-3 px-3 py-2 transition xl:justify-start',
                      isActive
                        ? 'font-medium text-[var(--text)]'
                        : 'text-[var(--text-muted)] hover:bg-[var(--surface-2)]',
                    )
                  }
                  style={({ isActive }) => (isActive ? { background: 'var(--surface-2)' } : undefined)}
                >
                  <Icon size={18} strokeWidth={1.75} />
                  <span className="hidden xl:inline">{label}</span>
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
    </aside>
  )
}
