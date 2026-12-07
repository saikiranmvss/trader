import { useEffect, useMemo, useState } from 'react'
import { useLiveStore, type LiveQuote } from '@/store/liveStore'

/** Loads quotes for an arbitrary symbol set and keeps them fresh while mounted. */
export function useQuotesFor(symbols: string[], intervalMs = 20000) {
  const fetchQuotes = useLiveStore((s) => s.fetchQuotes)
  const connected = useLiveStore((s) => s.connected)
  const quoteMap = useLiveStore((s) => s.quoteMap)
  const [loading, setLoading] = useState(false)
  const key = symbols.join(',')

  useEffect(() => {
    if (!connected || !symbols.length) return
    let alive = true
    const run = async () => {
      if (document.visibilityState === 'hidden') return
      setLoading(true)
      await fetchQuotes(symbols)
      if (alive) setLoading(false)
    }
    void run()
    const id = setInterval(run, intervalMs)
    return () => {
      alive = false
      clearInterval(id)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, connected, intervalMs, fetchQuotes])

  const quotes = useMemo(() => symbols.map((s) => quoteMap[s]).filter(Boolean) as LiveQuote[], [key, quoteMap])
  return { quotes, loading, quoteMap }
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
