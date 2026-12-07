import { Search } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ConnectNotice } from '@/components/PageBits'
import { WatchButton } from '@/components/market'
import { Button, Card, Change, EmptyState, PageHeader, Segmented } from '@/components/ui'
import { compact, inr } from '@/lib/format'
import { allInstruments, industries, useInstrumentsReady } from '@/lib/instruments'
import { useQuotesFor } from '@/lib/hooks'

const PAGE = 25

export function StocksPage() {
  const ready = useInstrumentsReady()
  const navigate = useNavigate()
  const [q, setQ] = useState('')
  const [exchange, setExchange] = useState<'all' | 'NSE' | 'BSE'>('NSE')
  const [tier, setTier] = useState('0')
  const [industry, setIndustry] = useState('')
  const [page, setPage] = useState(0)

  const filtered = useMemo(() => {
    const query = q.trim().toUpperCase()
    const t = Number(tier)
    return allInstruments()
      .filter(
        (i) =>
          i.kind === 'E' &&
          (exchange === 'all' || i.exchange === exchange) &&
          (!t || (i.tier > 0 && i.tier <= t)) &&
          (!industry || i.industry === industry) &&
          (!query || i.symbol.includes(query) || i.name.toUpperCase().includes(query)),
      )
      .sort((a, b) => (a.tier || 9) - (b.tier || 9) || a.symbol.localeCompare(b.symbol))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q, exchange, tier, industry, ready])

  const pages = Math.max(1, Math.ceil(filtered.length / PAGE))
  const current = Math.min(page, pages - 1)
  const rows = filtered.slice(current * PAGE, current * PAGE + PAGE)
  const { quoteMap } = useQuotesFor(rows.map((r) => r.symbol), 15000)

  const reset = (fn: () => void) => {
    fn()
    setPage(0)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="All stocks"
        subtitle={ready ? `${allInstruments().filter((i) => i.kind === 'E').length.toLocaleString('en-IN')} stocks listed on NSE and BSE.` : 'Loading the full stock list…'}
      />
      <ConnectNotice message="Connect Angel One to see live prices for every stock." />

      <Card bodyClassName="space-y-4">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-soft)' }} />
          <input
            className="field !pl-10"
            placeholder="Filter by symbol or company name"
            value={q}
            onChange={(e) => reset(() => setQ(e.target.value))}
          />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Segmented
            value={exchange}
            onChange={(v) => reset(() => setExchange(v))}
            options={[
              { id: 'NSE', label: 'NSE' },
              { id: 'BSE', label: 'BSE only' },
              { id: 'all', label: 'All' },
            ]}
          />
          <Segmented
            value={tier}
            onChange={(v) => reset(() => setTier(v))}
            options={[
              { id: '0', label: 'Any index' },
              { id: '1', label: 'Nifty 50' },
              { id: '2', label: 'Nifty 100' },
              { id: '4', label: 'Nifty 500' },
            ]}
          />
          <select className="field !w-auto !py-1.5 text-[13px]" value={industry} onChange={(e) => reset(() => setIndustry(e.target.value))}>
            <option value="">All industries</option>
            {industries().map((i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </select>
        </div>
      </Card>

      <Card
        title={`${filtered.length.toLocaleString('en-IN')} results`}
        action={
          pages > 1 ? (
            <div className="flex items-center gap-2">
              <Button size="sm" disabled={current === 0} onClick={() => setPage(current - 1)}>
                Previous
              </Button>
              <span className="ty-footnote" style={{ color: 'var(--text-muted)' }}>
                {current + 1} of {pages}
              </span>
              <Button size="sm" disabled={current >= pages - 1} onClick={() => setPage(current + 1)}>
                Next
              </Button>
            </div>
          ) : null
        }
        bodyClassName="!pt-0"
      >
        {rows.length ? (
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th>Stock</th>
                  <th className="hidden md:table-cell">Industry</th>
                  <th className="num">Price</th>
                  <th className="num">Change</th>
                  <th className="num hidden sm:table-cell">Volume</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => {
                  const lq = quoteMap[r.symbol]
                  return (
                    <tr key={`${r.exchange}:${r.symbol}`} className="cursor-pointer" onClick={() => navigate(`/stock/${encodeURIComponent(r.symbol)}`)}>
                      <td>
                        <div className="font-medium">{r.symbol}</div>
                        <div className="ty-caption max-w-[220px] truncate" style={{ color: 'var(--text-soft)' }}>
                          {r.name}
                          {r.exchange === 'BSE' ? ' · BSE' : ''}
                        </div>
                      </td>
                      <td className="hidden md:table-cell" style={{ color: 'var(--text-muted)' }}>
                        {r.industry || '—'}
                      </td>
                      <td className="num mono">{lq ? inr(lq.ltp) : '—'}</td>
                      <td className="num">{lq ? <Change pctValue={lq.changePct} /> : '—'}</td>
                      <td className="num mono hidden sm:table-cell">{lq ? compact(lq.volume) : '—'}</td>
                      <td className="num" onClick={(e) => e.stopPropagation()}>
                        <WatchButton symbol={r.symbol} size="icon" />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={ready ? 'No stocks match these filters' : 'Loading stock list…'} />
        )}
      </Card>
    </div>
  )
}
