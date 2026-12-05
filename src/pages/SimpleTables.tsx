import type { ReactNode } from 'react'
import clsx from 'clsx'
import { IndexStrip } from '@/components/IndexStrip'
import { Card, Chip } from '@/components/ui'
import { useLiveStore } from '@/store/liveStore'

export function PositionsPage() {
  const positions = useLiveStore((s) => s.positions)
  return (
    <Page title="Positions">
      {!positions.length ? <Empty /> : (
        <table className="table">
          <thead><tr><th>Symbol</th><th>Qty</th><th>Avg</th><th>LTP</th><th>P&L</th></tr></thead>
          <tbody>
            {positions.map((p: any, i: number) => (
              <tr key={i}>
                <td>{p.tradingsymbol}</td>
                <td className="mono">{p.netqty || p.quantity}</td>
                <td className="mono">{p.averageprice}</td>
                <td className="mono">{p.ltp}</td>
                <td className={clsx('mono', Number(p.pnl || 0) >= 0 ? 'up' : 'down')}>{p.pnl ?? p.unrealised}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Page>
  )
}

export function OrdersPage() {
  const orders = useLiveStore((s) => s.orders)
  return (
    <Page title="Orders">
      {!orders.length ? <Empty /> : (
        <table className="table">
          <thead><tr><th>Time</th><th>Symbol</th><th>Side</th><th>Qty</th><th>Status</th></tr></thead>
          <tbody>
            {orders.map((o: any, i: number) => (
              <tr key={i}>
                <td className="mono text-xs">{o.updatetime}</td>
                <td>{o.tradingsymbol}</td>
                <td>{o.transactiontype}</td>
                <td className="mono">{o.quantity}</td>
                <td><Chip>{o.status}</Chip></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Page>
  )
}

export function HoldingsPage() {
  const holdings = useLiveStore((s) => s.holdings)
  return (
    <Page title="Holdings">
      {!holdings.length ? <Empty /> : (
        <table className="table">
          <thead><tr><th>Symbol</th><th>Qty</th><th>Avg</th><th>LTP</th><th>P&L</th></tr></thead>
          <tbody>
            {holdings.map((h: any, i: number) => (
              <tr key={i}>
                <td>{h.tradingsymbol}</td>
                <td className="mono">{h.quantity}</td>
                <td className="mono">{h.averageprice}</td>
                <td className="mono">{h.ltp}</td>
                <td className={clsx('mono', Number(h.pnl || 0) >= 0 ? 'up' : 'down')}>{h.pnl}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Page>
  )
}

export function WatchlistsPage() {
  const quotes = useLiveStore((s) => s.quotes)
  return (
    <Page title="Watchlists">
      <div className="grid gap-3 md:grid-cols-2">
        <Card title="Core (live)">
          {!quotes.length ? <Empty /> : quotes.map((q) => (
            <div key={q.symbol} className="flex justify-between border-b py-2 text-sm" style={{ borderColor: 'var(--border)' }}>
              <span>{q.symbol}</span>
              <span className={clsx('mono', q.changePct >= 0 ? 'up' : 'down')}>{q.ltp.toFixed(2)} ({q.changePct.toFixed(2)}%)</span>
            </div>
          ))}
        </Card>
      </div>
    </Page>
  )
}

export function Placeholder({ title, blurb }: { title: string; blurb: string }) {
  return (
    <Page title={title}>
      <p className="text-sm" style={{ color: 'var(--text-muted)' }}>{blurb}</p>
    </Page>
  )
}

function Page({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-3">
      <IndexStrip />
      <Card title={title}>{children}</Card>
    </div>
  )
}

function Empty() {
  return <div className="text-sm" style={{ color: 'var(--text-muted)' }}>No live data</div>
}
