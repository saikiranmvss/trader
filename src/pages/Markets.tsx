import { useState } from 'react'
import { Link } from 'react-router-dom'
import { LiveBadge } from '@/components/PageBits'
import { LivePrice } from '@/components/live'
import { ForecastPanel, OutlookTiles, sessionLabel, TomorrowChip } from '@/components/forecast'
import { nextTradingDay, useForecasts } from '@/lib/forecast'
import { PriceChart } from '@/components/PriceChart'
import { Card, Change, PageHeader } from '@/components/ui'
import { marketCountdown, marketSession } from '@/lib/format'
import { bySymbol } from '@/lib/instruments'
import { useQuotesFor } from '@/lib/hooks'

const GROUPS: { title: string; symbols: string[] }[] = [
  { title: 'Key indices', symbols: ['NIFTY', 'SENSEX', 'BANKNIFTY', 'FINNIFTY', 'MIDCPNIFTY', 'INDIA VIX'] },
  {
    title: 'Broad market',
    symbols: [
      'NIFTYNXT50',
      'NIFTY 100',
      'NIFTY 200',
      'NIFTY 500',
      'NIFTY MIDCAP 100',
      'NIFTY MIDCAP 150',
      'NIFTY SMLCAP 100',
      'NIFTY SMLCAP 250',
      'NIFTY MIDSML 400',
      'NIFTY50 EQL WGT',
    ],
  },
  { title: 'BSE', symbols: ['BSE100', 'BSE200', 'BSE500', 'LRGCAP', 'MIDCAP', 'SMLCAP', 'BANKEX', 'SNSX50'] },
]

export function Markets() {
  const [selected, setSelected] = useState('NIFTY')
  const { quoteMap } = useQuotesFor(GROUPS.flatMap((g) => g.symbols))
  const { forecasts } = useForecasts(GROUPS.flatMap((g) => g.symbols))
  const q = quoteMap[selected]
  const session = marketSession()

  return (
    <div className="space-y-5">
      <PageHeader
        title="Markets"
        subtitle={`${session.label}. ${marketCountdown()}.`}
        actions={
          <>
            <LiveBadge />
            <Link to="/stocks" className="btn btn-sm">
              Browse all stocks
            </Link>
          </>
        }
      />

      <Card title={`Index outlook for ${sessionLabel(nextTradingDay())}`} subtitle="Expected next-session range and odds for the benchmarks">
        <OutlookTiles symbols={['NIFTY', 'BANKNIFTY', 'SENSEX']} />
      </Card>

      <Card
        title={bySymbol(selected)?.name ?? selected}
        subtitle={q ? undefined : 'Select any index below to chart it'}
        action={
          <Link to={`/stock/${encodeURIComponent(selected)}`} className="text-[14px]" style={{ color: 'var(--accent)' }}>
            Full details
          </Link>
        }
      >
        {q ? (
          <div className="mb-4 flex flex-wrap items-baseline gap-x-3">
            <LivePrice value={q.ltp} className="text-[32px] font-semibold leading-none tracking-[-0.028em]" />
            <span className="text-[15px]">
              <Change value={q.change} pctValue={q.changePct} />
            </span>
          </div>
        ) : null}
        <div className="grid gap-5 xl:grid-cols-[1fr_320px]">
          <PriceChart symbol={selected} height={340} />
          <div>
            <div className="mb-2 ty-footnote font-semibold">Next session</div>
            <ForecastPanel symbol={selected} compact />
          </div>
        </div>
      </Card>

      {GROUPS.map((g) => (
        <section key={g.title}>
          <h2 className="ty-headline mb-3 px-1">{g.title}</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
            {g.symbols.map((s) => {
              const iq = quoteMap[s]
              const active = s === selected
              return (
                <button
                  key={s}
                  type="button"
                  onClick={() => {
                    setSelected(s)
                    window.scrollTo({ top: 0, behavior: 'smooth' })
                  }}
                  className="ticker-card !min-w-0 text-left transition hover:bg-[var(--surface-2)]"
                  style={active ? { outline: '2px solid var(--accent)', outlineOffset: -1 } : undefined}
                >
                  <div className="truncate ty-footnote font-medium" style={{ color: 'var(--text-muted)' }}>
                    {bySymbol(s)?.name ?? s}
                  </div>
                  <LivePrice value={iq?.ltp} className="mt-1.5 block text-[19px] font-semibold leading-tight tracking-[-0.02em]" />
                  <div className="mt-0.5 flex items-center justify-between gap-1 text-[13px]">
                    {iq ? <Change pctValue={iq.changePct} /> : <span style={{ color: 'var(--text-soft)' }}>—</span>}
                    {forecasts[s] ? <TomorrowChip f={forecasts[s]} /> : null}
                  </div>
                </button>
              )
            })}
          </div>
        </section>
      ))}
    </div>
  )
}
