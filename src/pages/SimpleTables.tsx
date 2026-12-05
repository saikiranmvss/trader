import { Card, Chip } from '@/components/ui'
import { holdings, orders, positions, quotes } from '@/data/mock'
import { inr, signed } from '@/lib/format'
import clsx from 'clsx'
import { IndexStrip } from '@/components/IndexStrip'

export function PositionsPage() {
  return (
    <div className="space-y-3">
      <IndexStrip />
      <Card title="Positions">
        <table className="table">
          <thead>
            <tr><th>Symbol</th><th>Product</th><th>Qty</th><th>Avg</th><th>LTP</th><th>MTM</th></tr>
          </thead>
          <tbody>
            {positions.map((p) => (
              <tr key={p.symbol}>
                <td>{p.symbol}</td><td>{p.product}</td><td className="mono">{p.qty}</td>
                <td className="mono">{inr(p.avg)}</td><td className="mono">{inr(p.ltp)}</td>
                <td className={clsx('mono', p.mtm >= 0 ? 'up' : 'down')}>{signed(p.mtm, 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

export function OrdersPage() {
  return (
    <div className="space-y-3">
      <IndexStrip />
      <Card title="Orders">
        <table className="table">
          <thead>
            <tr><th>Time</th><th>Symbol</th><th>Side</th><th>Qty</th><th>Price</th><th>Status</th></tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={`${o.time}-${o.symbol}`}>
                <td className="mono">{o.time}</td><td>{o.symbol}</td>
                <td className={o.side === 'B' ? 'up' : 'down'}>{o.side}</td>
                <td className="mono">{o.qty}</td><td className="mono">{inr(o.price)}</td>
                <td><Chip tone={o.status === 'Filled' ? 'ok' : o.status === 'Rejected' ? 'danger' : 'accent'}>{o.status}</Chip></td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

export function HoldingsPage() {
  return (
    <div className="space-y-3">
      <IndexStrip />
      <Card title="Holdings">
        <table className="table">
          <thead>
            <tr><th>Symbol</th><th>Qty</th><th>Avg</th><th>LTP</th><th>Day</th><th>Overall</th></tr>
          </thead>
          <tbody>
            {holdings.map((h) => (
              <tr key={h.symbol}>
                <td>{h.symbol}</td><td className="mono">{h.qty}</td>
                <td className="mono">{inr(h.avg)}</td><td className="mono">{inr(h.ltp)}</td>
                <td className={clsx('mono', h.dayPnl >= 0 ? 'up' : 'down')}>{signed(h.dayPnl, 0)}</td>
                <td className={clsx('mono', h.overall >= 0 ? 'up' : 'down')}>{signed(h.overall, 0)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>
    </div>
  )
}

export function WatchlistsPage() {
  return (
    <div className="space-y-3">
      <IndexStrip />
      <div className="grid gap-3 md:grid-cols-3">
        {['Core', 'Intraday', 'News Impulses'].map((folder) => (
          <Card key={folder} title={folder}>
            {quotes.slice(0, 4).map((q) => (
              <div key={q.symbol} className="flex justify-between border-b py-2 text-sm" style={{ borderColor: 'var(--border)' }}>
                <span>{q.symbol}</span>
                <span className={clsx('mono', q.changePct >= 0 ? 'up' : 'down')}>{q.changePct.toFixed(2)}%</span>
              </div>
            ))}
          </Card>
        ))}
      </div>
    </div>
  )
}

export function Placeholder({ title, blurb }: { title: string; blurb: string }) {
  return (
    <div className="space-y-3">
      <IndexStrip />
      <Card title={title}>
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{blurb}</p>
      </Card>
    </div>
  )
}
