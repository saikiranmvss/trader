import { ChevronRight } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { StockLine } from '@/components/market'
import { useNow, useQuotesFor } from '@/lib/hooks'
import { SignalChip } from '@/components/signals'
import { marketMood, newsFor } from '@/lib/newsIntel'
import { quoteSignal, tradePlan } from '@/lib/signals'
import { IndexStrip } from '@/components/IndexStrip'
import { ConnectNotice, ErrorNotice, LiveBadge } from '@/components/PageBits'
import { Button, Card, Change, Chip, EmptyState, ListRow, PageHeader, StatCard } from '@/components/ui'
import { impactLabel, inr, marketCountdown, money, signedMoney, timeAgo, toNum } from '@/lib/format'
import { bySymbol, stocksByTier, useInstrumentsReady } from '@/lib/instruments'
import { useAppStore } from '@/store/appStore'
import { paperPositions, usePaperStore } from '@/store/paperStore'
import { useLiveStore } from '@/store/liveStore'
import { nextTradingDay, useForecasts, type Forecast } from '@/lib/forecast'
import { OutlookTiles, sessionLabel, TomorrowChip } from '@/components/forecast'
import { GlobalCues } from '@/components/live'

function greeting() {
  const h = Number(
    new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata', hour: 'numeric', hour12: false }),
  )
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

function ViewAll({ to }: { to: string }) {
  return (
    <Link to={to} className="inline-flex items-center gap-0.5 text-[14px]" style={{ color: 'var(--accent)' }}>
      View all <ChevronRight size={14} />
    </Link>
  )
}

export function Home() {
  const navigate = useNavigate()
  const { risk, setSelectedSymbol } = useAppStore()
  const { quotes, news, positions, holdings, rms } = useLiveStore()

  const tradeMode = useAppStore((s) => s.tradeMode)
  const quoteMap = useLiveStore((s) => s.quoteMap)
  const paper = paperPositions(usePaperStore((s) => s.fills))
  const isPaper = tradeMode === 'paper'
  const dayPnl = isPaper
    ? paper.reduce((s, p) => s + p.realized + (p.netQty ? ((quoteMap[p.symbol]?.ltp ?? p.avgPrice) - p.avgPrice) * p.netQty : 0), 0)
    : positions.reduce((s: number, p: any) => s + (toNum(p.pnl) || toNum(p.unrealised) || 0), 0)
  const openPositions = isPaper ? paper.filter((p) => p.netQty).length : positions.filter((p: any) => toNum(p.netqty) !== 0).length
  const hasPnl = isPaper ? paper.length > 0 : positions.length > 0
  const holdingsValue = holdings.reduce(
    (s: number, h: any) => s + (toNum(h.ltp) || 0) * (toNum(h.quantity) || 0),
    0,
  )
  const holdingsPnl = holdings.reduce((s: number, h: any) => s + (toNum(h.profitandloss) || 0), 0)

  useNow(30000)
  const ready = useInstrumentsReady()
  const nifty50 = useMemo(() => stocksByTier(1).map((i) => i.symbol), [ready])
  const { quotes: n50 } = useQuotesFor(nifty50, 30000)
  const ranked = [...n50].filter((q) => q.ltp).sort((a, b) => b.changePct - a.changePct)
  const gainers = ranked.slice(0, 5)
  const losers = ranked.slice(-5).reverse()
  const advancing = ranked.filter((q) => q.changePct > 0).length

  const ideas = useMemo(() => {
    const scored = n50
      .filter((q) => q.ltp)
      .map((q) => {
        const sig = quoteSignal(q, newsFor(q.symbol, news))
        return { q, sig, plan: tradePlan(q, sig) }
      })
      .filter((x) => x.sig.tone !== 'default')
    const bulls = scored.filter((x) => x.sig.score > 0).sort((a, b) => b.sig.score - a.sig.score).slice(0, 3)
    const bears = scored.filter((x) => x.sig.score < 0).sort((a, b) => a.sig.score - b.sig.score).slice(0, 3)
    return [...bulls, ...bears]
  }, [n50, news])
  const mood = marketMood(news)
  const { forecasts } = useForecasts(nifty50)
  const tomorrow = useMemo(() => {
    const all = Object.values(forecasts).filter((f): f is Forecast => Boolean(f))
    const ups = all.filter((f) => f.pUp > 0.52).sort((a, b) => b.pUp - a.pUp).slice(0, 4)
    const downs = all.filter((f) => f.pUp < 0.48).sort((a, b) => a.pUp - b.pUp).slice(0, 4)
    return [...ups, ...downs]
  }, [forecasts])

  return (
    <div className="space-y-5">
      <PageHeader
        title={greeting()}
        subtitle={`${marketCountdown()} · Here's how the market and your portfolio look today.`}
        actions={<LiveBadge />}
      />

      <ConnectNotice />
      <ErrorNotice />

      <IndexStrip />

      <Card
        title={`Outlook for ${sessionLabel(nextTradingDay())}`}
        subtitle="Next-session estimate from recent price behaviour, India VIX, overnight US markets and news mood"
        action={<ViewAll to="/forecast" />}
      >
        <OutlookTiles symbols={['NIFTY', 'BANKNIFTY', 'SENSEX']} />
        <div className="mt-4">
          <div className="mb-2 ty-footnote font-medium">Global cues, streaming</div>
          <GlobalCues compact />
        </div>
      </Card>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard
          label={isPaper ? 'Paper P&L' : "Today's P&L"}
          value={hasPnl ? signedMoney(dayPnl, 0) : '—'}
          tone={dayPnl > 0 ? 'up' : dayPnl < 0 ? 'down' : undefined}
          foot={isPaper ? 'All paper trades, at live prices' : 'From open and closed positions'}
        />
        <StatCard
          label="Available funds"
          value={rms ? money(rms.availablecash ?? rms.net, 0) : '—'}
          foot="Cash available to trade"
        />
        <StatCard
          label="Holdings value"
          value={holdings.length ? money(holdingsValue, 0) : '—'}
          foot={holdings.length ? `${signedMoney(holdingsPnl, 0)} overall` : 'No holdings yet'}
        />
        <StatCard label="Open positions" value={String(openPositions)} foot={`Limit: ${risk.maxPositions}`} />
      </div>

      <Card
        title="Today's ideas"
        subtitle={`Strongest setups in the Nifty 50 from live price action and news · News mood: ${mood.label.toLowerCase()}`}
        action={<ViewAll to="/movers" />}
        bodyClassName="!py-1"
      >
        {ideas.length ? (
          <div className="grid gap-x-6 md:grid-cols-2">
            {ideas.map(({ q, sig, plan }) => (
              <div key={q.symbol} className="list-row">
                <button type="button" className="min-w-0 flex-1 text-left" onClick={() => navigate(`/stock/${encodeURIComponent(q.symbol)}`)}>
                  <div className="flex items-center gap-2">
                    <span className="list-row-label font-medium">{q.symbol}</span>
                    <SignalChip signal={sig} />
                  </div>
                  <div className="list-row-desc truncate">{sig.reasons[0]?.text}</div>
                </button>
                <div className="w-20 shrink-0 text-right">
                  <div className="mono text-[15px]">{inr(q.ltp)}</div>
                  <div className="text-[13px]">
                    <Change pctValue={q.changePct} />
                  </div>
                </div>
                {plan ? (
                  <Button
                    size="sm"
                    variant={plan.side === 'BUY' ? 'buy' : 'sell'}
                    onClick={() => navigate(`/trade?symbol=${encodeURIComponent(q.symbol)}&side=${plan.side}&sl=${plan.stop}&tp=${plan.target}`)}
                  >
                    {plan.side === 'BUY' ? 'Buy' : 'Sell'}
                  </Button>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            title="No ideas yet"
            description={n50.length ? 'No strong setups right now. Check back as the market moves.' : 'Loading live prices…'}
          />
        )}
        <p className="ty-caption pb-3 pt-1" style={{ color: 'var(--text-soft)' }}>
          Automated ideas, not advice. Always use a stop-loss.
        </p>
      </Card>

      <Card
        title="Likely to move next session"
        subtitle="Nifty 50 stocks with the strongest statistical tilt for the next close"
        action={<ViewAll to="/forecast" />}
        bodyClassName="!py-1"
      >
        {tomorrow.length ? (
          <div className="grid gap-x-6 md:grid-cols-2">
            {tomorrow.map((f) => (
              <StockLine
                key={f.symbol}
                symbol={f.symbol}
                name={f.factors[0]?.text ?? bySymbol(f.symbol)?.name}
                ltp={quoteMap[f.symbol]?.ltp}
                changePct={quoteMap[f.symbol]?.changePct}
                right={<TomorrowChip f={f} showRange />}
              />
            ))}
          </div>
        ) : (
          <EmptyState title="Building forecasts" description="Loading a year of daily prices for the Nifty 50." />
        )}
      </Card>

      <div className="grid gap-5 md:grid-cols-2">
        <Card
          title="Top gainers"
          subtitle={ranked.length ? `Nifty 50 · ${advancing} up, ${ranked.length - advancing} down` : 'Nifty 50'}
          action={<ViewAll to="/movers" />}
          bodyClassName="!py-1"
        >
          {gainers.length ? (
            gainers.map((q) => <StockLine key={q.symbol} symbol={q.symbol} name={bySymbol(q.symbol)?.name} ltp={q.ltp} changePct={q.changePct} />)
          ) : (
            <EmptyState title="No prices yet" description="Loading live prices…" />
          )}
        </Card>
        <Card title="Top losers" subtitle="Nifty 50" action={<ViewAll to="/movers" />} bodyClassName="!py-1">
          {losers.length ? (
            losers.map((q) => <StockLine key={q.symbol} symbol={q.symbol} name={bySymbol(q.symbol)?.name} ltp={q.ltp} changePct={q.changePct} />)
          ) : (
            <EmptyState title="No prices yet" description="Loading live prices…" />
          )}
        </Card>
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <Card title="Watchlist" action={<ViewAll to="/watchlists" />} bodyClassName="!py-1">
          {quotes.length ? (
            quotes.slice(0, 8).map((q) => (
              <button
                key={q.symbol}
                type="button"
                className="list-row w-full text-left"
                onClick={() => {
                  setSelectedSymbol(q.symbol)
                  navigate(`/stock/${encodeURIComponent(q.symbol)}`)
                }}
              >
                <div className="min-w-0">
                  <div className="list-row-label font-medium">{q.symbol}</div>
                  <div className="list-row-desc truncate">{bySymbol(q.symbol)?.name}</div>
                </div>
                <div className="text-right">
                  <div className="mono text-[15px]">{inr(q.ltp)}</div>
                  <div className="text-[13px]">
                    <Change pctValue={q.changePct} />
                  </div>
                </div>
              </button>
            ))
          ) : (
            <EmptyState title="No prices yet" description="Add stocks to your watchlist to track them live." />
          )}
        </Card>

        <Card title="Top stories" action={<ViewAll to="/news" />} bodyClassName="!py-1">
          {news.length ? (
            [...news.filter((n) => n.impact !== 'Noise'), ...news.filter((n) => n.impact === 'Noise')]
              .slice(0, 12)
              .sort((a, b) => Math.abs(b.score) - Math.abs(a.score))
              .slice(0, 5)
              .map((n) => {
              const im = impactLabel(n.impact)
              return (
                <Link key={n.id} to="/news" onClick={() => useAppStore.getState().setSelectedNewsId(n.id)} className="list-row block">
                  <div className="min-w-0">
                    <div className="list-row-label line-clamp-2 font-medium">{n.headline}</div>
                    <div className="list-row-desc">
                      {n.impact !== 'Noise' ? `${n.prediction} · ` : ''}
                      {timeAgo(n.time)}
                    </div>
                  </div>
                  <Chip tone={im.tone}>{im.label}</Chip>
                </Link>
              )
            })
          ) : (
            <EmptyState title="Loading headlines" description="Fetching the latest market news." />
          )}
        </Card>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <Card title="Quick actions">
          <div className="grid grid-cols-2 gap-2">
            <Button variant="buy" onClick={() => navigate('/trade?side=BUY')}>
              Buy
            </Button>
            <Button variant="sell" onClick={() => navigate('/trade?side=SELL')}>
              Sell
            </Button>
            <Button onClick={() => navigate('/stocks')}>All stocks</Button>
            <Button onClick={() => navigate('/sectors')}>Sectors</Button>
            <Button onClick={() => navigate('/positions')}>Positions</Button>
            <Button onClick={() => navigate('/orders')}>Orders</Button>
            <Button onClick={() => navigate('/alerts')}>Price alerts</Button>
            <Button onClick={() => navigate('/tools')}>Calculators</Button>
          </div>
          <p className="ty-caption mt-3" style={{ color: 'var(--text-soft)' }}>
            Shortcuts: / search · B buy · S sell · W watchlists · M movers · P positions
          </p>
        </Card>

        <Card
          title="Risk limits"
          action={
            <Link to="/settings" className="text-[14px]" style={{ color: 'var(--accent)' }}>
              Edit
            </Link>
          }
          bodyClassName="!py-1"
        >
          <ListRow label="Daily loss limit">{money(risk.maxDailyLoss, 0)}</ListRow>
          <ListRow label="Risk per trade">{risk.maxRiskPct}% of daily limit</ListRow>
          <ListRow label="Stop-loss">{risk.strictStopLoss ? 'Required' : 'Optional'}</ListRow>
          <ListRow label="New orders">{risk.killSwitch ? 'Paused' : 'Allowed'}</ListRow>
        </Card>
      </div>
    </div>
  )
}
