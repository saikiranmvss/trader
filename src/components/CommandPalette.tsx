import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { INSTRUMENTS } from '@/lib/instruments'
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
    const syms = INSTRUMENTS.filter(
      (s) => !query || s.symbol.toLowerCase().includes(query) || s.name.toLowerCase().includes(query),
    ).map((s) => ({ type: 'symbol' as const, label: s.symbol, path: '/markets' }))
    const rts = routes
      .filter((r) => !query || r.label.toLowerCase().includes(query))
      .map((r) => ({ type: 'route' as const, label: r.label, path: r.path }))
    return [...syms, ...rts].slice(0, 12)
  }, [q])

  if (!commandOpen) return null

  return (
    <div
      className="fixed inset-0 z-[70] flex items-start justify-center bg-black/30 p-4 pt-[14vh] backdrop-blur-[8px]"
      onClick={() => setCommandOpen(false)}
    >
      <div className="card w-full max-w-xl overflow-hidden shadow-[var(--shadow-lg)]" onClick={(e) => e.stopPropagation()}>
        <div className="p-3" style={{ borderBottom: '1px solid var(--border)' }}>
          <input
            autoFocus
            className="field border-0 !shadow-none focus:!shadow-none bg-transparent"
            placeholder="Search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <div className="max-h-80 overflow-auto p-2">
          {results.map((r) => (
            <button
              key={r.label}
              type="button"
              className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left text-[15px] hover:bg-[var(--surface-2)]"
              onClick={() => {
                if (r.type === 'symbol') setSelectedSymbol(r.label)
                navigate(r.path)
                setCommandOpen(false)
                setQ('')
              }}
            >
              <span className="font-medium">{r.label}</span>
              <span className="text-[12px]" style={{ color: 'var(--text-soft)' }}>{r.type}</span>
            </button>
          ))}
        </div>
        <div className="flex justify-end p-2" style={{ borderTop: '1px solid var(--border)' }}>
          <Button variant="ghost" onClick={() => setCommandOpen(false)}>
            Close
          </Button>
        </div>
      </div>
    </div>
  )
}
