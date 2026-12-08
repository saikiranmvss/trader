import { ArrowLeft } from 'lucide-react'
import { useEffect, useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { LiveBadge, LivePrice } from '@/components/live'
import { ForecastPanel, sessionLabel } from '@/components/forecast'
import { nextTradingDay } from '@/lib/forecast'
import { PriceChart } from '@/components/PriceChart'
import { AlertButton, RangeBar, WatchButton } from '@/components/market'
import { Button, Card, Change, Chip, EmptyState, ListRow, Stat } from '@/components/ui'
import { compact, impactLabel, inr, signedMoney, timeAgo, toNum } from '@/lib/format'
import { bySymbol, stocksByTier, useInstrumentsReady } from '@/lib/instruments'
import { useQuotesFor } from '@/lib/hooks'
import { useAppStore } from '@/store/appStore'
import { stripSeries, useLiveStore } from '@/store/liveStore'
import { paperPositions, usePaperStore } from '@/store/paperStore'
import { SignalPanel } from '@/components/signals'
import { classifyQuote } from '@/lib/classify'

function Depth({ symbol }: { symbol: string }) {
  const q = useLiveStore((s) => s.quoteMap[symbol])
  if (!q || (!q.depth.buy.length && !q.depth.sell.length)) {
    return (
      <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
        Market depth is shown during trading hours.
      </p>
    )
  }
  const max = Math.max(...q.depth.buy.map((l) => l.quantity), ...q.depth.sell.map((l) => l.quantity), 1)
  const total = q.totBuy + q.totSell
  return (
    <div>
      <div className="grid grid-cols-2 gap-4">
        {(['buy', 'sell'] as const).map((side) => (
          <div key={side}>
            <div className="mb-1.5 flex justify-between ty-caption" style={{ color: 'var(--text-soft)' }}>
              <span>{side === 'buy' ? 'Bid' : 'Ask'}</span>
              <span>Qty</span>
            </div>
            {q.depth[side].map((l, i) => (
              <div key={i} className="relative flex justify-between py-1 text-[13px] mono">
                <div
                  className="absolute inset-y-0.5 rounded"
                  style={{
                    [side === 'buy' ? 'right' : 'left']: 0,
                    width: `${(l.quantity / max) * 100}%`,
                    background: side === 'buy' ? 'var(--buy-bg)' : 'var(--sell-bg)',
                  }}
                />
                <span className={`relative ${side === 'buy' ? 'up' : 'down'}`}>{l.price ? inr(l.price) : '—'}</span>
                <span className="relative">{l.quantity.toLocaleString('en-IN')}</span>
              </div>
            ))}
          </div>
        ))}
      </div>
      {total ? (
        <div className="mt-4">
          <div className="flex h-1.5 overflow-hidden rounded-full">
            <div style={{ width: `${(q.totBuy / total) * 100}%`, background: 'var(--buy)' }} />
            <div style={{ width: `${(q.totSell / total) * 100}%`, background: 'var(--sell)' }} />
          </div>
          <div className="mt-1.5 flex justify-between ty-caption" style={{ color: 'var(--text-soft)' }}>
            <span>Buyers {compact(q.totBuy)}</span>
            <span>Sellers {compact(q.totSell)}</span>
          </div>
        </div>
      ) : null}
    </div>
  )
}

function Prints({ symbol }: { symbol: string }) {
  const prints = useLiveStore((s) => s.prints[symbol])
  if (!prints?.length) {
    return (
      <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
        Trades stream here while the market is open.
      </p>
    )
  }
  return (
    <div className="max-h-72 overflow-y-auto">
      <div className="print-row ty-caption" style={{ color: 'var(--text-soft)' }}>
        <span>Time</span>
        <span className="text-right">Price</span>
        <span className="text-right">Qty</span>
      </div>
      {prints.map((p, i) => (
        <div key={`${p.t}-${i}`} className="print-row mono">
          <span style={{ color: 'var(--text-soft)' }}>
            {new Date(p.t).toLocaleTimeString('en-IN', { timeZone: 'Asia/Kolkata', hour12: false })}
          </span>
          <span className={`text-right ${p.side > 0 ? 'up' : p.side < 0 ? 'down' : ''}`}>{inr(p.price)}</span>
          <span className="text-right">{p.qty ? p.qty.toLocaleString('en-IN') : '—'}</span>
        </div>
      ))}
    </div>
  )
}

export function StockPage() {
  const { symbol: raw = '' } = useParams()
  const symbol = decodeURIComponent(raw).toUpperCase()
  const ready = useInstrumentsReady()
  const navigate = useNavigate()
  const setSelectedSymbol = useAppStore((s) => s.setSelectedSymbol)
  const { news, positions, holdings } = useLiveStore()
  const ins = bySymbol(symbol)

  useEffect(() => {
    if (ins) setSelectedSymbol(ins.symbol)
  }, [ins, setSelectedSymbol])

  const peers = useMemo(() => {
    if (!ins?.industry) return []
    return stocksByTier(4)
      .filter((i) => i.industry === ins.industry && i.symbol !== ins.symbol)
      .sort((a, b) => a.tier - b.tier)
      .slice(0, 6)
      .map((i) => i.symbol)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ins?.symbol, ready])

  const { quoteMap } = useQuotesFor(ins ? [ins.symbol, ...peers] : [], 5000)
  const q = quoteMap[symbol]

  const related = news.filter(
    (n) =>
      n.related.some((r) => r.symbol === symbol) ||
      n.headline.toUpperCase().includes(symbol) ||
      (ins && ins.name.length > 4 && n.headline.toLowerCase().includes(ins.name.toLowerCase().split(' ')[0])),
  )
  const pos = positions.find((p: any) => stripSeries(p.tradingsymbol) === symbol && toNum(p.netqty) !== 0)
  const hold = holdings.find((h: any) => stripSeries(h.tradingsymbol) === symbol)
  const paperFills = usePaperStore((s) => s.fills)
  const paperPos = paperPositions(paperFills).find((p) => p.symbol === symbol && p.netQty !== 0)
  const paperUnreal = paperPos && q ? (q.ltp - paperPos.avgPrice) * paperPos.netQty : 0

  if (!ins) {
    return (
      <Card>
        <EmptyState
          title={ready ? `We couldn't find “${symbol}”` : 'Loading…'}
          description={ready ? 'Check the symbol or search for the company name.' : undefined}
          action={ready ? <Button onClick={() => navigate('/stocks')}>Browse all stocks</Button> : undefined}
        />
      </Card>
    )
  }

  const isIndex = ins.kind === 'I'

  return (
    <div className="space-y-5">
      <button type="button" onClick={() => navigate(-1)} className="inline-flex items-center gap-1 text-[14px]" style={{ color: 'var(--accent)' }}>
        <ArrowLeft size={15} /> Back
      </button>

      <header className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <Chip>{ins.exchange}</Chip>
            {isIndex ? <Chip tone="accent">Index</Chip> : null}
            {ins.industry ? <Chip>{ins.industry}</Chip> : null}
            {ins.tier === 1 ? <Chip tone="accent">Nifty 50</Chip> : null}
          </div>
          <h1 className="page-title mt-2">{ins.name}</h1>
          <div className="mt-2 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="ty-subhead" style={{ color: 'var(--text-soft)' }}>
              {ins.symbol}
            </span>
            <LivePrice value={q?.ltp} className="text-[30px] font-semibold leading-none tracking-[-0.028em] px-1 -mx-1" />
            {q ? (
              <span className="text-[15px]">
                <Change value={q.change} pctValue={q.changePct} />
              </span>
            ) : null}
            <LiveBadge />
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {!isIndex ? (
            <>
              <Button variant="buy" onClick={() => navigate(`/trade?side=BUY&symbol=${encodeURIComponent(symbol)}`)}>
                Buy
              </Button>
              <Button variant="sell" onClick={() => navigate(`/trade?side=SELL&symbol=${encodeURIComponent(symbol)}`)}>
                Sell
              </Button>
            </>
          ) : null}
          <WatchButton symbol={symbol} />
          <AlertButton symbol={symbol} />
        </div>
      </header>

      

      <div className="grid gap-5 xl:grid-cols-[1fr_340px]">
        <Card>
          <PriceChart symbol={symbol} height={380} />
        </Card>

        <div className="space-y-5">
          <Card title="Today">
            {q ? (
              <div className="space-y-4">
                {classifyQuote(q).length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {classifyQuote(q).map((t) => (
                      <span key={t.id} title={t.why}>
                        <Chip tone={t.tone}>{t.label}</Chip>
                      </span>
                    ))}
                  </div>
                ) : null}
                <div>
                  <div className="stat-label mb-2">Day range</div>
                  <RangeBar low={q.low} high={q.high} value={q.ltp} />
                </div>
                {q.high52 ? (
                  <div>
                    <div className="stat-label mb-2">52-week range</div>
                    <RangeBar low={q.low52} high={q.high52} value={q.ltp} />
                  </div>
                ) : null}
                <div className="grid grid-cols-2 gap-4 pt-1">
                  <Stat label="Open" value={<span className="mono text-[16px]">{inr(q.open)}</span>} />
                  <Stat label="Prev. close" value={<span className="mono text-[16px]">{inr(q.prevClose)}</span>} />
                  {!isIndex ? (
                    <>
                      <Stat label="Volume" value={<span className="mono text-[16px]">{compact(q.volume)}</span>} />
                      <Stat label="Avg. price" value={<span className="mono text-[16px]">{q.avgPrice ? inr(q.avgPrice) : '—'}</span>} />
                      <Stat label="Upper circuit" value={<span className="mono text-[16px]">{q.upperCircuit ? inr(q.upperCircuit) : '—'}</span>} />
                      <Stat label="Lower circuit" value={<span className="mono text-[16px]">{q.lowerCircuit ? inr(q.lowerCircuit) : '—'}</span>} />
                    </>
                  ) : null}
                </div>
              </div>
            ) : (
              <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
                Loading live data…
              </p>
            )}
          </Card>

          <Card title={`Outlook for ${sessionLabel(nextTradingDay())}`} subtitle="Expected range, odds of a higher close, and key levels">
            <ForecastPanel symbol={symbol} />
          </Card>

          {!isIndex ? (
            <Card title="Signals & outlook" subtitle="Price action, trend, momentum and news">
              <SignalPanel symbol={symbol} />
            </Card>
          ) : null}

          {paperPos ? (
            <Card title="Your paper position" bodyClassName="!py-1">
              <ListRow label="Quantity">{paperPos.netQty}</ListRow>
              <ListRow label="Avg. price">{inr(paperPos.avgPrice)}</ListRow>
              <ListRow label="Unrealised P&L">
                <span className={paperUnreal >= 0 ? 'up' : 'down'}>{signedMoney(paperUnreal)}</span>
              </ListRow>
            </Card>
          ) : null}

          {pos || hold ? (
            <Card title="Your position" bodyClassName="!py-1">
              {pos ? (
                <>
                  <ListRow label="Open quantity">{toNum(pos.netqty)}</ListRow>
                  <ListRow label="Avg. price">{inr(toNum(pos.netprice ?? pos.averageprice))}</ListRow>
                  <ListRow label="P&L">
                    <span className={toNum(pos.pnl) >= 0 ? 'up' : 'down'}>{signedMoney(toNum(pos.pnl))}</span>
                  </ListRow>
                </>
              ) : null}
              {hold ? (
                <>
                  <ListRow label="Holding quantity">{toNum(hold.quantity)}</ListRow>
                  <ListRow label="Avg. cost">{inr(toNum(hold.averageprice))}</ListRow>
                  <ListRow label="Returns">
                    <span className={toNum(hold.profitandloss) >= 0 ? 'up' : 'down'}>{signedMoney(toNum(hold.profitandloss))}</span>
                  </ListRow>
                </>
              ) : null}
            </Card>
          ) : null}
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        {!isIndex ? (
          <Card title="Market depth" subtitle="Top 5 bids and asks, streaming">
            <Depth symbol={symbol} />
          </Card>
        ) : null}

        {!isIndex ? (
          <Card title="Time & sales" subtitle="Trades as they print">
            <Prints symbol={symbol} />
          </Card>
        ) : null}

        {peers.length ? (
          <Card title="Peers" subtitle={ins.industry} bodyClassName="!py-1">
            {peers.map((p) => {
              const pq = quoteMap[p]
              return (
                <Link key={p} to={`/stock/${encodeURIComponent(p)}`} className="list-row">
                  <div className="min-w-0">
                    <div className="list-row-label font-medium">{p}</div>
                    <div className="list-row-desc truncate">{bySymbol(p)?.name}</div>
                  </div>
                  <div className="text-right">
                    <div className="mono text-[15px]">{pq ? inr(pq.ltp) : '—'}</div>
                    {pq ? (
                      <div className="text-[13px]">
                        <Change pctValue={pq.changePct} />
                      </div>
                    ) : null}
                  </div>
                </Link>
              )
            })}
          </Card>
        ) : null}

        <Card title="News" subtitle={related.length ? undefined : 'No recent headlines mention this stock'} bodyClassName="!py-1">
          {related.slice(0, 6).map((n) => {
            const t = impactLabel(n.impact)
            return (
              <a key={n.id} href={n.link || '#'} target="_blank" rel="noreferrer" className="list-row">
                <div className="min-w-0">
                  <div className="list-row-label line-clamp-2">{n.headline}</div>
                  <div className="list-row-desc">
                    {n.source} · {timeAgo(n.time)}
                  </div>
                </div>
                <Chip tone={t.tone}>{t.label}</Chip>
              </a>
            )
          })}
          {!related.length ? (
            <Link to="/news" className="block py-3 text-[14px]" style={{ color: 'var(--accent)' }}>
              Browse all news
            </Link>
          ) : null}
        </Card>
      </div>
    </div>
  )
}
