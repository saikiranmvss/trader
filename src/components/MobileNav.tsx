import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import { mobileTabs } from '@/nav'

export function MobileNav() {
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t pb-[env(safe-area-inset-bottom)]"
      style={{ background: 'var(--header)', borderColor: 'var(--border)' }}
    >
      {mobileTabs.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            clsx(
              'flex flex-col items-center justify-center gap-0.5 py-2.5 text-[10px] font-semibold min-h-[56px]',
              isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]',
            )
          }
        >
          <Icon size={20} />
          <span className="leading-none">{label}</span>
        </NavLink>
      ))}
    </nav>
  )
}
