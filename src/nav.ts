import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  Briefcase,
  CandlestickChart,
  ClipboardList,
  Home,
  Newspaper,
  Settings,
  ShoppingCart,
  Sparkles,
  Star,
  Wallet,
} from 'lucide-react'

export type NavItem = { to: string; label: string; icon: LucideIcon }

export type NavGroup = { label: string; items: NavItem[] }

export const navGroups: NavGroup[] = [
  {
    label: 'Market',
    items: [
      { to: '/', label: 'Overview', icon: Home },
      { to: '/markets', label: 'Markets', icon: CandlestickChart },
      { to: '/watchlists', label: 'Watchlist', icon: Star },
      { to: '/trade', label: 'Trade', icon: ShoppingCart },
    ],
  },
  {
    label: 'Portfolio',
    items: [
      { to: '/positions', label: 'Positions', icon: Briefcase },
      { to: '/holdings', label: 'Holdings', icon: Wallet },
      { to: '/orders', label: 'Orders', icon: ClipboardList },
    ],
  },
  {
    label: 'Research',
    items: [
      { to: '/news', label: 'News', icon: Newspaper },
      { to: '/intelligence', label: 'Insights', icon: Sparkles },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/alerts', label: 'Status', icon: Activity },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
]

export const navItems: NavItem[] = navGroups.flatMap((g) => g.items)

export const pageTitles: Record<string, string> = {
  ...Object.fromEntries(navItems.map((i) => [i.to, i.label])),
  '/onboarding': 'Get started',
}

export const mobileTabs: NavItem[] = [
  { to: '/', label: 'Overview', icon: Home },
  { to: '/markets', label: 'Markets', icon: CandlestickChart },
  { to: '/trade', label: 'Trade', icon: ShoppingCart },
  { to: '/news', label: 'News', icon: Newspaper },
  { to: '/positions', label: 'Portfolio', icon: Briefcase },
]
