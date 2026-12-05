import clsx from 'clsx'
import { useMemo } from 'react'
import { useNavigate } from 'react-router-dom'
import { IndexStrip } from '@/components/IndexStrip'
import { Button, Card, Chip } from '@/components/ui'
import { bySymbol } from '@/lib/instruments'
import { inr, pct, signed } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'

export function Markets() {
  const navigate = useNavigate()
  const { selectedSymbol, setSelectedSymbol, density } = useAppStore()
  const {
    quotes,
    positions,
    holdings,
    orders,
    trades,
    news,
    gainers,
    losers,
    candles,
    loading,
    lastError,
    connected,
    refreshAll,
  } = useLiveStore()

  const q = quotes.find((x) => x.symbol === selectedSymbol) || quotes[0]
  const path = useMemo(() => {
    const closes = candles.map((c) => Number(c[4] ?? c[1] ?? 0)).filter(Boolean)
    if (closes.length < 2) return ''
    const min = Math.min(...closes)
    const max = Math.max(...closes)
    return closes
      .map((v, i) => {
        const x = (i / (closes.length - 1)) * 100
        const y = 100 - ((v - min) / (max - min || 1)) * 100
        return `${x},${y}`
      })
      .join(' ')
  }, [candles])

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <IndexStrip />
        <Button onClick={() => refreshAll()} disabled={loading}>
          {loading ? 'Refreshing…' : 'Refresh live'}
        </Button>
      </div>

      {!connected && (
        <div className="card p-3 text-sm" style={{ color: 'var(--sell)' }}>
          {lastError || 'Not connected to Angel One.'}{' '}
          <button type="button" className="underline" onClick={() => navigate('/onboarding')}>
            Connect now
          </button>
        </div>
      )}

      <div className="grid gap-3 xl:grid-cols-[1.4fr_0.8fr_0.8fr]">
        <Card
          title={q ? `${q.symbol} · ${q.exchange}` : 'Select symbol'}
          action={
            <div className="flex gap-2">
              <Button variant="buy" disabled={!q} onClick={() => navigate('/trade')}>Buy</Button>
              <Button variant="sell" disabled={!q} onClick={() => navigate('/trade')}>Sell</Button>
            </div>
          }
        >
          {!q ? (
            <div className="text-sm" style={{ color: 'var(--text-muted)' }}>No live quotes yet.</div>
          ) : (
            <>
              <div className="mb-3 flex flex-wrap items-end gap-4">
                <div>
                  <div className="mono text-3xl font-bold">{inr(q.ltp)}</div>
                  <div className={clsx('mono text-sm', q.changePct >= 0 ? 'up' : 'down')}>
                    {signed(q.change)} ({pct(q.changePct)})
                  </div>
                </div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>
                  Bid {inr(q.bid)} · Ask {inr(q.ask)} · Vol {q.volume.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="mb-2 flex flex-wrap gap-2">
                {quotes.slice(0, 8).map((s) => (
                  <button key={s.symbol} type="button" className="chip" onClick={() => setSelectedSymbol(s.symbol)}>
                    {s.symbol} <span className={s.changePct >= 0 ? 'up' : 'down'}>{pct(s.changePct)}</span>
                  </button>
                ))}
              </div>
              <svg viewBox="0 0 100 100" className="h-48 w-full rounded-lg" style={{ background: 'var(--surface-2)' }}>
                {path ? <polyline fill="none" stroke="var(--buy)" strokeWidth="1.5" points={path} /> : null}
              </svg>
              <div className="mt-2 text-xs" style={{ color: 'var(--text-soft)' }}>
                Token {bySymbol(q.symbol)?.token || '—'} · 5m candles from Angel historical
              </div>
            </>
          )}
        </Card>

        <Card title="Market Leaders">
          {!gainers.length && !losers.length ? (
            <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Live gainers/losers unavailable or empty.</div>
          ) : (
            <div className="space-y-3 text-xs">
              <div>
                <Chip tone="ok">Gainers</Chip>
                <table className="table mt-2">
                  <tbody>
                    {gainers.map((g: any, i: number) => (
                      <tr key={g.tradingSymbol || g.symbol || i}>
                        <td>{g.tradingSymbol || g.symbol}</td>
                        <td className="mono up">{g.percentChange || g.pChange || g.changePercent}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div>
                <Chip tone="danger">Losers</Chip>
                <table className="table mt-2">
                  <tbody>
                    {losers.map((g: any, i: number) => (
                      <tr key={g.tradingSymbol || g.symbol || i}>
                        <td>{g.tradingSymbol || g.symbol}</td>
                        <td className="mono down">{g.percentChange || g.pChange || g.changePercent}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </Card>

        <Card title="Live news">
          {!news.length ? (
            <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Fetching free RSS…</div>
          ) : (
            news.slice(0, 5).map((n) => (
              <div key={n.id} className="mb-3 last:mb-0">
                <div className="text-[11px]" style={{ color: 'var(--text-soft)' }}>{n.time} · {n.source}</div>
                <div className="text-sm font-medium">{n.headline}</div>
              </div>
            ))
          )}
        </Card>
      </div>

      <div className={clsx('grid gap-3', density === 'beginner' ? 'lg:grid-cols-1' : 'xl:grid-cols-3')}>
        <Card title={`Positions (${positions.length})`}>
          {!positions.length ? (
            <Empty text="No open positions" />
          ) : (
            <table className="table">
              <thead>
                <tr><th>Symbol</th><th>Qty</th><th>Avg</th><th>LTP</th><th>P&L</th></tr>
              </thead>
              <tbody>
                {positions.map((p: any, i: number) => (
                  <tr key={`${p.tradingsymbol}-${i}`}>
                    <td>{p.tradingsymbol || p.symbolname}</td>
                    <td className="mono">{p.netqty || p.quantity}</td>
                    <td className="mono">{p.averageprice || p.avgnetprice}</td>
                    <td className="mono">{p.ltp}</td>
                    <td className={clsx('mono', Number(p.pnl || p.unrealised) >= 0 ? 'up' : 'down')}>
                      {p.pnl ?? p.unrealised}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        <Card title={`Holdings (${holdings.length})`}>
          {!holdings.length ? (
            <Empty text="No holdings" />
          ) : (
            <table className="table">
              <thead>
                <tr><th>Symbol</th><th>Qty</th><th>Avg</th><th>LTP</th><th>P&L</th></tr>
              </thead>
              <tbody>
                {holdings.map((h: any, i: number) => (
                  <tr key={`${h.tradingsymbol}-${i}`}>
                    <td>{h.tradingsymbol}</td>
                    <td className="mono">{h.quantity}</td>
                    <td className="mono">{h.averageprice}</td>
                    <td className="mono">{h.ltp}</td>
                    <td className={clsx('mono', Number(h.pnl) >= 0 ? 'up' : 'down')}>{h.pnl}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
        <Card title={`Orders (${orders.length})`}>
          {!orders.length ? (
            <Empty text="No orders today" />
          ) : (
            <table className="table">
              <thead>
                <tr><th>Time</th><th>Symbol</th><th>Side</th><th>Qty</th><th>Status</th></tr>
              </thead>
              <tbody>
                {orders.slice(0, 12).map((o: any, i: number) => (
                  <tr key={`${o.orderid}-${i}`}>
                    <td className="mono text-xs">{o.updatetime || o.orderentrytime}</td>
                    <td>{o.tradingsymbol}</td>
                    <td className={String(o.transactiontype).toUpperCase() === 'BUY' ? 'up' : 'down'}>{o.transactiontype}</td>
                    <td className="mono">{o.quantity}</td>
                    <td><Chip tone={String(o.status).toLowerCase().includes('complete') ? 'ok' : 'accent'}>{o.status}</Chip></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </Card>
      </div>

      <Card title={`Trades / Fills (${trades.length})`}>
        {!trades.length ? (
          <Empty text="No trades yet" />
        ) : (
          <table className="table">
            <thead>
              <tr><th>Time</th><th>Symbol</th><th>Side</th><th>Qty</th><th>Price</th></tr>
            </thead>
            <tbody>
              {trades.slice(0, 20).map((t: any, i: number) => (
                <tr key={`${t.fillid || t.tradevalue}-${i}`}>
                  <td className="mono text-xs">{t.filltime || t.exchangeorderid}</td>
                  <td>{t.tradingsymbol}</td>
                  <td>{t.transactiontype}</td>
                  <td className="mono">{t.fillsize || t.quantity}</td>
                  <td className="mono">{t.fillprice || t.price}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Card>
    </div>
  )
}

function Empty({ text }: { text: string }) {
  return <div className="text-sm" style={{ color: 'var(--text-muted)' }}>{text}</div>
}
