import { ExternalLink, Search } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { LiveBadge } from '@/components/PageBits'
import { LivePrice } from '@/components/live'
import { TomorrowChip } from '@/components/forecast'
import { useForecast } from '@/lib/forecast'
import { AlertButton, WatchButton } from '@/components/market'
import { PlanRows, ReasonList, ScoreMeter, SignalChip } from '@/components/signals'
import { Button, Card, Change, Chip, EmptyState, PageHeader, Segmented, StatCard } from '@/components/ui'
import { impactLabel, inr, timeAgo } from '@/lib/format'
import { useQuotesFor } from '@/lib/hooks'
import { bySymbol } from '@/lib/instruments'
import { marketMood, newsFor, sectorMood } from '@/lib/newsIntel'
import { quoteSignal, tradePlan } from '@/lib/signals'
import { useAppStore } from '@/store/appStore'
import { useLiveStore, type LiveQuote } from '@/store/liveStore'
import { useWatchStore } from '@/store/watchStore'
import type { NewsBias, NewsItem } from '@/types/market'

type Filter = 'all' | 'Bullish' | 'Bearish' | 'Mixed'

/** How the live price is reacting relative to what the news implies. */
function reaction(bias: NewsBias, q?: LiveQuote): { label: string; tone: 'buy' | 'sell' | 'warn' | 'default'; hint: string } {
  if (!q?.ltp) return { label: 'Awaiting price', tone: 'default', hint: 'Waiting for the live price.' }
  const ch = q.changePct
  if (bias === 'Up') {
    if (ch >= 0.5) return { label: 'Confirmed', tone: 'buy', hint: 'Price is already rising with the news. Avoid chasing; look to buy on small dips.' }
    if (ch > -0.3) return { label: 'Not priced in', tone: 'warn', hint: 'Good news but the price hasn’t moved yet. Watch for a break above the day’s high.' }
    return { label: 'Diverging', tone: 'sell', hint: 'Price is falling despite good news. Wait for the selling to stop.' }
  }
  if (bias === 'Down') {
    if (ch <= -0.5) return { label: 'Confirmed', tone: 'sell', hint: 'Price is falling with the news. Avoid fresh buying today.' }
    if (ch < 0.3) return { label: 'Not priced in', tone: 'warn', hint: 'Bad news but the price is holding. A break below the day’s low may follow.' }
    return { label: 'Resilient', tone: 'buy', hint: 'Price is rising despite bad news, which is a sign of strength.' }
  }
  return { label: 'Neutral', tone: 'default', hint: 'No directional view from this story.' }
}

function IdeaRow({ symbol, bias, direct }: { symbol: string; bias: NewsBias; direct: boolean }) {
  const navigate = useNavigate()
  const q = useLiveStore((s) => s.quoteMap[symbol])
  const news = useLiveStore((s) => s.news)
  const ins = bySymbol(symbol)
  const sig = quoteSignal(q, newsFor(symbol, news))
  const plan = ins?.kind === 'E' ? tradePlan(q, sig) : null
  const r = reaction(bias, q)
  const { forecast } = useForecast(ins?.kind === 'E' ? symbol : '')
  return (
    <div className="space-y-3 py-4" style={{ borderTop: '1px solid var(--border)' }}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <button type="button" className="min-w-0 text-left" onClick={() => navigate(`/stock/${encodeURIComponent(symbol)}`)}>
          <div className="flex items-center gap-2">
            <span className="font-semibold">{symbol}</span>
            {!direct ? <Chip>Sector peer</Chip> : null}
            <Chip tone={r.tone}>{r.label}</Chip>
          </div>
          <div className="ty-caption truncate" style={{ color: 'var(--text-soft)' }}>
            {ins?.name}
          </div>
        </button>
        <div className="text-right">
          <LivePrice value={q?.ltp} className="text-[15px]" />
          {q ? (
            <div className="text-[13px]">
              <Change pctValue={q.changePct} />
            </div>
          ) : null}
        </div>
      </div>
      <p className="ty-footnote" style={{ color: 'var(--text-muted)' }}>
        {r.hint}
      </p>
      {forecast ? (
        <div className="flex flex-wrap items-center gap-2 ty-footnote">
          <span style={{ color: 'var(--text-soft)' }}>Next session:</span>
          <TomorrowChip f={forecast} />
          <span className="mono" style={{ color: 'var(--text-muted)' }}>
            ₹{inr(forecast.horizons[0].low)} – ₹{inr(forecast.horizons[0].high)}
          </span>
        </div>
      ) : null}
      {plan && sig.tone !== 'default' ? <PlanRows plan={plan} /> : null}
      <div className="flex flex-wrap items-center gap-1.5">
        {plan ? (
          <Button
            size="sm"
            variant={plan.side === 'BUY' ? 'buy' : 'sell'}
            onClick={() => navigate(`/trade?symbol=${encodeURIComponent(symbol)}&side=${plan.side}&sl=${plan.stop}&tp=${plan.target}`)}
          >
            Plan a {plan.side === 'BUY' ? 'buy' : 'sell'}
          </Button>
        ) : null}
        <SignalChip signal={sig} />
        <span className="flex-1" />
        <WatchButton symbol={symbol} size="icon" />
        <AlertButton symbol={symbol} />
      </div>
    </div>
  )
}

