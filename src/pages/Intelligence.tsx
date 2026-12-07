import { Link, useNavigate } from 'react-router-dom'
import { IndexStrip } from '@/components/IndexStrip'
import { ConnectNotice } from '@/components/PageBits'
import { Button, Card, Change, Chip, EmptyState, ListRow, PageHeader, Segmented } from '@/components/ui'
import { compact, impactLabel, inr, pct, timeAgo } from '@/lib/format'
import { bySymbol } from '@/lib/instruments'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'

export function Intelligence() {
  const { selectedSymbol, setSelectedSymbol } = useAppStore()
  const { quotes, news, indices } = useLiveStore()
  const navigate = useNavigate()
  const q = quotes.find((x) => x.symbol === selectedSymbol) || quotes[0]
  const nifty = indices.find((i) => i.symbol === 'NIFTY')

  const bias = !nifty
    ? null
    : nifty.changePct > 0.2
      ? { label: 'Positive', tone: 'buy' as const, text: 'The Nifty 50 is up meaningfully today. Momentum favours buyers.' }
      : nifty.changePct < -0.2
        ? { label: 'Negative', tone: 'sell' as const, text: 'The Nifty 50 is down meaningfully today. Be cautious with new buys.' }
        : { label: 'Neutral', tone: 'default' as const, text: 'The Nifty 50 is flat. There is no strong direction yet.' }

  const advancers = quotes.filter((x) => x.changePct > 0).length
  const decliners = quotes.filter((x) => x.changePct < 0).length

  const range = q && q.high > q.low ? ((q.ltp - q.low) / (q.high - q.low)) * 100 : null

  return (
    <div className="space-y-5">
      <PageHeader title="Insights" subtitle="Signals derived from live prices and today's news." />

      <ConnectNotice />

      <IndexStrip />

      <div className="grid gap-5 lg:grid-cols-3">
        <Card title="Market mood">
          {bias && nifty ? (
            <>
              <div className="flex items-center gap-2">
                <Chip tone={bias.tone}>{bias.label}</Chip>
                <span className="mono ty-footnote" style={{ color: 'var(--text-muted)' }}>
                  Nifty 50 {pct(nifty.changePct)}
                </span>
              </div>
              <p className="ty-subhead mt-3" style={{ color: 'var(--text-muted)' }}>
                {bias.text}
              </p>
            </>
          ) : (
            <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
              Available once index prices load.
            </p>
          )}
        </Card>

        <Card title="Breadth" subtitle="Across tracked stocks">
          {quotes.length ? (
            <>
              <div className="flex items-baseline gap-4">
                <span className="stat-value up">{advancers} up</span>
                <span className="stat-value down">{decliners} down</span>
              </div>
              <div className="mt-4 flex h-1.5 overflow-hidden rounded-full" style={{ background: 'var(--surface-2)' }}>
                <div style={{ width: `${(advancers / quotes.length) * 100}%`, background: 'var(--buy)' }} />
                <div style={{ width: `${(decliners / quotes.length) * 100}%`, background: 'var(--sell)' }} />
              </div>
            </>
          ) : (
            <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
              Available once stock prices load.
            </p>
          )}
        </Card>

        <Card
          title="What matters now"
          action={
            <Link to="/news" className="text-[14px]" style={{ color: 'var(--accent)' }}>
              All news
            </Link>
          }
          bodyClassName="!py-1"
        >
          {news.length ? (
            news.slice(0, 3).map((n) => {
              const t = impactLabel(n.impact)
              return (
                <div key={n.id} className="list-row">
                  <div className="min-w-0">
                    <div className="list-row-label line-clamp-2">{n.headline}</div>
                    <div className="list-row-desc">{timeAgo(n.time)}</div>
                  </div>
                  <Chip tone={t.tone}>{t.label}</Chip>
                </div>
              )
            })
          ) : (
            <p className="ty-subhead py-3" style={{ color: 'var(--text-muted)' }}>
              Loading headlines…
            </p>
          )}
        </Card>
      </div>

      <Card
        title={q ? `${bySymbol(q.symbol)?.name ?? q.symbol}` : 'Stock snapshot'}
        subtitle={q ? `${q.symbol} · ${q.exchange}` : undefined}
        action={
          q ? (
            <Button size="sm" variant="primary" onClick={() => navigate(`/trade?symbol=${q.symbol}`)}>
              Trade {q.symbol}
            </Button>
          ) : null
        }
      >
        {quotes.length ? (
          <div className="scroll-x mb-5">
            <Segmented
              value={q?.symbol ?? ''}
              onChange={setSelectedSymbol}
              options={quotes.slice(0, 10).map((s) => ({ id: s.symbol, label: s.symbol }))}
            />
          </div>
        ) : null}

        {q ? (
          <div className="grid gap-6 md:grid-cols-[1fr_1fr]">
            <div>
              <div className="mono text-[34px] font-semibold leading-none tracking-[-0.03em]">{inr(q.ltp)}</div>
              <div className="mt-2 text-[15px]">
                <Change value={q.change} pctValue={q.changePct} />
              </div>
              {range !== null ? (
                <div className="mt-6">
                  <div className="flex justify-between ty-caption" style={{ color: 'var(--text-soft)' }}>
                    <span>Day low {inr(q.low)}</span>
                    <span>Day high {inr(q.high)}</span>
                  </div>
                  <div className="relative mt-2 h-1.5 rounded-full" style={{ background: 'var(--surface-2)' }}>
                    <div
                      className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
                      style={{ left: `${range}%`, background: 'var(--surface)', borderColor: 'var(--accent)' }}
                    />
                  </div>
                  <p className="ty-footnote mt-3" style={{ color: 'var(--text-muted)' }}>
                    Trading in the {range > 66 ? 'upper' : range < 33 ? 'lower' : 'middle'} third of today's range.
                  </p>
                </div>
              ) : null}
            </div>
            <div className="rounded-2xl px-4" style={{ background: 'var(--surface-2)' }}>
              <ListRow label="Open">{inr(q.open)}</ListRow>
              <ListRow label="Previous close">{inr(q.prevClose)}</ListRow>
              <ListRow label="Gap at open">{pct(q.prevClose ? ((q.open - q.prevClose) / q.prevClose) * 100 : 0)}</ListRow>
              <ListRow label="Volume">{compact(q.volume)}</ListRow>
            </div>
          </div>
        ) : (
          <EmptyState title="No stock data yet" description="Connect Angel One to see live stock details." />
        )}
      </Card>

      <p className="ty-caption px-1" style={{ color: 'var(--text-soft)' }}>
        Insights are generated automatically from market data. They are not investment advice.
      </p>
    </div>
  )
}
