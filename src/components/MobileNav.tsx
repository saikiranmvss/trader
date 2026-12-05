import { Briefcase, ClipboardList, Home, ShoppingCart, Star } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import clsx from 'clsx'

const tabs = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/watchlists', label: 'Watchlists', icon: Star },
  { to: '/trade', label: 'Trade', icon: ShoppingCart },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
  { to: '/positions', label: 'Positions', icon: Briefcase },
]

export function MobileNav() {
  return (
    <nav
      className="md:hidden fixed bottom-0 inset-x-0 z-40 grid grid-cols-5 border-t"
      style={{ background: 'var(--header)', borderColor: 'var(--border)' }}
    >
      {tabs.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          end={to === '/'}
          className={({ isActive }) =>
            clsx(
              'flex flex-col items-center gap-1 py-2 text-[10px] font-semibold',
              isActive ? 'text-[var(--accent)]' : 'text-[var(--text-muted)]',
            )
          }
        >
          <Icon size={18} />
          {label}
        </NavLink>
      ))}
    </nav>
  )
}