function StoryRow({ n, active, onClick }: { n: NewsItem; active: boolean; onClick: () => void }) {
  const t = impactLabel(n.impact)
  return (
    <button
      type="button"
      onClick={onClick}
      className="mb-1 w-full rounded-xl px-3 py-3 text-left transition hover:bg-[var(--surface-2)]"
      style={active ? { background: 'var(--surface-2)' } : undefined}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="ty-caption truncate" style={{ color: 'var(--text-soft)' }}>
          {(n.sources && n.sources.length > 1 ? `${n.sources.length} sources · ${n.sources.slice(0,3).join(", ")}` : n.source)} · {timeAgo(n.time)} · {n.category}
        </span>
        <Chip tone={t.tone}>{t.label}</Chip>
      </div>
      <div className="mt-1 line-clamp-3 text-[15px] font-medium leading-snug">{n.headline}</div>
      {n.entities.length ? (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {n.entities.slice(0, 4).map((s) => (
            <span key={s} className="mono rounded-md px-1.5 py-0.5 text-[11px]" style={{ background: 'var(--surface-2)', color: 'var(--text-muted)' }}>
              {s}
            </span>
          ))}
        </div>
      ) : null}
    </button>
  )
}

export function News() {
  const navigate = useNavigate()
  const { selectedNewsId, setSelectedNewsId } = useAppStore()
  const { news, refreshNews, newsAt, positions, holdings } = useLiveStore()
  const watchLists = useWatchStore((s) => s.lists)
  const watchSymbols = useMemo(() => watchLists.flatMap((l) => l.symbols), [watchLists])
  const [filter, setFilter] = useState<Filter>('all')
  const [category, setCategory] = useState('all')
  const [sector, setSector] = useState('')
  const [query, setQuery] = useState('')
  const [mine, setMine] = useState(false)
  const detailRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!news.length) refreshNews()
  }, [news.length, refreshNews])

  const my = useMemo(() => {
    const s = new Set(watchSymbols)
    for (const p of positions) s.add(String(p.tradingsymbol).replace(/-(EQ|BE)$/, ''))
    for (const h of holdings) s.add(String(h.tradingsymbol).replace(/-(EQ|BE)$/, ''))
    return s
  }, [watchSymbols, positions, holdings])

  const categories = useMemo(() => [...new Set(news.map((n) => n.category))].sort(), [news])
  const mood = marketMood(news)
  const sectors = sectorMood(news).slice(0, 10)

  const filtered = news.filter((n) => {
    if (filter !== 'all' && n.impact !== filter) return false
    if (category !== 'all' && n.category !== category) return false
    if (sector && !n.sectors.includes(sector)) return false
    if (mine && !n.related.some((r) => my.has(r.symbol))) return false
    if (query) {
      const q = query.toLowerCase()
      if (!n.headline.toLowerCase().includes(q) && !n.entities.some((e) => e.toLowerCase().includes(q))) return false
    }
    return true
  })
  const current =
    filtered.find((n) => n.id === selectedNewsId) ||
    filtered.find((n) => n.impact !== 'Noise' && n.related.length) ||
    filtered.find((n) => n.impact !== 'Noise') ||
    filtered[0]
  const im = current ? impactLabel(current.impact) : null

  const inNews = useMemo(() => {
    const syms = [...new Set(news.flatMap((n) => n.related.filter((r) => r.direct).map((r) => r.symbol)))].filter((s) => bySymbol(s)?.kind === 'E')
    return syms
      .map((s) => ({ symbol: s, view: newsFor(s, news) }))
      .filter((x) => x.view.bias !== 'Neutral')
      .sort((a, b) => Math.abs(b.view.score) - Math.abs(a.view.score))
      .slice(0, 8)
  }, [news])

  const quoteSymbols = useMemo(
    () => [...new Set([...(current?.related.map((r) => r.symbol) ?? []), ...inNews.map((x) => x.symbol)])],
    [current, inNews],
  )
  const { quoteMap } = useQuotesFor(quoteSymbols, 15000)

  const select = (id: string) => {
    setSelectedNewsId(id)
    if (window.innerWidth < 1024) setTimeout(() => detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 30)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="News"
        subtitle={`Market-moving headlines, what they may do to prices, and trade ideas.${newsAt ? ` Updated ${timeAgo(new Date(newsAt).toISOString()).toLowerCase()}.` : ''}`}
        actions={<LiveBadge kind="news" />}
      />

      {news.length ? (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            <StatCard label="News mood" value={mood.label} tone={mood.avg >= 1 ? 'up' : mood.avg <= -1 ? 'down' : undefined} foot={`Average score ${mood.avg > 0 ? '+' : ''}${mood.avg}`} />
            <StatCard label="Positive" value={String(mood.up)} tone="up" foot="Stories likely to lift prices" />
            <StatCard label="Negative" value={String(mood.down)} tone="down" foot="Stories likely to weigh on prices" />
            <StatCard label="Stories" value={String(news.length)} foot={`${mood.neutral} with no clear impact`} />
          </div>

          {sectors.length ? (
            <Card title="Sector sentiment" subtitle="Tap a sector to see its stories">
              <div className="flex flex-wrap gap-2">
                {sectors.map((s) => (
                  <button
                    key={s.sector}
                    type="button"
                    onClick={() => setSector(sector === s.sector ? '' : s.sector)}
                    className={clsx('rounded-full px-3 py-1.5 text-[13px] font-medium transition', sector === s.sector && 'ring-2 ring-[var(--accent)]')}
                    style={{
                      background: s.score >= 2 ? 'var(--buy-soft, rgba(52,199,89,.14))' : s.score <= -2 ? 'var(--sell-soft, rgba(255,59,48,.12))' : 'var(--surface-2)',
                      color: s.score >= 2 ? 'var(--buy)' : s.score <= -2 ? 'var(--sell)' : 'var(--text-muted)',
                    }}
                  >
                    {s.sector} · {s.count}
                    {s.score ? ` · ${s.score > 0 ? '+' : ''}${s.score}` : ''}
                  </button>
                ))}
              </div>
            </Card>
          ) : null}

          {inNews.length ? (
            <Card title="Stocks in the news" subtitle="Strongest news-driven sentiment, checked against live prices" bodyClassName="!py-1">
              <div className="grid gap-x-6 md:grid-cols-2">
                {inNews.map(({ symbol, view }) => {
                  const q = quoteMap[symbol]
                  const r = reaction(view.bias, q)
                  return (
                    <button
                      key={symbol}
                      type="button"
                      className="list-row w-full text-left"
                      onClick={() => navigate(`/stock/${encodeURIComponent(symbol)}`)}
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="list-row-label font-medium">{symbol}</span>
                          <Chip tone={view.bias === 'Up' ? 'buy' : 'sell'}>{view.bias === 'Up' ? 'Positive' : 'Negative'}</Chip>
                          <Chip tone={r.tone}>{r.label}</Chip>
                        </div>
                        <div className="list-row-desc truncate">{view.latest?.headline}</div>
                      </div>
                      <div className="w-24 shrink-0 text-right">
                        <LivePrice value={q?.ltp} className="text-[15px]" />
                        {q ? (
                          <div className="text-[13px]">
                            <Change pctValue={q.changePct} />
                          </div>
                        ) : null}
                      </div>
                    </button>
                  )
                })}
              </div>
            </Card>
          ) : null}
        </>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <div className="scroll-x">
          <Segmented
            value={filter}
            onChange={setFilter}
            options={[
              { id: 'all', label: 'All' },
              { id: 'Bullish', label: `Positive (${mood.up})` },
              { id: 'Bearish', label: `Negative (${mood.down})` },
              { id: 'Mixed', label: 'Mixed' },
            ]}
          />
        </div>
        <select className="field !h-9 !w-auto !py-0 text-[14px]" value={category} onChange={(e) => setCategory(e.target.value)}>
          <option value="all">All topics</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button
          type="button"
          className={clsx('chip !h-9 !px-3', mine && '!bg-[var(--accent)] !text-white')}
          onClick={() => setMine((v) => !v)}
          title="Stories about your watchlists, positions and holdings"
        >
          My stocks
        </button>
        {sector ? (
          <button type="button" className="chip !h-9 !px-3" onClick={() => setSector('')}>
            {sector} ✕
          </button>
        ) : null}
        <div className="relative ml-auto w-full sm:w-64">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-soft)' }} />
          <input className="field !h-9 !pl-9 text-[14px]" placeholder="Filter headlines or symbols" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>
      </div>

      {!news.length ? (
        <Card>
          <EmptyState
            title="Loading headlines"
            description="Stories are pulled from many Indian and global business feeds, then merged when the same headline appears on more than one channel."
            action={<LiveBadge kind="news" />}
          />
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[400px_1fr]">
          <Card
            title="Headlines"
            subtitle={`${filtered.length} ${filtered.length === 1 ? 'story' : 'stories'}`}
            bodyClassName="!p-2 max-h-[52vh] lg:max-h-[78vh] overflow-y-auto"
          >
            {filtered.length ? (
              filtered.map((n) => <StoryRow key={n.id} n={n} active={current?.id === n.id} onClick={() => select(n.id)} />)
            ) : (
              <EmptyState title="No stories match these filters" />
            )}
          </Card>

          {current && im ? (
            <div ref={detailRef} className="scroll-mt-20 space-y-5">
              <Card>
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tone={im.tone}>{im.label} impact</Chip>
                  <Chip>{current.category}</Chip>
                  <span className="ty-footnote" style={{ color: 'var(--text-soft)' }}>
                    {current.source} · {timeAgo(current.time)}
                  </span>
                </div>
                <h2 className="ty-title2 mt-3">{current.headline}</h2>
                {current.summary ? (
                  <p className="ty-body mt-3" style={{ color: 'var(--text-muted)' }}>
                    {current.summary}
                  </p>
                ) : null}
                {current.link ? (
                  <a className="mt-4 inline-flex items-center gap-1 text-[15px]" style={{ color: 'var(--accent)' }} href={current.link} target="_blank" rel="noreferrer">
                    Read full article <ExternalLink size={14} />
                  </a>
                ) : null}
              </Card>

              <Card title="Prediction" subtitle={`Horizon: ${current.horizon}`}>
                <p className="ty-headline">{current.prediction}</p>
                <div className="mt-4 space-y-2">
                  <div className="flex justify-between ty-caption" style={{ color: 'var(--text-soft)' }}>
                    <span>Negative</span>
                    <span>Sentiment {current.score > 0 ? '+' : ''}{current.score}</span>
                    <span>Positive</span>
                  </div>
                  <ScoreMeter score={current.score * 10} />
                </div>
                <div className="mt-5 grid gap-5 md:grid-cols-2">
                  <div>
                    <div className="ty-footnote mb-2 font-medium">Why</div>
                    <ReasonList reasons={current.reasons} />
                  </div>
                  <div className="space-y-3">
                    <div>
                      <div className="ty-footnote mb-1 font-medium">Confidence</div>
                      <div className="flex items-center gap-3">
                        <div className="h-1.5 flex-1 rounded-full" style={{ background: 'var(--surface-2)' }}>
                          <div className="h-1.5 rounded-full" style={{ width: `${current.confidence}%`, background: 'var(--accent)' }} />
                        </div>
                        <span className="mono ty-footnote">{current.confidence}%</span>
                      </div>
                    </div>
                    {current.sectors.length ? (
                      <div>
                        <div className="ty-footnote mb-1 font-medium">Sectors affected</div>
                        <div className="flex flex-wrap gap-1.5">
                          {current.sectors.map((s) => (
                            <Chip key={s} tone={current.impact === 'Bullish' ? 'buy' : current.impact === 'Bearish' ? 'sell' : 'default'}>
                              {s}
                            </Chip>
                          ))}
                        </div>
                      </div>
                    ) : null}
                  </div>
                </div>
              </Card>

              <Card title="Trade ideas from this story" subtitle="Each stock is checked against its live price">
                {current.related.length ? (
                  <div className="-mt-4">
                    {current.related.map((r) => (
                      <IdeaRow key={r.symbol} symbol={r.symbol} bias={r.bias} direct={r.direct} />
                    ))}
                  </div>
                ) : (
                  <EmptyState title="No stocks linked" description="This story doesn’t mention a listed company or a sector we can map." />
                )}
              </Card>

              <p className="ty-caption px-1" style={{ color: 'var(--text-soft)' }}>
                Impact and ideas are estimated automatically from the headline and live prices. They can be wrong and are not investment
                advice. Always check the full story and use a stop-loss.
              </p>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
