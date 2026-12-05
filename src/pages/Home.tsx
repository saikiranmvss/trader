import { Link } from 'react-router-dom'
import clsx from 'clsx'
import { IndexStrip } from '@/components/IndexStrip'
import { Button, Card, Chip } from '@/components/ui'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'

export function Home() {
  const { tradeMode, angelConnected, risk } = useAppStore()
  const { quotes, news, positions, holdings, connected, lastError, refreshAll, loading, rms } = useLiveStore()
  const dayPnl = positions.reduce((s: number, p: any) => s + Number(p.pnl || p.unrealised || 0), 0)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <IndexStrip />
        <Button onClick={() => refreshAll()} disabled={loading}>{loading ? 'Syncing…' : 'Refresh live'}</Button>
      </div>

      {(!connected || lastError) && (
        <div className="card p-3 text-sm" style={{ color: 'var(--sell)' }}>
          {lastError || 'Angel not connected'} · <Link className="underline" to="/onboarding">Fix login</Link>
        </div>
      )}

      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        <Card title="Day P&L (positions)">
          <div className={clsx('mono text-3xl font-bold', dayPnl >= 0 ? 'up' : 'down')}>
            {dayPnl.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
          </div>
        </Card>
        <Card title="Mode">
          <Chip tone={tradeMode === 'paper' ? 'accent' : 'danger'}>{tradeMode.toUpperCase()}</Chip>
          <div className="mt-3 text-sm" style={{ color: 'var(--text-muted)' }}>
            Angel: {angelConnected && connected ? 'Live session' : 'Offline'}
          </div>
        </Card>
        <Card title="Funds">
          <div className="text-sm mono">{rms?.availablecash || rms?.net || '—'}</div>
          <div className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>From Angel RMS</div>
        </Card>
        <Card title="Quick">
          <div className="flex flex-wrap gap-2">
            <Link to="/trade"><Button variant="buy">Trade</Button></Link>
            <Link to="/news"><Button>News</Button></Link>
            <Link to="/markets"><Button variant="primary">Markets</Button></Link>
          </div>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title={`Watch (${quotes.length})`}>
          {!quotes.length ? (
            <div className="text-sm" style={{ color: 'var(--text-muted)' }}>No live quotes</div>
          ) : (
            quotes.slice(0, 8).map((q) => (
              <div key={q.symbol} className="flex items-center justify-between text-sm border-b py-2" style={{ borderColor: 'var(--border)' }}>
                <span className="font-semibold">{q.symbol}</span>
                <span className="mono">{q.ltp.toFixed(2)}</span>
                <span className={clsx('mono', q.changePct >= 0 ? 'up' : 'down')}>{q.changePct.toFixed(2)}%</span>
              </div>
            ))
          )}
        </Card>
        <Card title="News">
          {!news.length ? (
            <div className="text-sm" style={{ color: 'var(--text-muted)' }}>No headlines</div>
          ) : (
            news.slice(0, 5).map((n) => (
              <div key={n.id} className="mb-3 last:mb-0">
                <Chip tone={n.impact === 'Bullish' ? 'ok' : n.impact === 'Bearish' ? 'danger' : 'accent'}>{n.impact}</Chip>
                <div className="mt-1 text-sm font-medium">{n.headline}</div>
              </div>
            ))
          )}
        </Card>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        <Card title="Risk"><div className="text-sm">Max loss ₹{risk.maxDailyLoss.toLocaleString('en-IN')} · {risk.maxRiskPct}% / trade</div></Card>
        <Card title="Positions"><div className="text-2xl mono font-bold">{positions.length}</div></Card>
        <Card title="Holdings"><div className="text-2xl mono font-bold">{holdings.length}</div></Card>
      </div>
    </div>
  )
}
