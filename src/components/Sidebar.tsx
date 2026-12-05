import { NavLink } from 'react-router-dom'
import {
  Bell,
  Brain,
  Briefcase,
  CandlestickChart,
  ClipboardList,
  Home,
  LayoutGrid,
  LineChart,
  Newspaper,
  Settings,
  ShoppingCart,
  Star,
  Target,
  Wallet,
} from 'lucide-react'
import clsx from 'clsx'

const items = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/markets', label: 'Markets', icon: CandlestickChart },
  { to: '/watchlists', label: 'Watchlists', icon: Star },
  { to: '/trade', label: 'Trade', icon: ShoppingCart },
  { to: '/positions', label: 'Positions', icon: Briefcase },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
  { to: '/holdings', label: 'Holdings', icon: Wallet },
  { to: '/analytics', label: 'Analytics', icon: LineChart },
  { to: '/strategies', label: 'Strategies', icon: Target },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/news', label: 'News', icon: Newspaper },
  { to: '/intelligence', label: 'Intelligence', icon: Brain },
  { to: '/layout', label: 'Layout', icon: LayoutGrid },
]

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
      <nav className="flex-1 space-y-0.5 px-2 pb-3">
        {items.map(({ to, label, icon: Icon }) => (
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
      <div className="border-t p-2" style={{ borderColor: 'var(--border)' }}>
        <NavLink
          to="/settings"
          className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-[var(--text-muted)] hover:bg-[var(--surface-2)]"
        >
          <Settings size={18} />
          <span className="hidden xl:inline">Settings</span>
        </NavLink>
      </div>
    </aside>
  )
}
