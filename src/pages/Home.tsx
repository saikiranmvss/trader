import { ChevronRight } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { IndexStrip } from '@/components/IndexStrip'
import { ConnectNotice, ErrorNotice, RefreshButton } from '@/components/PageBits'
import { Button, Card, Change, Chip, EmptyState, ListRow, PageHeader, StatCard } from '@/components/ui'
import { impactLabel, inr, money, signedMoney, timeAgo, toNum } from '@/lib/format'
import { bySymbol } from '@/lib/instruments'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'

function greeting() {
  const h = Number(
    new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false }),
  )
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function ViewAll({ to }: { to: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-0.5 text-[14px]" style={{ color: 'var(--accent)' }}>
      View all <ChevronRight size={14} />
    </Link>
  )
}

export function Home() {
  const navigate = useNavigate()
  const { risk, setSelectedSymbol } = useAppStore()
  const { quotes, news, positions, holdings, rms } = useLiveStore()

  const dayPnl = positions.reduce((s: number, p: any) => s + (toNum(p.pnl) || toNum(p.unrealised) || 0), 0)
  const openPositions = positions.filter((p: any) => toNum(p.netqty) !== 0).length
  const holdingsValue = holdings.reduce(
    (s: number, h: any) => s + (toNum(h.ltp) || 0) * (toNum(h.quantity) || 0),
    0,
  )
  const holdingsPnl = holdings.reduce((s: number, h: any) => s + (toNum(h.profitandloss) || 0), 0)

  return (
    <div className="space-y-5">
      <PageHeader
        title={greeting()}
        subtitle="Here's how the market and your portfolio look today."
        actions={<RefreshButton />}
      />

      <ConnectNotice />
      <ErrorNotice />

      <IndexStrip />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label="Today's P&L"
          value={positions.length ? signedMoney(dayPnl, 0) : '—'}
          tone={dayPnl > 0 ? 'up' : dayPnl < 0 ? 'down' : undefined}
          foot="From open and closed positions"
        />
        <StatCard
          label="Available funds"
          value={rms ? money(rms.availablecash ?? rms.net, 0) : '—'}
          foot="Cash available to trade"
        />
        <StatCard
          label="Holdings value"
          value={holdings.length ? money(holdingsValue, 0) : '—'}
          foot={holdings.length ? `${signedMoney(holdingsPnl, 0)} overall` : 'No holdings yet'}
        />
        <StatCard label="Open positions" value={String(openPositions)} foot={`Limit: ${risk.maxPositions}`} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card title="Watchlist" action={<ViewAll to="/watchlists" />} bodyClassName="!py-1">
          {quotes.length ? (
            quotes.slice(0, 8).map((q) => (
              <button
                key={q.symbol}
                type="button"
                className="list-row w-full text-left"
                onClick={() => {
                  setSelectedSymbol(q.symbol)
                  navigate('/markets')
                }}
              >
                <div className="min-w-0">
                  <div className="list-row-label font-medium">{q.symbol}</div>
                  <div className="list-row-desc truncate">{bySymbol(q.symbol)?.name}</div>
                </div>
                <div className="text-right">
                  <div className="mono text-[15px]">{inr(q.ltp)}</div>
                  <div className="text-[13px]">
                    <Change pctValue={q.changePct} />
                  </div>
                </div>
              </button>
            ))
          ) : (
            <EmptyState title="No prices yet" description="Live prices appear once Angel One is connected." />
          )}
        </Card>

        <Card title="Top stories" action={<ViewAll to="/news" />} bodyClassName="!py-1">
          {news.length ? (
            news.slice(0, 5).map((n) => {
              const im = impactLabel(n.impact)
              return (
                <Link key={n.id} to="/news" className="list-row block">
                  <div className="min-w-0">
                    <div className="list-row-label line-clamp-2 font-medium">{n.headline}</div>
                    <div className="list-row-desc">
                      {n.source} · {timeAgo(n.time)}
                    </div>
                  </div>
                  <Chip tone={im.tone}>{im.label}</Chip>
                </Link>
              )
            })
          ) : (
            <EmptyState title="Loading headlines" description="Fetching the latest market news." />
          )}
        </Card>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card title="Quick actions">
          <div className="grid grid-cols-2 gap-2">
            <Button variant="buy" onClick={() => navigate('/trade?side=BUY')}>
              Buy
            </Button>
            <Button variant="sell" onClick={() => navigate('/trade?side=SELL')}>
              Sell
            </Button>
            <Button onClick={() => navigate('/positions')}>Positions</Button>
            <Button onClick={() => navigate('/orders')}>Orders</Button>
          </div>
        </Card>

        <Card
          title="Risk limits"
          action={
            <Link to="/settings" className="text-[14px]" style={{ color: 'var(--accent)' }}>
              Edit
            </Link>
          }
          bodyClassName="!py-1"
        >
          <ListRow label="Daily loss limit">{money(risk.maxDailyLoss, 0)}</ListRow>
          <ListRow label="Risk per trade">{risk.maxRiskPct}% of daily limit</ListRow>
          <ListRow label="Stop-loss">{risk.strictStopLoss ? 'Required' : 'Optional'}</ListRow>
          <ListRow label="New orders">{risk.killSwitch ? 'Paused' : 'Allowed'}</ListRow>
        </Card>
      </div>
    </div>
  )
}
