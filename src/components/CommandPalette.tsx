import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { quotes } from '@/data/mock'
import { useAppStore } from '@/store/appStore'
import { Button } from './ui'

const routes = [
  { label: 'Go Markets', path: '/markets' },
  { label: 'Go Trade', path: '/trade' },
  { label: 'Go News', path: '/news' },
  { label: 'Go Intelligence', path: '/intelligence' },
  { label: 'Go Alerts', path: '/alerts' },
  { label: 'Go Onboarding', path: '/onboarding' },
  { label: 'Go Settings', path: '/settings' },
]

export function CommandPalette() {
  const { commandOpen, setCommandOpen, setSelectedSymbol } = useAppStore()
  const [q, setQ] = useState('')
  const navigate = useNavigate()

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

  const results = useMemo(() => {
    const query = q.trim().toLowerCase()
    const syms = quotes
      .filter((s) => !query || s.symbol.toLowerCase().includes(query))
      .map((s) => ({ type: 'symbol' as const, label: s.symbol, path: '/markets' }))
    const rts = routes.filter((r) => !query || r.label.toLowerCase().includes(query))
      .map((r) => ({ type: 'route' as const, label: r.label, path: r.path }))
    return [...syms, ...rts].slice(0, 12)
  }, [q])

  if (!commandOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 pt-[12vh]" onClick={() => setCommandOpen(false)}>
      <div
        className="card w-full max-w-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="border-b p-3" style={{ borderColor: 'var(--border)' }}>
          <input
            autoFocus
            className="field border-0 shadow-none focus:!shadow-none"
            placeholder="Jump to symbol, page, action…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="max-h-80 overflow-auto p-2">
          {results.map((r) => (
            <button
              key={r.label}
              type="button"
              className="flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm hover:bg-[var(--surface-2)]"
              onClick={() => {
                if (r.type === 'symbol') setSelectedSymbol(r.label)
                navigate(r.path)
                setCommandOpen(false)
                setQ('')
              }}
            >
              <span>{r.label}</span>
              <span className="text-xs" style={{ color: 'var(--text-soft)' }}>{r.type}</span>
            </button>
          ))}
          {!results.length && (
            <div className="px-3 py-6 text-center text-sm" style={{ color: 'var(--text-muted)' }}>
              No matches
            </div>
          )}
        </div>
        <div className="flex justify-end border-t p-2" style={{ borderColor: 'var(--border)' }}>
          <Button variant="ghost" onClick={() => setCommandOpen(false)}>Close</Button>
        </div>
      </div>
    </div>
  )
}
