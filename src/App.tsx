import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppShell } from '@/components/AppShell'
import { Home } from '@/pages/Home'
import { Markets } from '@/pages/Markets'
import { Trade } from '@/pages/Trade'
import { News } from '@/pages/News'
import { Intelligence } from '@/pages/Intelligence'
import { Alerts } from '@/pages/Alerts'
import { Onboarding } from '@/pages/Onboarding'
import { Settings } from '@/pages/Settings'
import {
  HoldingsPage,
  OrdersPage,
  Placeholder,
  PositionsPage,
  WatchlistsPage,
} from '@/pages/SimpleTables'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/" element={<Home />} />
          <Route path="/markets" element={<Markets />} />
          <Route path="/watchlists" element={<WatchlistsPage />} />
          <Route path="/trade" element={<Trade />} />
          <Route path="/positions" element={<PositionsPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/holdings" element={<HoldingsPage />} />
          <Route
            path="/analytics"
            element={<Placeholder title="Analytics" blurb="Expectancy, R-multiples, fee-aware P&L — wired next to journal tables." />}
          />
          <Route
            path="/strategies"
            element={<Placeholder title="Strategies" blurb="Playbook library: breakout, news-impulse, expiry fade." />}
          />
          <Route path="/alerts" element={<Alerts />} />
          <Route path="/news" element={<News />} />
          <Route path="/intelligence" element={<Intelligence />} />
          <Route
            path="/layout"
            element={<Placeholder title="Layout" blurb="Drag-reorder widgets and save workspace layouts to Supabase." />}
          />
          <Route path="/settings" element={<Settings />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
