import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { UniverseSelect, WatchButton } from '@/components/market'
import { LiveBadge } from '@/components/PageBits'
import { Card, Change, EmptyState, PageHeader, Segmented, StatCard } from '@/components/ui'
import { compact, inr, pct } from '@/lib/format'
import { bySymbol, stocksByTier, useInstrumentsReady } from '@/lib/instruments'
import { useQuotesFor } from '@/lib/hooks'
import { useLiveStore, type LiveQuote } from '@/store/liveStore'
import { useForecasts } from '@/lib/forecast'
import { TomorrowChip } from '@/components/forecast'
import { LivePrice } from '@/components/live'

type Tab = 'gainers' | 'losers' | 'active' | 'value' | 'high52' | 'low52' | 'circuit' | 'now' | 'fcUp' | 'fcDown'

const tabs: { id: Tab; label: string; hint: string }[] = [
  { id: 'gainers', label: 'Top gainers', hint: 'Biggest rise today' },
  { id: 'losers', label: 'Top losers', hint: 'Biggest fall today' },
  { id: 'active', label: 'Most active', hint: 'Highest traded volume' },
  { id: 'value', label: 'Top turnover', hint: 'Highest traded value' },
  { id: 'now', label: 'Moving now', hint: 'Fastest move in the last 5 minutes' },
  { id: 'high52', label: 'Near 52W high', hint: 'Within 3% of the 52-week high' },
  { id: 'low52', label: 'Near 52W low', hint: 'Within 3% of the 52-week low' },
  { id: 'circuit', label: 'Near circuit', hint: 'Within 2% of the upper or lower price band' },
  { id: 'fcUp', label: 'Likely up next', hint: 'Highest odds of a higher close next session (statistical estimate)' },
  { id: 'fcDown', label: 'Likely down next', hint: 'Highest odds of a lower close next session (statistical estimate)' },
]

