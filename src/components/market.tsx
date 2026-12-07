import { Bell, Check, Search, Star, X } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { searchInstruments, useInstrumentsReady, type Instrument } from '@/lib/instruments'
import { inr } from '@/lib/format'
import { conditionLabels, useAlertStore, type AlertCondition } from '@/store/alertStore'
import { useLiveStore } from '@/store/liveStore'
import { useToastStore } from '@/store/toastStore'
import { useWatchStore } from '@/store/watchStore'
import { Button, Change, Field, Segmented } from './ui'
import { LivePrice } from './live'

export function Modal({
  open,
  onClose,
  title,
  children,
  footer,
  width = 'max-w-md',
}: {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  width?: string
}) {
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-black/40 p-0 backdrop-blur-[6px] sm:items-center sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-label={title}
        className={clsx('card w-full overflow-hidden rounded-b-none shadow-[var(--shadow-lg)] sm:rounded-b-[var(--radius)]', width)}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="card-hd">
          <h3>{title}</h3>
          <button type="button" className="btn btn-ghost !p-1.5" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>
        <div className="card-bd max-h-[70vh] overflow-y-auto">{children}</div>
        {footer ? (
          <div className="flex justify-end gap-2 px-5 pb-5 pt-1">{footer}</div>
        ) : null}
      </div>
    </div>
  )
}

export function StockSearch({
  onSelect,
  placeholder = 'Search any NSE or BSE stock',
  kind,
  autoFocus,
  className,
}: {
  onSelect: (i: Instrument) => void
  placeholder?: string
  kind?: 'E' | 'I'
  autoFocus?: boolean
  className?: string
}) {
  const ready = useInstrumentsReady()
  const [q, setQ] = useState('')
  const [open, setOpen] = useState(false)
  const [hi, setHi] = useState(0)
  const results = useMemo(() => (ready || q ? searchInstruments(q, 12, kind) : []), [q, ready, kind])
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  const choose = (i: Instrument) => {
    onSelect(i)
    setQ('')
    setOpen(false)
  }

  return (
    <div ref={box} className={clsx('relative', className)}>
      <div className="relative">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2" style={{ color: 'var(--text-soft)' }} />
        <input
          className="field !pl-10"
          placeholder={placeholder}
          value={q}
          autoFocus={autoFocus}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQ(e.target.value)
            setOpen(true)
            setHi(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') setHi((h) => Math.min(h + 1, results.length - 1))
            if (e.key === 'ArrowUp') setHi((h) => Math.max(h - 1, 0))
            if (e.key === 'Enter' && results[hi]) {
              e.preventDefault()
              choose(results[hi])
            }
          }}
        />
      </div>
      {open && q.trim() ? (
        <div className="card absolute inset-x-0 top-full z-40 mt-1.5 max-h-80 overflow-y-auto p-1.5 shadow-[var(--shadow-lg)]">
          {results.length ? (
            results.map((r, i) => (
              <button
                key={`${r.exchange}:${r.symbol}`}
                type="button"
                onMouseEnter={() => setHi(i)}
                onClick={() => choose(r)}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left"
                style={i === hi ? { background: 'var(--surface-2)' } : undefined}
              >
                <span className="min-w-0">
                  <span className="block text-[14px] font-medium">{r.symbol}</span>
                  <span className="block truncate text-[12px]" style={{ color: 'var(--text-soft)' }}>
                    {r.name}
                  </span>
                </span>
                <span className="chip shrink-0">{r.kind === 'I' ? `${r.exchange} index` : r.exchange}</span>
              </button>
            ))
          ) : (
            <div className="px-3 py-4 text-center ty-footnote" style={{ color: 'var(--text-muted)' }}>
              {ready ? 'No matches' : 'Loading stock list…'}
            </div>
          )}
        </div>
      ) : null}
    </div>
  )
}

