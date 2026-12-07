import { ExternalLink } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RefreshButton } from '@/components/PageBits'
import { AlertButton, WatchButton } from '@/components/market'
import { Button, Card, Chip, EmptyState, PageHeader, Segmented } from '@/components/ui'
import { impactLabel, timeAgo } from '@/lib/format'
import { bySymbol } from '@/lib/instruments'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'

type Filter = 'all' | 'Bullish' | 'Bearish' | 'Mixed'

const biasLabel = { Up: 'May rise', Down: 'May fall', Neutral: 'Unclear' } as const

export function News() {
  const { selectedNewsId, setSelectedNewsId, setSelectedSymbol } = useAppStore()
  const news = useLiveStore((s) => s.news)
  const refreshNews = useLiveStore((s) => s.refreshNews)
  const navigate = useNavigate()
  const [filter, setFilter] = useState<Filter>('all')

  const filtered = news.filter((n) => filter === 'all' || n.impact === filter)
  const current = filtered.find((n) => n.id === selectedNewsId) || filtered[0]
  const im = current ? impactLabel(current.impact) : null

  const trade = (symbol: string, side: 'BUY' | 'SELL') => {
    setSelectedSymbol(symbol)
    navigate(`/trade?side=${side}&symbol=${symbol}`)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="News"
        subtitle="Market-moving headlines and the stocks they may affect."
        actions={<RefreshButton onClick={refreshNews} />}
      />

      <div className="scroll-x">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: 'All' },
            { id: 'Bullish', label: 'Positive' },
            { id: 'Bearish', label: 'Negative' },
            { id: 'Mixed', label: 'Mixed' },
          ]}
        />
      </div>

      {!news.length ? (
        <Card>
          <EmptyState
            title="No headlines yet"
            description="News sources may be temporarily unavailable. Try refreshing in a moment."
            action={<RefreshButton onClick={refreshNews} />}
          />
        </Card>
      ) : (
        <div className="grid gap-5 lg:grid-cols-[380px_1fr]">
          <Card
            title="Headlines"
            subtitle={`${filtered.length} ${filtered.length === 1 ? 'story' : 'stories'}`}
            bodyClassName="!p-2 max-h-[72vh] overflow-y-auto"
          >
            {filtered.length ? (
              filtered.map((n) => {
                const t = impactLabel(n.impact)
                const active = current?.id === n.id
                return (
                  <button
                    key={n.id}
                    type="button"
                    onClick={() => setSelectedNewsId(n.id)}
                    className="mb-1 w-full rounded-xl px-3 py-3 text-left transition hover:bg-[var(--surface-2)]"
                    style={active ? { background: 'var(--surface-2)' } : undefined}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                        {n.source} · {timeAgo(n.time)}
                      </span>
                      <Chip tone={t.tone}>{t.label}</Chip>
                    </div>
                    <div className="mt-1 line-clamp-3 text-[15px] font-medium leading-snug">{n.headline}</div>
                  </button>
                )
              })
            ) : (
              <EmptyState title="No stories in this category" />
            )}
          </Card>

          {current && im ? (
            <div className="space-y-5">
              <Card>
                <div className="flex flex-wrap items-center gap-2">
                  <Chip tone={im.tone}>{im.label} impact</Chip>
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
                  <a
                    className="mt-4 inline-flex items-center gap-1 text-[15px]"
                    style={{ color: 'var(--accent)' }}
                    href={current.link}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Read full article <ExternalLink size={14} />
                  </a>
                ) : null}

                {current.entities.length + current.sectors.length > 0 ? (
                  <div className="mt-5 flex flex-wrap gap-2">
                    {current.sectors.map((s) => (
                      <Chip key={s}>{s}</Chip>
                    ))}
                    {current.entities.map((e) => (
                      <Chip key={e} tone="accent">
                        {e}
                      </Chip>
                    ))}
                  </div>
                ) : null}

                <div className="mt-6 flex items-center gap-3">
                  <span className="ty-footnote shrink-0" style={{ color: 'var(--text-muted)' }}>
                    Confidence
                  </span>
                  <div className="h-1.5 flex-1 rounded-full" style={{ background: 'var(--surface-2)' }}>
                    <div
                      className="h-1.5 rounded-full"
                      style={{ width: `${current.confidence}%`, background: 'var(--accent)' }}
                    />
                  </div>
                  <span className="mono ty-footnote">{current.confidence}%</span>
                </div>
              </Card>

              <div className="grid gap-5 md:grid-cols-2">
                <Card title="Who may benefit">
                  {current.helped.length ? (
                    <ul className="space-y-1.5 ty-subhead">
                      {current.helped.map((h) => (
                        <li key={h} className="flex gap-2">
                          <span className="up">●</span>
                          {h}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="ty-subhead" style={{ color: 'var(--text-soft)' }}>
                      No clear beneficiaries identified.
                    </p>
                  )}
                </Card>
                <Card title="Who may be hurt">
                  {current.hurt.length ? (
                    <ul className="space-y-1.5 ty-subhead">
                      {current.hurt.map((h) => (
                        <li key={h} className="flex gap-2">
                          <span className="down">●</span>
                          {h}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="ty-subhead" style={{ color: 'var(--text-soft)' }}>
                      No clear negative impact identified.
                    </p>
                  )}
                </Card>
              </div>

              <Card title="Related stocks" bodyClassName="!py-1">
                {current.related.length ? (
                  current.related.map((r) => (
                    <div key={r.symbol} className="list-row">
                      <button type="button" className="min-w-0 text-left" onClick={() => navigate(`/stock/${encodeURIComponent(r.symbol)}`)}>
                        <div className="list-row-label font-medium">{bySymbol(r.symbol)?.name ?? r.symbol}</div>
                        <div className="list-row-desc">
                          {r.symbol} · {biasLabel[r.bias]}
                        </div>
                      </button>
                      <div className="flex items-center gap-1.5">
                        <WatchButton symbol={r.symbol} size="icon" />
                        <AlertButton symbol={r.symbol} />
                        <Button size="sm" variant="buy" onClick={() => trade(r.symbol, 'BUY')}>
                          Buy
                        </Button>
                        <Button size="sm" variant="sell" onClick={() => trade(r.symbol, 'SELL')}>
                          Sell
                        </Button>
                      </div>
                    </div>
                  ))
                ) : (
                  <EmptyState title="No related stocks" description="This story doesn't map to a tracked stock." />
                )}
              </Card>

              <p className="ty-caption px-1" style={{ color: 'var(--text-soft)' }}>
                Impact is estimated automatically from the headline and may be wrong. Always do your own research
                before trading.
              </p>
            </div>
          ) : null}
        </div>
      )}
    </div>
  )
}
