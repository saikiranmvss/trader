import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import { mobileTabs } from '@/nav'

export function MobileNav() {
  return (
    <nav
      aria-label="Tabs"
      className="mobile-tabbar md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)]"
      style={{ background: 'var(--header)', borderColor: 'var(--border)' }}
    >
      {mobileTabs.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            clsx(
              'flex flex-col items-center justify-center gap-1 py-2 min-h-[54px] text-[10px] font-medium',
              isActive ? 'text-[var(--accent)]' : 'text-[var(--text-soft)]',
            )
          }
        >
          <Icon size={20} strokeWidth={1.75} />
          <span>{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