export function WatchButton({ symbol, size = 'sm' }: { symbol: string; size?: 'sm' | 'icon' }) {
  const { lists, add, remove } = useWatchStore()
  const [open, setOpen] = useState(false)
  const inAny = lists.some((l) => l.symbols.includes(symbol))
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  return (
    <div ref={ref} className="relative">
      {size === 'icon' ? (
        <button
          type="button"
          className="btn btn-ghost !p-1.5"
          aria-label={inAny ? `Edit watchlists for ${symbol}` : `Add ${symbol} to watchlist`}
          onClick={(e) => {
            e.stopPropagation()
            setOpen(!open)
          }}
        >
          <Star size={17} fill={inAny ? '#ff9f0a' : 'none'} color={inAny ? '#ff9f0a' : 'currentColor'} strokeWidth={1.75} />
        </button>
      ) : (
        <Button size="sm" onClick={() => setOpen(!open)}>
          <Star size={14} fill={inAny ? '#ff9f0a' : 'none'} color={inAny ? '#ff9f0a' : 'currentColor'} />
          {inAny ? 'Watching' : 'Watch'}
        </Button>
      )}
      {open ? (
        <div className="card absolute right-0 top-full z-40 mt-1.5 w-56 p-1.5 shadow-[var(--shadow-lg)]" onClick={(e) => e.stopPropagation()}>
          <div className="px-2.5 pb-1 pt-1.5 text-[12px] font-medium" style={{ color: 'var(--text-soft)' }}>
            Add to watchlist
          </div>
          {lists.map((l) => {
            const has = l.symbols.includes(symbol)
            return (
              <button
                key={l.id}
                type="button"
                className="flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-[14px] hover:bg-[var(--surface-2)]"
                onClick={() => (has ? remove(symbol, l.id) : add(symbol, l.id))}
              >
                <span className="truncate">{l.name}</span>
                {has ? <Check size={16} style={{ color: 'var(--accent)' }} /> : null}
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}

export function AlertDialog({ symbol, open, onClose }: { symbol: string; open: boolean; onClose: () => void }) {
  const ltp = useLiveStore((s) => s.quoteMap[symbol]?.ltp ?? 0)
  const add = useAlertStore((s) => s.add)
  const [condition, setCondition] = useState<AlertCondition>('above')
  const [value, setValue] = useState(0)
  const [note, setNote] = useState('')

  useEffect(() => {
    if (!open) return
    setValue(condition === 'above' ? Number((ltp * 1.02).toFixed(1)) : condition === 'below' ? Number((ltp * 0.98).toFixed(1)) : 2)
  }, [open, condition, ltp])

  const save = async () => {
    if ('Notification' in window && Notification.permission === 'default') await Notification.requestPermission()
    add({ symbol, condition, value, note })
    useToastStore.getState().push({ title: 'Alert created', body: `${symbol}: ${conditionLabels[condition].toLowerCase()} ${condition.startsWith('pct') ? `${value}%` : `₹${value}`}`, tone: 'ok' })
    setNote('')
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={`New alert for ${symbol}`}
      footer={
        <>
          <Button onClick={onClose}>Cancel</Button>
          <Button variant="primary" disabled={!value} onClick={save}>
            Create alert
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {ltp ? (
          <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
            Current price <span className="mono font-medium" style={{ color: 'var(--text)' }}>₹{inr(ltp)}</span>
          </p>
        ) : null}
        <Field label="Notify me when">
          <select className="field" value={condition} onChange={(e) => setCondition(e.target.value as AlertCondition)}>
            {Object.entries(conditionLabels).map(([id, label]) => (
              <option key={id} value={id}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label={condition.startsWith('pct') ? 'Percent' : 'Price (₹)'}>
          <input className="field mono" type="number" inputMode="decimal" step="0.05" value={value} onChange={(e) => setValue(Number(e.target.value))} />
        </Field>
        <Field label="Note (optional)">
          <input className="field" value={note} placeholder="Why does this level matter?" onChange={(e) => setNote(e.target.value)} />
        </Field>
      </div>
    </Modal>
  )
}

export function AlertButton({ symbol }: { symbol: string }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button size="sm" onClick={() => setOpen(true)}>
        <Bell size={14} /> Alert
      </Button>
      <AlertDialog symbol={symbol} open={open} onClose={() => setOpen(false)} />
    </>
  )
}

export function RangeBar({ low, high, value, labels = true }: { low: number; high: number; value: number; labels?: boolean }) {
  const pct = high > low ? Math.min(100, Math.max(0, ((value - low) / (high - low)) * 100)) : 50
  return (
    <div>
      <div className="relative h-1 rounded-full" style={{ background: 'var(--surface-3)' }}>
        <div
          className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ left: `${pct}%`, background: 'var(--accent)', boxShadow: '0 0 0 2px var(--surface)' }}
        />
      </div>
      {labels ? (
        <div className="mt-1.5 flex justify-between ty-caption mono" style={{ color: 'var(--text-soft)' }}>
          <span>{low ? inr(low) : '—'}</span>
          <span>{high ? inr(high) : '—'}</span>
        </div>
      ) : null}
    </div>
  )
}

/** Compact clickable stock row used across watchlists, movers and sectors. */
export function StockLine({
  symbol,
  name,
  ltp,
  changePct,
  right,
  onClick,
}: {
  symbol: string
  name?: string
  ltp?: number
  changePct?: number
  right?: ReactNode
  onClick?: () => void
}) {
  const navigate = useNavigate()
  return (
    <div className="list-row">
      <button
        type="button"
        className="min-w-0 flex-1 text-left"
        onClick={onClick ?? (() => navigate(`/stock/${encodeURIComponent(symbol)}`))}
      >
        <div className="list-row-label font-medium">{symbol}</div>
        {name ? <div className="list-row-desc truncate">{name}</div> : null}
      </button>
      <div className="w-28 shrink-0 text-right">
        <LivePrice value={ltp} className="text-[15px]" />
        {changePct !== undefined ? (
          <div className="text-[13px]">
            <Change pctValue={changePct} />
          </div>
        ) : null}
      </div>
      {right ? <div className="flex shrink-0 items-center gap-1.5">{right}</div> : null}
    </div>
  )
}

export function Toaster() {
  const { toasts, dismiss } = useToastStore()
  if (!toasts.length) return null
  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-[90] flex flex-col items-center gap-2 px-3 sm:items-end sm:px-5">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={clsx(
            'notice pointer-events-auto w-full max-w-sm shadow-[var(--shadow-lg)]',
            t.tone === 'warn' && 'notice-warn',
            t.tone === 'danger' && 'notice-danger',
            t.tone === 'ok' && 'notice-ok',
          )}
          style={{ background: 'var(--bg-elevated)' }}
        >
          <div className="min-w-0 flex-1">
            <div className="font-semibold">{t.title}</div>
            {t.body ? <div style={{ color: 'var(--text-muted)' }}>{t.body}</div> : null}
            {t.href ? (
              <Link to={t.href} className="text-[13px]" style={{ color: 'var(--accent)' }} onClick={() => dismiss(t.id)}>
                View
              </Link>
            ) : null}
          </div>
          <button type="button" aria-label="Dismiss" onClick={() => dismiss(t.id)} style={{ color: 'var(--text-soft)' }}>
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  )
}

export function UniverseSelect({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <Segmented
      value={String(value)}
      onChange={(v) => onChange(Number(v))}
      options={[
        { id: '1', label: 'Nifty 50' },
        { id: '2', label: 'Nifty 100' },
        { id: '3', label: 'Nifty 200' },
        { id: '4', label: 'Nifty 500' },
      ]}
    />
  )
}
