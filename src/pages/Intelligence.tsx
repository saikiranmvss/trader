import { useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { IndexStrip } from '@/components/IndexStrip'
import { LiveBadge } from '@/components/PageBits'
import { LivePrice } from '@/components/live'
import { TomorrowChip } from '@/components/forecast'
import { useForecasts } from '@/lib/forecast'
import { StockSearch, UniverseSelect } from '@/components/market'
import { ReasonList, ScoreMeter, SignalChip, SignalPanel } from '@/components/signals'
import { Button, Card, Change, Chip, EmptyState, PageHeader, Segmented } from '@/components/ui'
import { impactLabel, inr, pct, timeAgo } from '@/lib/format'
import { useQuotesFor } from '@/lib/hooks'
import { bySymbol, stocksByTier, useInstrumentsReady } from '@/lib/instruments'
import { marketMood, newsFor, sectorMood } from '@/lib/newsIntel'
import { labelFor, quoteSignal, tradePlan, type Reason } from '@/lib/signals'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'

type ScanFilter = 'bull' | 'bear' | 'all'

export function Intelligence() {
  const navigate = useNavigate()
  const { selectedSymbol, setSelectedSymbol, setSelectedNewsId } = useAppStore()
  const { news, indices } = useLiveStore()
  const ready = useInstrumentsReady()
  const [tier, setTier] = useState(1)
  const [scan, setScan] = useState<ScanFilter>('bull')

  const universe = useMemo(() => stocksByTier(tier).map((i) => i.symbol), [tier, ready])
  const { quotes } = useQuotesFor(universe)
  const { forecasts } = useForecasts(universe)
  const nifty = indices.find((i) => i.symbol === 'NIFTY')
  const vix = indices.find((i) => i.symbol === 'INDIA VIX')
  const mood = marketMood(news)
  const sectors = sectorMood(news).slice(0, 8)

  const adv = quotes.filter((q) => q.changePct > 0).length
  const dec = quotes.filter((q) => q.changePct < 0).length

  const marketReasons: Reason[] = []
  if (nifty) marketReasons.push({ text: `Nifty 50 ${pct(nifty.changePct)} today`, weight: Math.max(-30, Math.min(30, Math.round(nifty.changePct * 25))) })
  if (quotes.length) {
    const ratio = (adv - dec) / quotes.length
    marketReasons.push({ text: `${adv} of ${quotes.length} stocks are up (breadth)`, weight: Math.round(ratio * 30) })
  }
  if (news.length && mood.avg) marketReasons.push({ text: `News mood is ${mood.label.toLowerCase()} (${mood.up} positive, ${mood.down} negative)`, weight: Math.round(Math.max(-20, Math.min(20, mood.avg * 8))) })
  if (vix) {
    if (vix.ltp >= 18) marketReasons.push({ text: `India VIX at ${vix.ltp.toFixed(1)}: high fear, expect big swings`, weight: -10 })
    else if (vix.ltp <= 12) marketReasons.push({ text: `India VIX at ${vix.ltp.toFixed(1)}: calm market`, weight: 5 })
  }
  const marketScore = Math.max(-100, Math.min(100, marketReasons.reduce((s, r) => s + r.weight, 0)))
  const marketLabel = labelFor(marketScore)

  const scanned = useMemo(() => {
    const rows = quotes
      .filter((q) => q.ltp)
      .map((q) => {
        const sig = quoteSignal(q, newsFor(q.symbol, news))
        return { q, sig, plan: tradePlan(q, sig) }
      })
    if (scan === 'bull') return rows.filter((r) => r.sig.score >= 15).sort((a, b) => b.sig.score - a.sig.score)
    if (scan === 'bear') return rows.filter((r) => r.sig.score <= -15).sort((a, b) => a.sig.score - b.sig.score)
    return rows.sort((a, b) => Math.abs(b.sig.score) - Math.abs(a.sig.score))
  }, [quotes, news, scan])

  const topNews = [...news].filter((n) => n.impact !== 'Noise').sort((a, b) => Math.abs(b.score) - Math.abs(a.score)).slice(0, 6)
  const focus = bySymbol(selectedSymbol)?.kind === 'E' ? selectedSymbol : 'RELIANCE'

  return (
    <div className="space-y-5">
      <PageHeader title="Insights" subtitle="Automated market read, signal scanner and stock outlook from live prices and news." actions={<LiveBadge />} />
      <IndexStrip />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Market outlook" subtitle="Index trend, breadth, news and volatility">
          <div className="mb-3 flex items-center justify-between">
            <Chip tone={marketLabel.tone}>{marketLabel.label}</Chip>
            <span className="mono ty-footnote" style={{ color: 'var(--text-muted)' }}>
              Score {marketScore > 0 ? '+' : ''}
              {marketScore}
            </span>
          </div>
          <ScoreMeter score={marketScore} />
          <div className="mt-4">
            <ReasonList reasons={marketReasons} />
          </div>
          <p className="ty-footnote mt-4" style={{ color: 'var(--text-muted)' }}>
            {marketScore >= 15
              ? 'Conditions favour buyers. Prefer long setups in strong sectors, with stops.'
              : marketScore <= -15
                ? 'Conditions favour sellers. Trade smaller, avoid catching falling stocks.'
                : 'No clear direction. Be selective and wait for confirmation.'}
          </p>
        </Card>

        <Card title="Breadth" subtitle={`Nifty ${tier === 1 ? '50' : tier === 2 ? '100' : tier === 3 ? '200' : '500'}`}>
          {quotes.length ? (
            <>
              <div className="flex items-baseline gap-4">
                <span className="stat-value up">{adv} up</span>
                <span className="stat-value down">{dec} down</span>
              </div>
              <div className="mt-4 flex h-1.5 overflow-hidden rounded-full" style={{ background: 'var(--surface-2)' }}>
                <div style={{ width: `${(adv / quotes.length) * 100}%`, background: 'var(--buy)' }} />
                <div style={{ width: `${(dec / quotes.length) * 100}%`, background: 'var(--sell)' }} />
              </div>
              <p className="ty-footnote mt-4" style={{ color: 'var(--text-muted)' }}>
                {adv > dec * 1.5 ? 'Broad buying across stocks.' : dec > adv * 1.5 ? 'Broad selling across stocks.' : 'Mixed participation.'}
              </p>
            </>
          ) : (
            <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
              Available once stock prices load.
            </p>
          )}
        </Card>

        <Card title="Sector sentiment" subtitle="From today’s news" action={<Link to="/news" className="text-[14px]" style={{ color: 'var(--accent)' }}>News</Link>}>
          {sectors.length ? (
            <div className="space-y-2.5">
              {sectors.map((s) => (
                <div key={s.sector} className="flex items-center gap-3">
                  <span className="ty-footnote min-w-0 flex-1 truncate">{s.sector}</span>
                  <span className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                    {s.count}
                  </span>
                  <Chip tone={s.score >= 2 ? 'buy' : s.score <= -2 ? 'sell' : 'default'}>
                    {s.score >= 2 ? 'Positive' : s.score <= -2 ? 'Negative' : 'Neutral'}
                  </Chip>
                </div>
              ))}
            </div>
          ) : (
            <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
              Loading headlines…
            </p>
          )}
        </Card>
      </div>

      <Card
        title="Signal scanner"
        subtitle="Stocks with the strongest live setups right now"
        action={<UniverseSelect value={tier} onChange={setTier} />}
        bodyClassName="!pt-0"
      >
        <div className="mb-3">
          <Segmented
            value={scan}
            onChange={setScan}
            options={[
              { id: 'bull', label: 'Bullish' },
              { id: 'bear', label: 'Bearish' },
              { id: 'all', label: 'Strongest' },
            ]}
          />
        </div>
        {scanned.length ? (
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th>Stock</th>
                  <th className="num">Price</th>
                  <th>Signal</th>
                  <th className="hidden md:table-cell">Why</th>
                  <th className="num">Next session</th>
                  <th className="num hidden sm:table-cell">Stop / Target</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {scanned.slice(0, 15).map(({ q, sig, plan }) => (
                  <tr key={q.symbol}>
                    <td className="cursor-pointer" onClick={() => navigate(`/stock/${encodeURIComponent(q.symbol)}`)}>
                      <div className="font-medium">{q.symbol}</div>
                      <div className="ty-caption max-w-[160px] truncate" style={{ color: 'var(--text-soft)' }}>
                        {bySymbol(q.symbol)?.name}
                      </div>
                    </td>
                    <td className="num">
                      <LivePrice value={q.ltp} />
                      <div className="text-[13px]">
                        <Change pctValue={q.changePct} />
                      </div>
                    </td>
                    <td>
                      <SignalChip signal={sig} showScore />
                    </td>
                    <td className="hidden max-w-[320px] whitespace-normal md:table-cell ty-footnote" style={{ color: 'var(--text-muted)' }}>
                      {sig.reasons.slice(0, 2).map((r) => r.text).join(' · ')}
                    </td>
                    <td className="num"><TomorrowChip f={forecasts[q.symbol]} showRange /></td>
                    <td className="num mono hidden sm:table-cell ty-footnote">
                      {plan ? (
                        <>
                          <span className="down">{inr(plan.stop)}</span> / <span className="up">{inr(plan.target)}</span>
                        </>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="num">
                      {plan ? (
                        <Button
                          size="sm"
                          variant={plan.side === 'BUY' ? 'buy' : 'sell'}
                          onClick={() => navigate(`/trade?symbol=${encodeURIComponent(q.symbol)}&side=${plan.side}&sl=${plan.stop}&tp=${plan.target}`)}
                        >
                          {plan.side === 'BUY' ? 'Buy' : 'Sell'}
                        </Button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={quotes.length ? 'No stocks match right now' : 'No live prices yet'}
            description={quotes.length ? 'Try another filter or a wider universe.' : 'Loading live prices…'}
          />
        )}
      </Card>

      <div className="grid gap-5 lg:grid-cols-[1fr_1fr]">
        <Card title={`Outlook: ${bySymbol(focus)?.name ?? focus}`} subtitle="Pick any stock for a full signal read">
          <div className="mb-4">
            <StockSearch kind="E" placeholder="Analyse another stock" onSelect={(i) => setSelectedSymbol(i.symbol)} />
          </div>
          <SignalPanel symbol={focus} />
        </Card>

        <Card title="Biggest news impact" subtitle="Stories with the strongest expected effect" bodyClassName="!py-1">
          {topNews.length ? (
            topNews.map((n) => {
              const t = impactLabel(n.impact)
              return (
                <Link key={n.id} to="/news" onClick={() => setSelectedNewsId(n.id)} className="list-row block">
                  <div className="min-w-0">
                    <div className="list-row-label line-clamp-2">{n.headline}</div>
                    <div className="list-row-desc">
                      {n.prediction} · {timeAgo(n.time)}
                    </div>
                  </div>
                  <Chip tone={t.tone}>{t.label}</Chip>
                </Link>
              )
            })
          ) : (
            <p className="ty-subhead py-3" style={{ color: 'var(--text-muted)' }}>
              Loading headlines…
            </p>
          )}
        </Card>
      </div>

      <p className="ty-caption px-1" style={{ color: 'var(--text-soft)' }}>
        Insights are generated automatically from market data and headlines. They can be wrong and are not investment advice.
      </p>
    </div>
  )
}
