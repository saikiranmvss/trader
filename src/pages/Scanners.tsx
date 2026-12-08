import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LiveBadge } from '@/components/PageBits'
import { UniverseSelect, WatchButton } from '@/components/market'
import { LivePrice } from '@/components/live'
import { Button, Card, Change, Chip, EmptyState, PageHeader, Segmented } from '@/components/ui'
import { breadth, classifyQuote, runScan, SCAN_META, type ScanId } from '@/lib/classify'
import { compact, inr } from '@/lib/format'
import { useQuotesFor } from '@/lib/hooks'
import { bySymbol, stocksByTier, useInstrumentsReady } from '@/lib/instruments'

const SCANS = Object.keys(SCAN_META) as ScanId[]

export function ScannersPage() {
  const ready = useInstrumentsReady()
  const navigate = useNavigate()
  const [tier, setTier] = useState(2)
  const [scan, setScan] = useState<ScanId>('leaders')
  const universe = useMemo(() => stocksByTier(tier).map((i) => i.symbol), [tier, ready])
  const { quotes, loading } = useQuotesFor(universe)
  const rows = useMemo(() => runScan(quotes, scan), [quotes, scan])
  const b = breadth(quotes)
  const meta = SCAN_META[scan]

  return (
    <div className="space-y-5">
      <PageHeader
        title="Scanners"
        subtitle="Rule-based market classifications from live prices — gaps, circuits, VWAP, 52-week levels. Not AI predictions."
        actions={
          <>
            <LiveBadge />
            <UniverseSelect value={tier} onChange={setTier} />
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Card>
          <div className="stat-label">Universe live</div>
          <div className="stat-value">{b.n}</div>
          <div className="ty-caption" style={{ color: 'var(--text-soft)' }}>
            of {universe.length} subscribed
          </div>
        </Card>
        <Card>
          <div className="stat-label">Advancing</div>
          <div className="stat-value up">{b.up}</div>
        </Card>
        <Card>
          <div className="stat-label">Declining</div>
          <div className="stat-value down">{b.down}</div>
        </Card>
        <Card>
          <div className="stat-label">Avg move</div>
          <div className={`stat-value ${b.avg > 0 ? 'up' : b.avg < 0 ? 'down' : ''}`}>
            {b.n ? `${b.avg >= 0 ? '+' : '−'}${Math.abs(b.avg).toFixed(2)}%` : '—'}
          </div>
        </Card>
      </div>

      <div className="scroll-x -mx-1 px-1">
        <Segmented value={scan} onChange={setScan} options={SCANS.map((id) => ({ id, label: SCAN_META[id].title }))} />
      </div>

      <Card
        title={meta.title}
        subtitle={meta.hint}
        action={loading ? <span className="ty-caption" style={{ color: 'var(--text-soft)' }}>Updating…</span> : null}
        bodyClassName="!pt-0"
      >
        {rows.length ? (
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th className="w-8">#</th>
                  <th>Stock</th>
                  <th className="num">Price</th>
                  <th className="num">Day</th>
                  <th className="hidden md:table-cell">Tags</th>
                  <th className="num hidden sm:table-cell">Volume</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((q, i) => {
                  const tags = classifyQuote(q).slice(0, 3)
                  return (
                    <tr key={q.symbol} className="cursor-pointer" onClick={() => navigate(`/stock/${encodeURIComponent(q.symbol)}`)}>
                      <td style={{ color: 'var(--text-soft)' }}>{i + 1}</td>
                      <td>
                        <div className="font-medium">{q.symbol}</div>
                        <div className="ty-caption max-w-[200px] truncate" style={{ color: 'var(--text-soft)' }}>
                          {bySymbol(q.symbol)?.name}
                        </div>
                      </td>
                      <td className="num">
                        <LivePrice value={q.ltp} />
                      </td>
                      <td className="num">
                        <Change pctValue={q.changePct} />
                      </td>
                      <td className="hidden md:table-cell">
                        <div className="flex flex-wrap gap-1">
                          {tags.map((t) => (
                            <Chip key={t.id} tone={t.tone} className="!text-[11px]">
                              {t.label}
                            </Chip>
                          ))}
                        </div>
                      </td>
                      <td className="num mono hidden sm:table-cell">{compact(q.volume)}</td>
                      <td className="num" onClick={(e) => e.stopPropagation()}>
                        <div className="flex justify-end gap-1">
                          <Button size="sm" variant="buy" className="!px-3" onClick={() => navigate(`/trade?side=BUY&symbol=${encodeURIComponent(q.symbol)}`)}>
                            B
                          </Button>
                          <WatchButton symbol={q.symbol} size="icon" />
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title={loading ? 'Loading live prices…' : 'Nothing matches this scan right now'}
            description={!loading ? 'Try another scan or a wider universe.' : undefined}
          />
        )}
      </Card>

      <Card title="How these scans work">
        <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
          Every row is classified with fixed rules on the live quote: day change, open vs previous close (gaps), distance to
          52-week highs/lows, VWAP, and circuit bands. No language model and no “tomorrow” model — just labels you can check
          against the tape.
        </p>
      </Card>
    </div>
  )
}
