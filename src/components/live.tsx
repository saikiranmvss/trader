import clsx from 'clsx'
import { useNavigate } from 'react-router-dom'
import { inr, marketSession, pct, signed } from '@/lib/format'
import { useFlash, useNow, useQuotesFor } from '@/lib/hooks'
import { bySymbol } from '@/lib/instruments'
import { GLOBAL_MARKETS } from '@/lib/yahoo'
import { KEY_INDICES, useLiveStore } from '@/store/liveStore'

function ago(ms: number, now: number) {
  if (!ms) return ''
  const s = Math.max(0, Math.round((now - ms) / 1000))
  if (s < 2) return 'just now'
  if (s < 60) return `${s}s ago`
  const m = Math.round(s / 60)
  return m < 60 ? `${m}m ago` : `${Math.round(m / 60)}h ago`
}

/** Replaces refresh buttons: shows whether prices are streaming and how fresh they are. */
export function LiveBadge({ kind = 'quotes', className }: { kind?: 'quotes' | 'news' | 'portfolio'; className?: string }) {
  const feed = useLiveStore((s) => s.feed)
  const lastQuoteAt = useLiveStore((s) => s.lastQuoteAt)
  const newsAt = useLiveStore((s) => s.newsAt)
  const portfolioAt = useLiveStore((s) => s.portfolioAt)
  const now = useNow(1000)
  const open = marketSession().open

  let label: string
  let tone: 'live' | 'wait' | 'off'
  if (kind === 'news') {
    label = newsAt ? `Auto-updating · ${ago(newsAt, now)}` : 'Loading news…'
    tone = newsAt ? 'live' : 'wait'
  } else if (kind === 'portfolio') {
    label = portfolioAt ? `Synced ${ago(portfolioAt, now)}` : 'Syncing…'
    tone = portfolioAt ? 'live' : 'wait'
  } else if (!open && lastQuoteAt) {
    label = `Market closed · prices ${ago(lastQuoteAt, now)}`
    tone = 'off'
  } else if (feed.status === 'live') {
    const src = feed.source === 'angel' ? 'Angel One' : 'market feed'
    const fresh = feed.lastTickAt && now - feed.lastTickAt < 15000
    label = open ? (fresh ? `Live · ${src}` : `Connected · ${src}`) : `Market closed · ${ago(lastQuoteAt, now) || 'last prices'}`
    tone = open ? 'live' : 'off'
  } else if (feed.status === 'reconnecting' || feed.status === 'connecting') {
    label = 'Connecting to live feed…'
    tone = 'wait'
  } else {
    label = lastQuoteAt ? `Prices ${ago(lastQuoteAt, now)}` : 'Starting live feed…'
    tone = 'wait'
  }
  return (
    <span className={clsx('live-badge', `live-${tone}`, className)} title={feed.detail || `${feed.symbols} symbols streaming`}>
      <span className="live-dot" />
      {label}
    </span>
  )
}

/** Price that flashes green/red when it ticks. */
export function LivePrice({ value, className, prefix = '' }: { value: number | undefined; className?: string; prefix?: string }) {
  const dir = useFlash(value)
  return <span className={clsx('mono tick', dir && `tick-${dir}`, className)}>{value ? `${prefix}${inr(value)}` : '—'}</span>
}

function TapeItem({ symbol, label }: { symbol: string; label: string }) {
  const q = useLiveStore((s) => s.quoteMap[symbol])
  const navigate = useNavigate()
  const dir = useFlash(q?.ltp)
  if (!q?.ltp) return null
  const ins = bySymbol(symbol)
  return (
    <button
      type="button"
      className={clsx('tape-item', dir && `tick-${dir}`)}
      onClick={() => ins && navigate(`/stock/${encodeURIComponent(symbol)}`)}
    >
      <span className="tape-label">{label}</span>
      <span className="mono">{inr(q.ltp)}</span>
      <span className={clsx('mono', q.changePct >= 0 ? 'up' : 'down')}>{pct(q.changePct)}</span>
    </button>
  )
}

const TAPE_GLOBALS = GLOBAL_MARKETS.filter((g) => ['^GSPC', '^IXIC', '^N225', '^HSI', 'BZ=F', 'GC=F', 'INR=X', 'BTC-USD'].includes(g.y))

/** Streaming ticker under the header: Indian indices plus key world markets. */
export function TickerTape() {
  useQuotesFor(TAPE_GLOBALS.map((g) => g.y))
  const items = [
    ...KEY_INDICES.map((s) => ({ symbol: s, label: bySymbol(s)?.name ?? s })),
    ...TAPE_GLOBALS.map((g) => ({ symbol: g.y, label: g.short })),
  ]
  return (
    <div className="ticker-tape" aria-label="Live market ticker">
      <div className="ticker-track">
        {[0, 1].map((k) => (
          <div key={k} className="ticker-run" aria-hidden={k === 1}>
            {items.map((i) => (
              <TapeItem key={`${k}-${i.symbol}`} symbol={i.symbol} label={i.label} />
            ))}
          </div>
        ))}
      </div>
    </div>
  )
}

/** World markets and macro cues, streaming. */
export function GlobalCues({ compact }: { compact?: boolean }) {
  const { quoteMap } = useQuotesFor(GLOBAL_MARKETS.map((g) => g.y))
  const list = compact ? GLOBAL_MARKETS.filter((g) => g.group !== 'Europe').slice(0, 8) : GLOBAL_MARKETS
  return (
    <div className={clsx('grid gap-2', compact ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4')}>
      {list.map((g) => {
        const q = quoteMap[g.y]
        return (
          <div key={g.y} className="rounded-xl px-3 py-2.5" style={{ background: 'var(--surface-2)' }}>
            <div className="flex items-center justify-between gap-2">
              <span className="ty-footnote font-medium truncate">{g.short}</span>
              <span className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                {g.group}
              </span>
            </div>
            <div className="mt-1 flex items-baseline justify-between gap-2">
              <LivePrice value={q?.ltp} className="text-[15px] font-semibold" />
              {q ? <span className={clsx('mono text-[12px]', q.changePct >= 0 ? 'up' : 'down')}>{pct(q.changePct)}</span> : null}
            </div>
          </div>
        )
      })}
    </div>
  )
}

/** Index cards with flashing prices. */
export function LiveIndexCard({ symbol }: { symbol: string }) {
  const q = useLiveStore((s) => s.quoteMap[symbol])
  const navigate = useNavigate()
  const dir = useFlash(q?.ltp)
  return (
    <button type="button" className={clsx('ticker-card text-left', dir && `tick-${dir}`)} onClick={() => navigate(`/stock/${encodeURIComponent(symbol)}`)}>
      <div className="ty-footnote font-medium" style={{ color: 'var(--text-muted)' }}>
        {bySymbol(symbol)?.name ?? symbol}
      </div>
      <div className="mono mt-1.5 text-[21px] font-semibold leading-tight tracking-[-0.022em]">{q?.ltp ? inr(q.ltp) : '—'}</div>
      <div className={clsx('mono mt-0.5 text-[13px]', (q?.changePct ?? 0) >= 0 ? 'up' : 'down')}>
        {q ? `${signed(q.change)} (${pct(q.changePct)})` : '\u00a0'}
      </div>
    </button>
  )
}
