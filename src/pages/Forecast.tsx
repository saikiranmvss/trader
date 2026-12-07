import { Bell } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { AlertDialog, UniverseSelect, WatchButton } from '@/components/market'
import { OutlookTiles, sessionLabel, TomorrowChip } from '@/components/forecast'
import { GlobalCues, LiveBadge, LivePrice } from '@/components/live'
import { Button, Card, Change, EmptyState, PageHeader, Segmented, StatCard } from '@/components/ui'
import { inr } from '@/lib/format'
import { nextTradingDay, useForecasts, type Forecast } from '@/lib/forecast'
import { useQuotesFor } from '@/lib/hooks'
import { bySymbol, stocksByTier, useInstrumentsReady } from '@/lib/instruments'

type Sort = 'up' | 'down' | 'move' | 'accuracy'

const SECTOR_INDICES = [
  'NIFTY IT',
  'NIFTY AUTO',
  'NIFTY PHARMA',
  'NIFTY FMCG',
  'NIFTY METAL',
  'NIFTY ENERGY',
  'NIFTY REALTY',
  'NIFTY PVT BANK',
  'NIFTY PSU BANK',
  'NIFTY MEDIA',
  'NIFTY INFRA',
  'FINNIFTY',
]

export function ForecastPage() {
  const ready = useInstrumentsReady()
  const navigate = useNavigate()
  const [tier, setTier] = useState(1)
  const [sort, setSort] = useState<Sort>('up')
  const [alertFor, setAlertFor] = useState('')
  const universe = useMemo(() => stocksByTier(tier).map((i) => i.symbol), [tier, ready])
  const { quoteMap } = useQuotesFor(universe)
  const { forecasts, loading } = useForecasts(universe)
  const sectors = useForecasts(SECTOR_INDICES)
  useQuotesFor(SECTOR_INDICES)

  const list = useMemo(() => Object.values(forecasts).filter((f): f is Forecast => Boolean(f)), [forecasts])
  const rows = useMemo(() => {
    const l = [...list]
    if (sort === 'up') return l.sort((a, b) => b.pUp - a.pUp)
    if (sort === 'down') return l.sort((a, b) => a.pUp - b.pUp)
    if (sort === 'move') return l.sort((a, b) => b.movePct - a.movePct)
    return l.filter((f) => f.hitRate !== null).sort((a, b) => (b.hitRate ?? 0) - (a.hitRate ?? 0))
  }, [list, sort])

  const ups = list.filter((f) => f.bias === 'Bullish').length
  const downs = list.filter((f) => f.bias === 'Bearish').length
  const avgMove = list.length ? list.reduce((s, f) => s + f.movePct, 0) / list.length : 0
  const tested = list.filter((f) => f.hitRate !== null)
  const avgHit = tested.length ? tested.reduce((s, f) => s + (f.hitRate ?? 0), 0) / tested.length : 0
  const session = sessionLabel(nextTradingDay())

  return (
    <div className="space-y-5">
      <PageHeader
        title="Forecasts"
        subtitle={`Where prices may head on ${session}, over the next week and the next month. Updates live with every tick.`}
        actions={
          <>
            <LiveBadge />
            <UniverseSelect value={tier} onChange={setTier} />
          </>
        }
      />

      <Card title={`Index outlook for ${session}`} subtitle="Blends recent behaviour, India VIX, overnight US markets and the news mood">
        <OutlookTiles symbols={['NIFTY', 'BANKNIFTY', 'SENSEX']} />
      </Card>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Tilting up" value={<span className="up">{ups}</span>} foot={`of ${list.length || universe.length} stocks`} />
        <StatCard label="Tilting down" value={<span className="down">{downs}</span>} foot={`${list.length - ups - downs} with no clear tilt`} />
        <StatCard label="Typical move" value={list.length ? `±${avgMove.toFixed(2)}%` : '—'} foot="One standard deviation, next session" />
        <StatCard
          label="Model hit rate"
          value={tested.length ? `${Math.round(avgHit * 100)}%` : '—'}
          tone={avgHit > 0.5 ? 'up' : undefined}
          foot="Past next-day direction calls"
        />
      </div>

      <Card title="Global cues" subtitle="Overnight markets that usually set the tone for Indian stocks">
        <GlobalCues />
      </Card>

      <Card
        title="Stock forecasts"
        subtitle="Odds of a higher close next session, expected ranges and the 1-month projection"
        action={
          <Segmented
            value={sort}
            onChange={setSort}
            options={[
              { id: 'up', label: 'Likely up' },
              { id: 'down', label: 'Likely down' },
              { id: 'move', label: 'Biggest moves' },
              { id: 'accuracy', label: 'Most reliable' },
            ]}
          />
        }
        bodyClassName="!pt-0"
      >
        {rows.length ? (
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th>Stock</th>
                  <th className="num">Price</th>
                  <th className="num hidden sm:table-cell">Today</th>
                  <th className="num">Next session</th>
                  <th className="num hidden md:table-cell">1 week</th>
                  <th className="num hidden lg:table-cell">1 month range</th>
                  <th className="num hidden lg:table-cell">Hit rate</th>
                  <th className="hidden xl:table-cell">Main reason</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 60).map((f) => {
                  const q = quoteMap[f.symbol]
                  const w = f.horizons[1]
                  const m = f.horizons[2]
                  return (
                    <tr key={f.symbol} className="cursor-pointer" onClick={() => navigate(`/stock/${encodeURIComponent(f.symbol)}`)}>
                      <td>
                        <div className="font-medium">{f.symbol}</div>
                        <div className="ty-caption max-w-[180px] truncate" style={{ color: 'var(--text-soft)' }}>
                          {bySymbol(f.symbol)?.name}
                        </div>
                      </td>
                      <td className="num">
                        <LivePrice value={q?.ltp ?? f.base} />
                      </td>
                      <td className="num hidden sm:table-cell">{q ? <Change pctValue={q.changePct} /> : '—'}</td>
                      <td className="num">
                        <TomorrowChip f={f} showRange />
                      </td>
                      <td className="num mono hidden md:table-cell">
                        <div>₹{inr(w.mid)}</div>
                        <div className={clsx('text-[11px]', w.pUp >= 0.5 ? 'up' : 'down')}>{Math.round(w.pUp * 100)}% up</div>
                      </td>
                      <td className="num mono hidden lg:table-cell" style={{ color: 'var(--text-muted)' }}>
                        {inr(m.low, 0)} – {inr(m.high, 0)}
                      </td>
                      <td className="num hidden lg:table-cell">{f.hitRate !== null ? `${Math.round(f.hitRate * 100)}%` : '—'}</td>
                      <td className="hidden max-w-[240px] truncate xl:table-cell ty-caption" style={{ color: 'var(--text-muted)' }}>
                        {f.factors[0]?.text ?? 'No strong factor'}
                      </td>
                      <td className="num" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <Button
                            size="sm"
                            variant={f.pUp >= 0.5 ? 'buy' : 'sell'}
                            className="!px-3"
                            onClick={() => {
                              const h = f.horizons[0]
                              const side = f.pUp >= 0.5 ? 'BUY' : 'SELL'
                              const sl = side === 'BUY' ? h.low : h.high
                              const tp = side === 'BUY' ? f.base + 2 * (f.base - h.low) : f.base - 2 * (h.high - f.base)
                              navigate(`/trade?symbol=${encodeURIComponent(f.symbol)}&side=${side}&sl=${sl.toFixed(1)}&tp=${tp.toFixed(1)}`)
                            }}
                          >
                            {f.pUp >= 0.5 ? 'Buy' : 'Sell'}
                          </Button>
                          <button type="button" className="btn btn-ghost !p-1.5" aria-label={`Alert for ${f.symbol}`} onClick={() => setAlertFor(f.symbol)}>
                            <Bell size={15} />
                          </button>
                          <WatchButton symbol={f.symbol} size="icon" />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={loading ? 'Building forecasts…' : 'No forecasts yet'} description="Loading a year of daily prices for each stock." />
        )}
      </Card>

      <Card title="Sector outlook" subtitle={`Next-session tilt for sector indices · ${session}`} bodyClassName="!py-1">
        {SECTOR_INDICES.map((s) => {
          const f = sectors.forecasts[s]
          return (
            <div key={s} className="list-row cursor-pointer" onClick={() => navigate(`/stock/${encodeURIComponent(s)}`)}>
              <div className="min-w-0 flex-1">
                <div className="list-row-label font-medium">{bySymbol(s)?.name ?? s}</div>
                <div className="list-row-desc truncate">{f?.factors[0]?.text ?? '—'}</div>
              </div>
              <div className="w-28 text-right">
                <LivePrice value={quoteMap[s]?.ltp ?? f?.base} className="text-[14px]" />
              </div>
              <TomorrowChip f={f} showRange />
            </div>
          )
        })}
      </Card>

      <Card title="How these forecasts work">
        <div className="space-y-2 ty-subhead" style={{ color: 'var(--text-muted)' }}>
          <p>
            Each range comes from the stock’s own recent volatility. The inner band covers about two out of three sessions, the outer band about
            nineteen out of twenty. The direction tilt uses patterns that held up in testing across Nifty 50 stocks: sharp one-day moves tend to
            partly reverse, and overstretched RSI readings tend to cool.
          </p>
          <p>
            For indices, the tilt also uses India VIX, last night’s US market move and the overall news mood. Every stock shows how often the
            model called the next-day direction correctly in the past, so you can judge how much weight to give it.
          </p>
          <p>Daily direction is hard to predict: even good models are right only a little more than half the time. Size positions accordingly and always use a stop-loss.</p>
        </div>
      </Card>

      <AlertDialog symbol={alertFor} open={Boolean(alertFor)} onClose={() => setAlertFor('')} />
    </div>
  )
}
