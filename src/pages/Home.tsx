import { Link } from 'react-router-dom'
import { IndexStrip } from '@/components/IndexStrip'
import { Button, Card, Chip } from '@/components/ui'
import { newsRiver, positions } from '@/data/mock'
import { signed } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import clsx from 'clsx'

export function Home() {
  const { tradeMode, angelConnected, risk, quotes } = useAppStore()
  const dayPnl = positions.reduce((s, p) => s + p.mtm, 0)

  return (
    <div className="space-y-3">
      <IndexStrip />
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Day P&L">
          <div className={clsx('mono text-3xl font-bold', dayPnl >= 0 ? 'up' : 'down')}>{signed(dayPnl, 0)}</div>
          <div className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>From open positions (demo)</div>
        </Card>
        <Card title="Mode">
          <Chip tone={tradeMode === 'paper' ? 'accent' : 'danger'}>{tradeMode.toUpperCase()}</Chip>
          <div className="mt-3 text-sm" style={{ color: 'var(--text-muted)' }}>
            Angel: {angelConnected ? 'Connected' : 'Not connected'}
          </div>
        </Card>
        <Card title="Risk Guard">
          <div className="text-sm">Max loss ₹{risk.maxDailyLoss.toLocaleString('en-IN')}</div>
          <div className="text-sm">Risk/trade {risk.maxRiskPct}%</div>
          <div className="mt-2"><Chip tone={risk.killSwitch ? 'danger' : 'ok'}>{risk.killSwitch ? 'Paused' : 'Armed for entries'}</Chip></div>
        </Card>
        <Card title="Quick Actions">
          <div className="flex flex-wrap gap-2">
            <Link to="/trade"><Button variant="buy">Buy</Button></Link>
            <Link to="/trade"><Button variant="sell">Sell</Button></Link>
            <Link to="/news"><Button>News</Button></Link>
            <Link to="/markets"><Button variant="primary">Markets</Button></Link>
          </div>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title="Watch pulse">
          <div className="space-y-2">
            {quotes.slice(0, 5).map((q) => (
              <div key={q.symbol} className="flex items-center justify-between text-sm">
                <span className="font-semibold">{q.symbol}</span>
                <span className="mono">{q.ltp.toFixed(2)}</span>
                <span className={clsx('mono', q.changePct >= 0 ? 'up' : 'down')}>{q.changePct.toFixed(2)}%</span>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Latest consequence news" action={<Link to="/news"><Button variant="ghost">Open</Button></Link>}>
          {newsRiver.slice(0, 3).map((n) => (
            <div key={n.id} className="mb-3 last:mb-0">
              <div className="flex gap-2">
                <Chip tone={n.impact === 'Bullish' ? 'ok' : n.impact === 'Bearish' ? 'danger' : 'accent'}>{n.impact}</Chip>
                <span className="text-xs" style={{ color: 'var(--text-soft)' }}>{n.time}</span>
              </div>
              <div className="mt-1 text-sm font-medium">{n.headline}</div>
            </div>
          ))}
        </Card>
      </div>
    </div>
  )
}
