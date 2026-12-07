import clsx from 'clsx'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IndexStrip } from '@/components/IndexStrip'
import { ConnectNotice, ErrorNotice, RefreshButton } from '@/components/PageBits'
import { Button, Card, Change, EmptyState, PageHeader, Segmented, Stat } from '@/components/ui'
import { bySymbol } from '@/lib/instruments'
import { compact, inr, toNum } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'

function candleTime(c: number[] | string[]) {
  const d = new Date(String(c[0]))
  return Number.isFinite(d.getTime())
    ? d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true })
    : ''
}

export function Markets() {
  const navigate = useNavigate()
  const { selectedSymbol, setSelectedSymbol } = useAppStore()
  const { quotes, gainers, losers, candles, candleSymbol, refreshCandles, connected } = useLiveStore()
  const [movers, setMovers] = useState<'gainers' | 'losers'>('gainers')

  const q = quotes.find((x) => x.symbol === selectedSymbol) || quotes[0]
  const ins = bySymbol(q?.symbol ?? selectedSymbol)

  useEffect(() => {
    if (connected && q?.symbol && q.symbol !== candleSymbol) void refreshCandles(q.symbol)
  }, [connected, q?.symbol, candleSymbol, refreshCandles])

  const chart = useMemo(() => {
    const closes = candles.map((c) => Number(c[4] ?? c[1] ?? 0)).filter(Boolean)
    if (closes.length < 2) return null
    const min = Math.min(...closes)
    const max = Math.max(...closes)
    const pts = closes.map((v, i) => {
      const x = (i / (closes.length - 1)) * 100
      const y = 4 + (1 - (v - min) / (max - min || 1)) * 88
      return `${x.toFixed(2)},${y.toFixed(2)}`
    })
    return {
      line: pts.join(' '),
      area: `0,100 ${pts.join(' ')} 100,100`,
      up: closes[closes.length - 1] >= closes[0],
      start: candleTime(candles[0]),
      end: candleTime(candles[candles.length - 1]),
      high: max,
      low: min,
    }
  }, [candles])

  const moverRows = movers === 'gainers' ? gainers : losers
  const color = chart?.up ?? (q?.changePct ?? 0) >= 0 ? 'var(--buy)' : 'var(--sell)'

  return (
    <div className="space-y-5">
      <PageHeader title="Markets" subtitle="Live NSE and BSE prices from Angel One." actions={<RefreshButton />} />

      <ConnectNotice />
      <ErrorNotice />

      <IndexStrip />

      <div className="grid gap-5 xl:grid-cols-[1fr_360px]">
        <Card
          title={ins?.name ?? 'Select a stock'}
          subtitle={q ? `${q.symbol} · ${q.exchange}` : undefined}
          action={
            q ? (
              <>
                <Button size="sm" variant="buy" onClick={() => navigate(`/trade?side=BUY&symbol=${q.symbol}`)}>
                  Buy
                </Button>
                <Button size="sm" variant="sell" onClick={() => navigate(`/trade?side=SELL&symbol=${q.symbol}`)}>
                  Sell
                </Button>
              </>
            ) : null
          }
        >
          {!q ? (
            <EmptyState
              title="No prices yet"
              description={connected ? 'Loading live prices…' : 'Connect Angel One to see live prices and charts.'}
            />
          ) : (
            <>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <span className="mono text-[36px] font-semibold leading-none tracking-[-0.03em]">{inr(q.ltp)}</span>
                <span className="text-[15px]">
                  <Change value={q.change} pctValue={q.changePct} />
                </span>
                <span className="ty-footnote" style={{ color: 'var(--text-soft)' }}>
                  Today
                </span>
              </div>

              <div className="mt-5">
                {chart ? (
                  <>
                    <svg
                      viewBox="0 0 100 100"
                      preserveAspectRatio="none"
                      className="h-56 w-full md:h-64"
                      role="img"
                      aria-label={`${q.symbol} intraday price chart`}
                    >
                      <defs>
                        <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor={color} stopOpacity="0.18" />
                          <stop offset="100%" stopColor={color} stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      <polygon points={chart.area} fill="url(#chartFill)" />
                      <polyline
                        points={chart.line}
                        fill="none"
                        stroke={color}
                        strokeWidth="2"
                        vectorEffect="non-scaling-stroke"
                        strokeLinejoin="round"
                      />
                    </svg>
                    <div className="mt-1 flex justify-between ty-caption" style={{ color: 'var(--text-soft)' }}>
                      <span>{chart.start}</span>
                      <span>5-minute intervals</span>
                      <span>{chart.end}</span>
                    </div>
                  </>
                ) : (
                  <div
                    className="flex h-56 items-center justify-center rounded-2xl ty-subhead md:h-64"
                    style={{ background: 'var(--surface-2)', color: 'var(--text-soft)' }}
                  >
                    Intraday chart isn't available right now.
                  </div>
                )}
              </div>

              <div className="mt-5 grid grid-cols-2 gap-4 border-t pt-5 sm:grid-cols-3 lg:grid-cols-6" style={{ borderColor: 'var(--border)' }}>
                <Stat label="Open" value={<span className="mono text-[17px]">{inr(q.open)}</span>} />
                <Stat label="High" value={<span className="mono text-[17px]">{inr(q.high)}</span>} />
                <Stat label="Low" value={<span className="mono text-[17px]">{inr(q.low)}</span>} />
                <Stat label="Prev. close" value={<span className="mono text-[17px]">{inr(q.prevClose)}</span>} />
                <Stat label="Volume" value={<span className="mono text-[17px]">{compact(q.volume)}</span>} />
                <Stat
                  label="Bid / Ask"
                  value={
                    <span className="mono text-[17px]">
                      {q.bid ? inr(q.bid) : '—'} / {q.ask ? inr(q.ask) : '—'}
                    </span>
                  }
                />
              </div>
            </>
          )}
        </Card>

        <Card title="Stocks" subtitle={quotes.length ? `${quotes.length} tracked` : undefined} bodyClassName="!py-1 max-h-[560px] overflow-y-auto">
          {quotes.length ? (
            quotes.map((s) => (
              <button
                key={s.symbol}
                type="button"
                onClick={() => setSelectedSymbol(s.symbol)}
                className={clsx('list-row -mx-2 w-[calc(100%+1rem)] rounded-xl px-2 text-left transition')}
                style={s.symbol === q?.symbol ? { background: 'var(--surface-2)' } : undefined}
              >
                <div className="min-w-0">
                  <div className="list-row-label font-medium">{s.symbol}</div>
                  <div className="list-row-desc truncate">{bySymbol(s.symbol)?.name}</div>
                </div>
                <div className="text-right">
                  <div className="mono text-[15px]">{inr(s.ltp)}</div>
                  <div className="text-[13px]">
                    <Change pctValue={s.changePct} />
                  </div>
                </div>
              </button>
            ))
          ) : (
            <EmptyState title="No stocks loaded" description="Prices load after you connect Angel One." />
          )}
        </Card>
      </div>

      <Card
        title="Top movers"
        subtitle="F&O segment, ranked by percentage change"
        action={
          <Segmented
            value={movers}
            onChange={setMovers}
            options={[
              { id: 'gainers', label: 'Gainers' },
              { id: 'losers', label: 'Losers' },
            ]}
          />
        }
        bodyClassName="!pt-0"
      >
        {moverRows.length ? (
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th>Instrument</th>
                  <th className="num">Price</th>
                  <th className="num">Change</th>
                </tr>
              </thead>
              <tbody>
                {moverRows.map((g: any, i: number) => {
                  const p = toNum(g.percentChange ?? g.pChange ?? g.changePercent)
                  return (
                    <tr key={g.tradingSymbol || g.symbol || i}>
                      <td className="font-medium">{g.tradingSymbol || g.symbol}</td>
                      <td className="num mono">{inr(toNum(g.ltp))}</td>
                      <td className="num">
                        <Change pctValue={p} />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No movers to show"
            description={connected ? 'Angel One returns movers during market hours.' : 'Connect Angel One to see top movers.'}
          />
        )}
      </Card>
    </div>
  )
}
