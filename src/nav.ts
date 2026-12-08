import type { LucideIcon } from 'lucide-react'
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Briefcase,
  Calculator,
  CalendarClock,
  CandlestickChart,
  ClipboardList,
  Crosshair,
  Grid3x3,
  Home,
  Layers,
  List,
  ClipboardCheck,
  Newspaper,
  PieChart,
  Settings,
  Shield,
  ShoppingCart,
  Sparkles,
  Star,
  Target,
  TrendingUp,
  UserRound,
  Wallet,
} from 'lucide-react'

export type NavItem = { to: string; label: string; icon: LucideIcon; adminOnly?: boolean }

export type NavGroup = { label: string; items: NavItem[] }

export const navGroups: NavGroup[] = [
  {
    label: 'Market',
    items: [
      { to: '/', label: 'Overview', icon: Home },
      { to: '/markets', label: 'Indices', icon: CandlestickChart },
      { to: '/stocks', label: 'All stocks', icon: List },
      { to: '/movers', label: 'Top movers', icon: TrendingUp },
      { to: '/scanners', label: 'Scanners', icon: Crosshair },
      { to: '/sectors', label: 'Sectors', icon: Grid3x3 },
      { to: '/derivatives', label: 'F&O', icon: Layers },
    ],
  },
  {
    label: 'Trade',
    items: [
      { to: '/trade', label: 'Trade', icon: ShoppingCart },
      { to: '/watchlists', label: 'Watchlists', icon: Star },
      { to: '/orders', label: 'Orders', icon: ClipboardList },
      { to: '/gtt', label: 'GTT orders', icon: Target },
      { to: '/alerts', label: 'Price alerts', icon: Bell },
    ],
  },
  {
    label: 'Portfolio',
    items: [
      { to: '/positions', label: 'Positions', icon: Briefcase },
      { to: '/holdings', label: 'Holdings', icon: PieChart },
      { to: '/funds', label: 'Funds', icon: Wallet },
      { to: '/journal', label: 'Journal', icon: BookOpen },
      { to: '/analytics', label: 'Analytics', icon: BarChart3 },
    ],
  },
  {
    label: 'Research',
    items: [
      { to: '/playbook', label: 'Playbook', icon: ClipboardCheck },
      { to: '/news', label: 'News', icon: Newspaper },
      { to: '/forecast', label: 'Forecasts', icon: CalendarClock },
      { to: '/intelligence', label: 'Insights', icon: Sparkles },
      { to: '/tools', label: 'Calculators', icon: Calculator },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/status', label: 'Status', icon: Activity },
      { to: '/account', label: 'Account', icon: UserRound },
      { to: '/admin', label: 'Admin', icon: Shield, adminOnly: true },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
]

export const navItems: NavItem[] = navGroups.flatMap((g) => g.items)

export const pageTitles: Record<string, string> = {
  ...Object.fromEntries(navItems.map((i) => [i.to, i.label])),
  '/onboarding': 'Get started',
  '/auth': 'Account',
}

export function navGroupsFor(isAdmin: boolean): NavGroup[] {
  return navGroups
    .map((g) => ({
      ...g,
      items: g.items.filter((i) => !i.adminOnly || isAdmin),
    }))
    .filter((g) => g.items.length > 0)
}

export function titleFor(path: string) {
  if (path.startsWith('/stock/')) return decodeURIComponent(path.slice(7))
  return pageTitles[path] ?? 'TRADER'
}

export const mobileTabs: NavItem[] = [
  { to: '/', label: 'Overview', icon: Home },
  { to: '/movers', label: 'Movers', icon: TrendingUp },
  { to: '/trade', label: 'Trade', icon: ShoppingCart },
  { to: '/watchlists', label: 'Watchlist', icon: Star },
  { to: '/positions', label: 'Portfolio', icon: Briefcase },
]
