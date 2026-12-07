import { useEffect, useMemo, useRef, useState } from 'react'
import { watchSymbols } from '@/lib/stream/feed'
import { useLiveStore, type LiveQuote } from '@/store/liveStore'

/**
 * Streams quotes for an arbitrary symbol set while mounted.
 * The second argument is kept for call-site compatibility; updates are pushed, not polled.
 */
export function useQuotesFor(symbols: string[], _legacyIntervalMs?: number) {
  const quoteMap = useLiveStore((s) => s.quoteMap)
  const key = symbols.join(',')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    if (!symbols.length) return
    const list = key.split(',')
    const stop = watchSymbols(list)
    const missing = list.filter((s) => !useLiveStore.getState().quoteMap[s]?.ltp)
    let alive = true
    if (missing.length) {
      setLoading(true)
      void useLiveStore
        .getState()
        .fetchQuotes(missing)
        .finally(() => alive && setLoading(false))
    }
    return () => {
      alive = false
      stop()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const quotes = useMemo(() => symbols.map((s) => quoteMap[s]).filter(Boolean) as LiveQuote[], [key, quoteMap])
  return { quotes, loading, quoteMap }
}

/** Direction of the last price change, cleared shortly after so it can flash. */
export function useFlash(value: number | undefined) {
  const prev = useRef(value)
  const [dir, setDir] = useState<'up' | 'down' | ''>('')
  useEffect(() => {
    const p = prev.current
    prev.current = value
    if (!value || !p || value === p) return
    setDir(value > p ? 'up' : 'down')
    const id = setTimeout(() => setDir(''), 700)
    return () => clearTimeout(id)
  }, [value])
  return dir
}

export function useNow(ms = 1000) {
  const [now, setNow] = useState(Date.now())
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms)
    return () => clearInterval(id)
  }, [ms])
  return now
}

export function downloadFile(name: string, content: string, type = 'text/csv') {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function toCsv(rows: Record<string, unknown>[]) {
  if (!rows.length) return ''
  const head = Object.keys(rows[0])
  const esc = (v: unknown) => {
    const s = String(v ?? '')
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
  }
  return [head.join(','), ...rows.map((r) => head.map((h) => esc(r[h])).join(','))].join('\n')
}