export function MoversPage() {
  const ready = useInstrumentsReady()
  const navigate = useNavigate()
  const ticks = useLiveStore((s) => s.ticks)
  const [tier, setTier] = useState(2)
  const [tab, setTab] = useState<Tab>('gainers')
  const universe = useMemo(() => stocksByTier(tier).map((i) => i.symbol), [tier, ready])
  const { quotes, loading } = useQuotesFor(universe)
  const { forecasts } = useForecasts(universe)

  const recentMove = (q: LiveQuote) => {
    const t = ticks[q.symbol]
    if (!t || t.length < 2) return 0
    const cutoff = Date.now() - 5 * 60 * 1000
    const base = t.find((x) => x[0] >= cutoff) ?? t[0]
    return base[1] ? ((q.ltp - base[1]) / base[1]) * 100 : 0
  }

  const rows = useMemo(() => {
    const list = [...quotes].filter((q) => q.ltp > 0)
    switch (tab) {
      case 'gainers':
        return list.filter((q) => q.changePct > 0).sort((a, b) => b.changePct - a.changePct)
      case 'losers':
        return list.filter((q) => q.changePct < 0).sort((a, b) => a.changePct - b.changePct)
      case 'active':
        return list.sort((a, b) => b.volume - a.volume)
      case 'value':
        return list.sort((a, b) => b.volume * b.ltp - a.volume * a.ltp)
      case 'now':
        return list.filter((q) => Math.abs(recentMove(q)) > 0).sort((a, b) => Math.abs(recentMove(b)) - Math.abs(recentMove(a)))
      case 'high52':
        return list.filter((q) => q.high52 && q.ltp >= q.high52 * 0.97).sort((a, b) => b.ltp / b.high52 - a.ltp / a.high52)
      case 'low52':
        return list.filter((q) => q.low52 && q.ltp <= q.low52 * 1.03).sort((a, b) => a.ltp / a.low52 - b.ltp / b.low52)
      case 'circuit':
        return list.filter(
          (q) => (q.upperCircuit && q.ltp >= q.upperCircuit * 0.98) || (q.lowerCircuit && q.ltp <= q.lowerCircuit * 1.02),
        )
      case 'fcUp':
        return list.filter((q) => (forecasts[q.symbol]?.pUp ?? 0) > 0.5).sort((a, b) => (forecasts[b.symbol]?.pUp ?? 0) - (forecasts[a.symbol]?.pUp ?? 0))
      case 'fcDown':
        return list.filter((q) => (forecasts[q.symbol]?.pUp ?? 1) < 0.5).sort((a, b) => (forecasts[a.symbol]?.pUp ?? 1) - (forecasts[b.symbol]?.pUp ?? 1))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quotes, tab, ticks, forecasts])

  const adv = quotes.filter((q) => q.changePct > 0).length
  const dec = quotes.filter((q) => q.changePct < 0).length
  const avg = quotes.length ? quotes.reduce((s, q) => s + q.changePct, 0) / quotes.length : 0
  const current = tabs.find((t) => t.id === tab)!

  return (
    <div className="space-y-5">
      <PageHeader title="Top movers" subtitle="Live gainers, losers and unusual activity across the Nifty universe." actions={<><LiveBadge /><UniverseSelect value={tier} onChange={setTier} /></>} />
      

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatCard label="Advancing" value={<span className="up">{adv}</span>} foot={`of ${quotes.length || universe.length} stocks`} />
        <StatCard label="Declining" value={<span className="down">{dec}</span>} foot={`${quotes.length - adv - dec} unchanged`} />
        <StatCard
          label="Advance / decline"
          value={dec ? (adv / dec).toFixed(2) : adv ? '∞' : '—'}
          foot={adv > dec ? 'Buyers in control' : adv < dec ? 'Sellers in control' : 'Balanced'}
        />
        <StatCard label="Average move" value={quotes.length ? pct(avg) : '—'} tone={avg > 0 ? 'up' : avg < 0 ? 'down' : undefined} foot="Equal-weighted" />
      </div>

      <div className="scroll-x -mx-1 px-1">
        <Segmented value={tab} onChange={setTab} options={tabs.map((t) => ({ id: t.id, label: t.label }))} />
      </div>

      <Card title={current.label} subtitle={current.hint} action={loading ? <span className="ty-caption" style={{ color: 'var(--text-soft)' }}>Updating…</span> : null} bodyClassName="!pt-0">
        {rows.length ? (
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th className="w-8">#</th>
                  <th>Stock</th>
                  <th className="num">Price</th>
                  <th className="num">{tab === 'now' ? '5-min move' : 'Day change'}</th>
                  <th className="num hidden sm:table-cell">{tab === 'value' ? 'Turnover' : 'Volume'}</th>
                  <th className="num">Next session</th>
                  <th className="num hidden md:table-cell">
                    {tab === 'high52' || tab === 'low52' ? '52W range' : tab === 'circuit' ? 'Band' : 'Day range'}
                  </th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.slice(0, 50).map((q, i) => (
                  <tr key={q.symbol} className="cursor-pointer" onClick={() => navigate(`/stock/${encodeURIComponent(q.symbol)}`)}>
                    <td style={{ color: 'var(--text-soft)' }}>{i + 1}</td>
                    <td>
                      <div className="font-medium">{q.symbol}</div>
                      <div className="ty-caption max-w-[200px] truncate" style={{ color: 'var(--text-soft)' }}>
                        {bySymbol(q.symbol)?.name}
                      </div>
                    </td>
                    <td className="num"><LivePrice value={q.ltp} /></td>
                    <td className="num">
                      <Change pctValue={tab === 'now' ? recentMove(q) : q.changePct} />
                    </td>
                    <td className="num mono hidden sm:table-cell">{tab === 'value' ? `₹${compact(q.volume * q.ltp)}` : compact(q.volume)}</td>
                    <td className="num"><TomorrowChip f={forecasts[q.symbol]} showRange /></td>
                    <td className="num mono hidden md:table-cell" style={{ color: 'var(--text-muted)' }}>
                      {tab === 'high52' || tab === 'low52'
                        ? `${inr(q.low52, 0)} – ${inr(q.high52, 0)}`
                        : tab === 'circuit'
                          ? `${inr(q.lowerCircuit)} – ${inr(q.upperCircuit)}`
                          : `${inr(q.low)} – ${inr(q.high)}`}
                    </td>
                    <td className="num" onClick={(e) => e.stopPropagation()}>
                      <WatchButton symbol={q.symbol} size="icon" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={quotes.length ? 'Nothing in this list right now' : loading ? 'Loading live prices…' : 'No live prices yet'}
            description={tab === 'now' && quotes.length ? 'Short-term moves appear after a few minutes of live data.' : undefined}
          />
        )}
      </Card>
    </div>
  )
}
