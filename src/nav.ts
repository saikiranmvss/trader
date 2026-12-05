import type { LucideIcon } from 'lucide-react'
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

export type NavItem = { to: string; label: string; icon: LucideIcon }

export const navItems: NavItem[] = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/markets', label: 'Markets', icon: CandlestickChart },
  { to: '/watchlists', label: 'Watchlists', icon: Star },
  { to: '/trade', label: 'Trade', icon: ShoppingCart },
  { to: '/positions', label: 'Positions', icon: Briefcase },
  { to: '/orders', label: 'Orders', icon: ClipboardList },
  { to: '/holdings', label: 'Holdings', icon: Wallet },
  { to: '/news', label: 'News', icon: Newspaper },
  { to: '/intelligence', label: 'Intelligence', icon: Brain },
  { to: '/alerts', label: 'Alerts', icon: Bell },
  { to: '/analytics', label: 'Analytics', icon: LineChart },
  { to: '/strategies', label: 'Strategies', icon: Target },
  { to: '/layout', label: 'Layout', icon: LayoutGrid },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/onboarding', label: 'Reconnect Angel', icon: ShoppingCart },
]

export const mobileTabs: NavItem[] = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/markets', label: 'Markets', icon: CandlestickChart },
  { to: '/trade', label: 'Trade', icon: ShoppingCart },
  { to: '/news', label: 'News', icon: Newspaper },
  { to: '/positions', label: 'Positions', icon: Briefcase },
]
