import clsx from 'clsx'
import { IndexStrip } from '@/components/IndexStrip'
import { Button, Card, Chip } from '@/components/ui'
import {
  chartSeries,
  depthAsks,
  depthBids,
  fills,
  gainers,
  holdings,
  losers,
  newsRiver,
  orders,
  positions,
} from '@/data/mock'
import { inr, pct, signed } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'

export function Markets() {
  const { quotes, selectedSymbol, setSelectedSymbol, density } = useAppStore()
  const navigate = useNavigate()
  const q = quotes.find((x) => x.symbol === selectedSymbol) ?? quotes[0]

  const path = useMemo(() => {
    const vals = chartSeries.map((c) => c.reliance)
    const min = Math.min(...vals)
    const max = Math.max(...vals)
    return vals
      .map((v, i) => {
        const x = (i / (vals.length - 1)) * 100
        const y = 100 - ((v - min) / (max - min || 1)) * 100
        return `${x},${y}`
      })
      .join(' ')
  }, [])

  return (
    <div className="space-y-3">
      <IndexStrip />

      <div className="grid gap-3 xl:grid-cols-[1.4fr_0.8fr_0.8fr]">
        <Card
          title={`${q.symbol} · ${q.exchange}`}
          action={
            <div className="flex gap-2">
              <Button variant="buy" onClick={() => navigate('/trade')}>Buy</Button>
              <Button variant="sell" onClick={() => navigate('/trade')}>Sell</Button>
            </div>
          }
        >
          <div className="mb-3 flex flex-wrap items-end gap-4">
            <div>
              <div className="mono text-3xl font-bold">{inr(q.ltp)}</div>
              <div className={clsx('mono text-sm', q.changePct >= 0 ? 'up' : 'down')}>
                {signed(q.change)} ({pct(q.changePct)})
              </div>
            </div>
            <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
              Bid {inr(q.bid)} · Ask {inr(q.ask)} · Vol {(q.volume / 1e6).toFixed(2)}M
            </div>
          </div>
          <div className="mb-2 flex flex-wrap gap-2">
            {quotes.slice(0, 4).map((s) => (
              <button key={s.symbol} type="button" className="chip" onClick={() => setSelectedSymbol(s.symbol)}>
                {s.symbol} <span className={s.changePct >= 0 ? 'up' : 'down'}>{pct(s.changePct)}</span>
              </button>
            ))}
          </div>
          <svg viewBox="0 0 100 100" className="h-48 w-full rounded-lg" style={{ background: 'var(--surface-2)' }}>
            <polyline fill="none" stroke="var(--buy)" strokeWidth="1.5" points={path} />
          </svg>
        </Card>

        <Card title="Market Depth">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="mb-1 font-semibold up">Bids</div>
              {depthBids.map((d) => (
                <div key={d.price} className="mono flex justify-between py-1 border-b" style={{ borderColor: 'var(--border)' }}>
                  <span>{inr(d.price)}</span>
                  <span>{d.qty}</span>
                </div>
              ))}
            </div>
            <div>
              <div className="mb-1 font-semibold down">Asks</div>
              {depthAsks.map((d) => (
                <div key={d.price} className="mono flex justify-between py-1 border-b" style={{ borderColor: 'var(--border)' }}>
                  <span>{inr(d.price)}</span>
                  <span>{d.qty}</span>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card title="Market Leaders">
          <div className="space-y-3 text-xs">
            <div>
              <Chip tone="ok">Top Gainers</Chip>
              <table className="table mt-2">
                <tbody>
                  {gainers.map((g) => (
                    <tr key={g.symbol}>
                      <td>{g.symbol}</td>
                      <td className="mono">{inr(g.ltp)}</td>
                      <td className="mono up">{pct(g.changePct)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div>
              <Chip tone="danger">Top Losers</Chip>
              <table className="table mt-2">
                <tbody>
                  {losers.map((g) => (
                    <tr key={g.symbol}>
                      <td>{g.symbol}</td>
                      <td className="mono">{inr(g.ltp)}</td>
                      <td className="mono down">{pct(g.changePct)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      </div>

      <div className="scroll-x">
        <div className="flex min-w-max gap-2">
          {quotes.map((s) => (
            <button
              key={s.symbol}
              type="button"
              onClick={() => setSelectedSymbol(s.symbol)}
              className="card px-3 py-2 text-left"
              style={{ borderColor: selectedSymbol === s.symbol ? 'var(--accent)' : 'var(--border)' }}
            >
              <div className="text-xs font-semibold">{s.symbol}</div>
              <div className="mono text-sm">{inr(s.ltp)}</div>
              <div className={clsx('mono text-xs', s.changePct >= 0 ? 'up' : 'down')}>{pct(s.changePct)}</div>
            </button>
          ))}
        </div>
      </div>

      <div className={clsx('grid gap-3', density === 'beginner' ? 'lg:grid-cols-1' : 'xl:grid-cols-3')}>
        <Card title={`Positions (${positions.length})`}>
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th>Symbol</th><th>Prod</th><th>Qty</th><th>Avg</th><th>LTP</th><th>MTM</th>
                </tr>
              </thead>
              <tbody>
                {positions.map((p) => (
                  <tr key={p.symbol}>
                    <td>{p.symbol}</td>
                    <td>{p.product}</td>
                    <td className="mono">{p.qty}</td>
                    <td className="mono">{inr(p.avg)}</td>
                    <td className="mono">{inr(p.ltp)}</td>
                    <td className={clsx('mono', p.mtm >= 0 ? 'up' : 'down')}>{signed(p.mtm, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title={`Holdings (${holdings.length})`}>
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th>Symbol</th><th>Qty</th><th>Avg</th><th>LTP</th><th>Day</th><th>Overall</th>
                </tr>
              </thead>
              <tbody>
                {holdings.map((h) => (
                  <tr key={h.symbol}>
                    <td>{h.symbol}</td>
                    <td className="mono">{h.qty}</td>
                    <td className="mono">{inr(h.avg)}</td>
                    <td className="mono">{inr(h.ltp)}</td>
                    <td className={clsx('mono', h.dayPnl >= 0 ? 'up' : 'down')}>{signed(h.dayPnl, 0)}</td>
                    <td className={clsx('mono', h.overall >= 0 ? 'up' : 'down')}>{signed(h.overall, 0)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
        <Card title="Orders (Today)">
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th><th>Symbol</th><th>Side</th><th>Qty</th><th>Price</th><th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={`${o.time}-${o.symbol}`}>
                    <td className="mono">{o.time}</td>
                    <td>{o.symbol}</td>
                    <td className={o.side === 'B' ? 'up' : 'down'}>{o.side}</td>
                    <td className="mono">{o.qty}</td>
                    <td className="mono">{inr(o.price)}</td>
                    <td>
                      <Chip tone={o.status === 'Filled' ? 'ok' : o.status === 'Rejected' ? 'danger' : 'accent'}>
                        {o.status}
                      </Chip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card title="Fills Tape (Live)">
          {fills.map((f) => (
            <div key={`${f.time}-${f.symbol}`} className="mono flex justify-between border-b py-1.5 text-xs" style={{ borderColor: 'var(--border)' }}>
              <span>{f.time} {f.symbol}</span>
              <span className={f.side === 'B' ? 'up' : 'down'}>{f.side} {f.qty} @ {inr(f.price)}</span>
            </div>
          ))}
        </Card>
        <Card title="News Snapshot" action={<Button variant="ghost" onClick={() => navigate('/news')}>Open</Button>}>
          {newsRiver.slice(0, 2).map((n) => (
            <div key={n.id} className="mb-3 last:mb-0">
              <div className="text-[11px]" style={{ color: 'var(--text-soft)' }}>{n.time} · {n.source}</div>
              <div className="text-sm font-medium">{n.headline}</div>
            </div>
          ))}
        </Card>
        <Card title="Feed / Connectivity">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between"><span>WebSocket</span><Chip tone="ok">Connected</Chip></div>
            <div className="flex justify-between"><span>NSE Feed</span><Chip tone="ok">12 ms</Chip></div>
            <div className="flex justify-between"><span>BSE Feed</span><Chip tone="ok">18 ms</Chip></div>
            <div className="flex justify-between"><span>Supabase</span><Chip>Configure .env</Chip></div>
          </div>
        </Card>
      </div>
    </div>
  )
}
