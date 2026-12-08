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
import { HoldingsPage, OrdersPage, PositionsPage } from '@/pages/SimpleTables'
import { WatchlistsPage } from '@/pages/Watchlists'
import { StockPage } from '@/pages/Stock'
import { StocksPage } from '@/pages/Stocks'
import { MoversPage } from '@/pages/Movers'
import { SectorsPage } from '@/pages/Sectors'
import { DerivativesPage } from '@/pages/Derivatives'
import { GttPage } from '@/pages/Gtt'
import { FundsPage } from '@/pages/Funds'
import { PriceAlertsPage } from '@/pages/PriceAlerts'
import { JournalPage } from '@/pages/Journal'
import { AnalyticsPage } from '@/pages/Analytics'
import { ToolsPage } from '@/pages/Tools'
import { ForecastPage } from '@/pages/Forecast'
import { ScannersPage } from '@/pages/Scanners'
import { Auth } from '@/pages/Auth'
import { AccountPage } from '@/pages/Account'
import { AdminPage } from '@/pages/Admin'
import { PlaybookPage } from '@/pages/Playbook'

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppShell />}>
          <Route path="/auth" element={<Auth />} />
          <Route path="/account" element={<AccountPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="/playbook" element={<PlaybookPage />} />
          <Route path="/" element={<Home />} />
          <Route path="/markets" element={<Markets />} />
          <Route path="/stocks" element={<StocksPage />} />
          <Route path="/stock/:symbol" element={<StockPage />} />
          <Route path="/movers" element={<MoversPage />} />
          <Route path="/scanners" element={<ScannersPage />} />
          <Route path="/sectors" element={<SectorsPage />} />
          <Route path="/derivatives" element={<DerivativesPage />} />
          <Route path="/watchlists" element={<WatchlistsPage />} />
          <Route path="/trade" element={<Trade />} />
          <Route path="/positions" element={<PositionsPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/gtt" element={<GttPage />} />
          <Route path="/holdings" element={<HoldingsPage />} />
          <Route path="/funds" element={<FundsPage />} />
          <Route path="/alerts" element={<PriceAlertsPage />} />
          <Route path="/journal" element={<JournalPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/tools" element={<ToolsPage />} />
          <Route path="/news" element={<News />} />
          <Route path="/intelligence" element={<Intelligence />} />
          <Route path="/forecast" element={<ForecastPage />} />
          <Route path="/status" element={<Alerts />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/onboarding" element={<Onboarding />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  )
}
