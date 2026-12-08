import { Search } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { searchInstruments, useInstrumentsReady } from '@/lib/instruments'
import { navItems } from '@/nav'
import { useAuthStore } from '@/store/authStore'
import { useAppStore } from '@/store/appStore'

type Result = { key: string; type: 'stock' | 'page'; label: string; detail: string; path: string; symbol?: string }

export function CommandPalette() {
  const { commandOpen, setCommandOpen, setSelectedSymbol } = useAppStore()
  const isAdmin = useAuthStore((s) => s.isAdmin)
  const [q, setQ] = useState('')
  const navigate = useNavigate()
  const ready = useInstrumentsReady()

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setCommandOpen(true)
      }
      if (e.key === 'Escape') setCommandOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setCommandOpen])

  const results = useMemo<Result[]>(() => {
    const query = q.trim().toLowerCase()
    const stocks: Result[] = (query ? searchInstruments(query, 8) : []).map((s) => ({
      key: `s-${s.exchange}-${s.token}`,
      type: 'stock',
      label: s.symbol,
      detail: `${s.name} · ${s.kind === 'I' ? 'Index' : s.exchange}`,
      path: `/stock/${encodeURIComponent(s.symbol)}`,
      symbol: s.symbol,
    }))
    const pages: Result[] = navItems
      .filter((r) => (!r.adminOnly || isAdmin) && (!query || r.label.toLowerCase().includes(query)))
      .map((r) => ({ key: `p-${r.to}`, type: 'page', label: r.label, detail: 'Page', path: r.to }))
    return [...stocks, ...pages].slice(0, 14)
  }, [q, ready, isAdmin])

  if (!commandOpen) return null

  const choose = (r: Result) => {
    if (r.symbol) setSelectedSymbol(r.symbol)
    navigate(r.path)
    setCommandOpen(false)
    setQ('')
  }

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/30 p-4 pt-[12vh] backdrop-blur-[8px]"
      onClick={() => setCommandOpen(false)}
    >
      <div
        role="dialog"
        aria-label="Search"
        className="card w-full max-w-xl overflow-hidden shadow-[var(--shadow-lg)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-4" style={{ borderBottom: '1px solid var(--border)' }}>
          <Search size={18} strokeWidth={1.75} style={{ color: 'var(--text-soft)' }} />
          <input
            autoFocus
            className="w-full bg-transparent py-4 text-[17px] outline-none"
            placeholder="Search 5,800+ stocks, indices and pages"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && results[0]) choose(results[0])
            }}
          />
          <kbd className="rounded-md px-1.5 py-0.5 text-[11px]" style={{ background: 'var(--surface-2)', color: 'var(--text-soft)' }}>
            Esc
          </kbd>
        </div>
        <div className="max-h-96 overflow-auto p-2">
          {results.length ? (
            results.map((r) => (
              <button
                key={r.key}
                type="button"
                className="flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left hover:bg-[var(--surface-2)]"
                onClick={() => choose(r)}
              >
                <span className="min-w-0">
                  <span className="block text-[15px] font-medium">{r.label}</span>
                  <span className="block truncate text-[13px]" style={{ color: 'var(--text-soft)' }}>
                    {r.detail}
                  </span>
                </span>
                <span className="chip">{r.type === 'stock' ? 'Stock' : 'Go to'}</span>
              </button>
            ))
          ) : (
            <div className="px-3 py-8 text-center ty-subhead" style={{ color: 'var(--text-muted)' }}>
              No results for “{q}”
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
