import { NavLink } from 'react-router-dom'
import clsx from 'clsx'
import { mobileTabs } from '@/nav'

export function MobileNav() {
  return (
    <nav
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
              'relative flex flex-col items-center justify-center gap-1 py-2.5 text-[10px] font-semibold min-h-[58px] tracking-wide',
              isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]',
            )
          }
        >
          {({ isActive }) => (
            <>
              {isActive && (
                <span
                  className="absolute top-1 h-1 w-8 rounded-full"
                  style={{ background: 'linear-gradient(90deg, var(--accent), var(--accent-strong))' }}
                />
              )}
              <Icon size={20} strokeWidth={isActive ? 2.4 : 2} />
              <span className="leading-none">{label}</span>
            </>
          )}
        </NavLink>
      ))}
    </nav>
  )
}
