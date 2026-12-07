import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { StockLine, WatchButton } from '@/components/market'
import { Card, Change, EmptyState, PageHeader, Segmented } from '@/components/ui'
import { LiveBadge } from '@/components/PageBits'
import { LivePrice } from '@/components/live'
import { useForecasts } from '@/lib/forecast'
import { bySymbol, stocksByTier, useInstrumentsReady } from '@/lib/instruments'
import { useQuotesFor } from '@/lib/hooks'

const SECTOR_INDICES = [
  'BANKNIFTY',
  'NIFTY IT',
  'NIFTY AUTO',
  'NIFTY PHARMA',
  'NIFTY FMCG',
  'NIFTY METAL',
  'NIFTY ENERGY',
  'NIFTY REALTY',
  'FINNIFTY',
  'NIFTY PVT BANK',
  'NIFTY PSU BANK',
  'NIFTY MEDIA',
  'NIFTY INFRA',
  'NIFTY CONSUMPTION',
  'NIFTY COMMODITIES',
  'NIFTY PSE',
  'NIFTY CPSE',
  'NIFTY MNC',
  'NIFTY SERV SECTOR',
]

export function heat(pct: number) {
  const a = Math.min(Math.abs(pct) / 3, 1) * 0.55 + 0.08
  return pct >= 0 ? `rgba(48, 209, 88, ${a})` : `rgba(255, 69, 58, ${a})`
}

export function SectorsPage() {
  const ready = useInstrumentsReady()
  const navigate = useNavigate()
  const [tier, setTier] = useState('3')
  const [open, setOpen] = useState('')
  const idx = useQuotesFor(SECTOR_INDICES)
  const { forecasts } = useForecasts(SECTOR_INDICES)
  const universe = useMemo(() => stocksByTier(Number(tier)), [tier, ready])
  const { quoteMap, quotes } = useQuotesFor(universe.map((i) => i.symbol))

  const groups = useMemo(() => {
    const map = new Map<string, { name: string; symbols: string[]; avg: number; adv: number; dec: number; n: number }>()
    for (const i of universe) {
      if (!i.industry) continue
      const g = map.get(i.industry) ?? { name: i.industry, symbols: [], avg: 0, adv: 0, dec: 0, n: 0 }
      g.symbols.push(i.symbol)
      const q = quoteMap[i.symbol]
      if (q) {
        g.avg += q.changePct
        g.n += 1
        if (q.changePct > 0) g.adv += 1
        if (q.changePct < 0) g.dec += 1
      }
      map.set(i.industry, g)
    }
    return [...map.values()].map((g) => ({ ...g, avg: g.n ? g.avg / g.n : 0 })).sort((a, b) => b.avg - a.avg)
  }, [universe, quoteMap])

  const openGroup = groups.find((g) => g.name === open)

  return (
    <div className="space-y-5">
      <PageHeader title="Sectors" subtitle="See which parts of the market are leading and lagging, live, and how each may open next session." actions={<LiveBadge />} />
      

      <Card title="Sector indices" subtitle="NSE sectoral indices">
        {idx.quotes.length ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {[...idx.quotes]
              .sort((a, b) => b.changePct - a.changePct)
              .map((q) => (
                <button
                  key={q.symbol}
                  type="button"
                  onClick={() => navigate(`/stock/${encodeURIComponent(q.symbol)}`)}
                  className="rounded-xl p-3 text-left transition hover:brightness-110"
                  style={{ background: heat(q.changePct) }}
                >
                  <div className="truncate text-[13px] font-medium">{bySymbol(q.symbol)?.name ?? q.symbol}</div>
                  <LivePrice value={q.ltp} className="mt-1 block text-[15px] font-semibold" />
                  <div className="mono text-[12px] font-medium">
                    {q.changePct >= 0 ? '+' : '−'}
                    {Math.abs(q.changePct).toFixed(2)}%
                  </div>
                  {forecasts[q.symbol] ? (
                    <div className="mt-1 text-[11px]" style={{ color: 'var(--text-muted)' }}>
                      Next: {Math.round(forecasts[q.symbol]!.pUp * 100)}% up · ±{forecasts[q.symbol]!.movePct.toFixed(1)}%
                    </div>
                  ) : null}
                </button>
              ))}
          </div>
        ) : (
          <EmptyState title={idx.loading ? 'Loading sector indices…' : 'No sector data yet'} />
        )}
      </Card>

      <Card
        title="Industry heatmap"
        subtitle="Average move of constituent stocks"
        action={
          <Segmented
            value={tier}
            onChange={setTier}
            options={[
              { id: '2', label: 'Nifty 100' },
              { id: '3', label: 'Nifty 200' },
              { id: '4', label: 'Nifty 500' },
            ]}
          />
        }
      >
        {quotes.length ? (
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
            {groups.map((g) => (
              <button
                key={g.name}
                type="button"
                onClick={() => setOpen(open === g.name ? '' : g.name)}
                className="rounded-xl p-3 text-left transition hover:brightness-110"
                style={{
                  background: heat(g.avg),
                  outline: open === g.name ? '2px solid var(--accent)' : 'none',
                  outlineOffset: 2,
                }}
              >
                <div className="line-clamp-2 min-h-[2.5em] text-[13px] font-medium leading-tight">{g.name}</div>
                <div className="mono mt-1.5 text-[15px] font-semibold">
                  {g.avg >= 0 ? '+' : '−'}
                  {Math.abs(g.avg).toFixed(2)}%
                </div>
                <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>
                  {g.adv} up · {g.dec} down · {g.symbols.length} stocks
                </div>
              </button>
            ))}
          </div>
        ) : (
          <EmptyState title="Loading industry data…" />
        )}
      </Card>

      {openGroup ? (
        <Card
          title={openGroup.name}
          subtitle={`${openGroup.symbols.length} stocks, sorted by today's move`}
          action={<Change pctValue={openGroup.avg} />}
          bodyClassName="!py-1"
        >
          {[...openGroup.symbols]
            .sort((a, b) => (quoteMap[b]?.changePct ?? 0) - (quoteMap[a]?.changePct ?? 0))
            .map((s) => (
              <StockLine
                key={s}
                symbol={s}
                name={bySymbol(s)?.name}
                ltp={quoteMap[s]?.ltp}
                changePct={quoteMap[s]?.changePct}
                right={<WatchButton symbol={s} size="icon" />}
              />
            ))}
        </Card>
      ) : null}
    </div>
  )
}
