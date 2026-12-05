import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { IndexStrip } from '@/components/IndexStrip'
import { Button, Card, Chip } from '@/components/ui'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'

export function News() {
  const { selectedNewsId, setSelectedNewsId, setSelectedSymbol } = useAppStore()
  const news = useLiveStore((s) => s.news)
  const refreshNews = useLiveStore((s) => s.refreshNews)
  const current = news.find((n) => n.id === selectedNewsId) || news[0]
  const [thesis, setThesis] = useState('')
  const navigate = useNavigate()

  const tabs = useMemo(() => ['Live', 'Bullish', 'Bearish', 'Mixed'], [])
  const [tab, setTab] = useState('Live')
  const filtered = news.filter((n) => (tab === 'Live' ? true : n.impact === tab))

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <IndexStrip />
        <Button onClick={() => refreshNews()}>Refresh news</Button>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            className="chip"
            onClick={() => setTab(t)}
            style={tab === t ? { background: 'var(--accent-bg)', color: 'var(--accent)' } : undefined}
          >
            {t}
          </button>
        ))}
      </div>

      {!news.length ? (
        <Card title="News">
          <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
            No live headlines yet. Free RSS feeds may be blocked temporarily — hit Refresh.
          </div>
        </Card>
      ) : (
        <div className="grid gap-3 xl:grid-cols-[0.85fr_1.2fr_0.95fr]">
          <Card title={`Live river (${filtered.length})`}>
            <div className="space-y-2 max-h-[70vh] overflow-auto">
              {filtered.map((n) => (
                <button
                  key={n.id}
                  type="button"
                  onClick={() => {
                    setSelectedNewsId(n.id)
                    setThesis(n.summary.slice(0, 160))
                  }}
                  className="w-full rounded-xl border p-3 text-left"
                  style={{
                    borderColor: current?.id === n.id ? 'var(--accent)' : 'var(--border)',
                    background: current?.id === n.id ? 'var(--accent-bg)' : 'var(--surface-2)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--text-soft)' }}>
                    <span>{n.time} · {n.source}</span>
                    <Chip tone={n.impact === 'Bullish' ? 'ok' : n.impact === 'Bearish' ? 'danger' : 'accent'}>{n.impact}</Chip>
                  </div>
                  <div className="mt-1 text-sm font-medium">{n.headline}</div>
                </button>
              ))}
            </div>
          </Card>

          {current && (
            <Card title="Consequence">
              <div className="text-lg font-semibold">{current.headline}</div>
              <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>{current.summary}</p>
              {current.link ? (
                <a className="mt-2 inline-block text-sm" style={{ color: 'var(--accent)' }} href={current.link} target="_blank" rel="noreferrer">
                  Open source
                </a>
              ) : null}
              <div className="mt-3 flex flex-wrap gap-2">
                {current.entities.map((e) => <Chip key={e} tone="accent">{e}</Chip>)}
                {current.sectors.map((s) => <Chip key={s}>{s}</Chip>)}
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border p-3" style={{ background: 'var(--buy-bg)', borderColor: 'var(--border)' }}>
                  <div className="text-xs font-semibold up">Helped</div>
                  <ul className="mt-2 space-y-1 text-sm">
                    {(current.helped.length ? current.helped : ['—']).map((h) => <li key={h}>• {h}</li>)}
                  </ul>
                </div>
                <div className="rounded-xl border p-3" style={{ background: 'var(--sell-bg)', borderColor: 'var(--border)' }}>
                  <div className="text-xs font-semibold down">Hurt</div>
                  <ul className="mt-2 space-y-1 text-sm">
                    {(current.hurt.length ? current.hurt : ['—']).map((h) => <li key={h}>• {h}</li>)}
                  </ul>
                </div>
              </div>
              <div className="mt-4 flex items-center gap-3">
                <Chip tone={current.impact === 'Bullish' ? 'ok' : current.impact === 'Bearish' ? 'danger' : 'accent'}>{current.impact}</Chip>
                <div className="h-2 flex-1 rounded-full" style={{ background: 'var(--surface-2)' }}>
                  <div className="h-2 rounded-full" style={{ width: `${current.confidence}%`, background: 'var(--accent)' }} />
                </div>
                <span className="mono text-xs">{current.confidence}%</span>
              </div>
            </Card>
          )}

          <Card title="Trade from thesis">
            <textarea className="field min-h-24" value={thesis} onChange={(e) => setThesis(e.target.value)} placeholder="Your thesis…" />
            <div className="mt-3 space-y-2">
              {(current?.related.length ? current.related : [{ symbol: 'RELIANCE', bias: 'Neutral' as const }]).map((r) => (
                <div key={r.symbol} className="flex items-center justify-between gap-2 rounded-lg border p-2" style={{ borderColor: 'var(--border)' }}>
                  <div>
                    <div className="text-sm font-semibold">{r.symbol}</div>
                    <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Bias {r.bias}</div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="buy" className="!px-3 !py-1.5 text-xs" onClick={() => { setSelectedSymbol(r.symbol); navigate('/trade') }}>Buy</Button>
                    <Button variant="sell" className="!px-3 !py-1.5 text-xs" onClick={() => { setSelectedSymbol(r.symbol); navigate('/trade') }}>Sell</Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
