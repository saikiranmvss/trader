import { useMemo, useState } from 'react'
import { IndexStrip } from '@/components/IndexStrip'
import { Button, Card, Chip } from '@/components/ui'
import { newsRiver } from '@/data/mock'
import { useAppStore } from '@/store/appStore'
import { useNavigate } from 'react-router-dom'

export function News() {
  const { selectedNewsId, setSelectedNewsId, setSelectedSymbol } = useAppStore()
  const news = newsRiver.find((n) => n.id === selectedNewsId) ?? newsRiver[0]
  const [thesis, setThesis] = useState('Rate stability keeps bank margins intact near term.')
  const [tab, setTab] = useState('Live')
  const navigate = useNavigate()

  const tabs = ['Live', 'By Impact', 'Earnings', 'Macro', 'Sector', 'Company']

  const sources = useMemo(
    () => ['Moneycontrol', 'Mint', 'Economic Times', 'RBI Wire', 'Reuters Free RSS'],
    [],
  )

  return (
    <div className="space-y-3">
      <IndexStrip />
      <div
        className="card px-3 py-2 text-sm font-semibold"
        style={{ background: 'var(--sell-bg)', color: 'var(--sell)', borderColor: 'transparent' }}
      >
        BREAKING · RBI policy decision in focus — banks on watch
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map((t) => (
          <button key={t} type="button" className="chip" onClick={() => setTab(t)} style={tab === t ? { background: 'var(--accent-bg)', color: 'var(--accent)' } : undefined}>
            {t}
          </button>
        ))}
      </div>

      <div className="grid gap-3 xl:grid-cols-[0.85fr_1.2fr_0.95fr]">
        <Card title="Live News River">
          <div className="space-y-2">
            {newsRiver.map((n) => (
              <button
                key={n.id}
                type="button"
                onClick={() => setSelectedNewsId(n.id)}
                className="w-full rounded-xl border p-3 text-left"
                style={{
                  borderColor: selectedNewsId === n.id ? 'var(--accent)' : 'var(--border)',
                  background: selectedNewsId === n.id ? 'var(--accent-bg)' : 'var(--surface-2)',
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

        <Card title="Article + Consequence Engine">
          <div className="text-lg font-semibold">{news.headline}</div>
          <p className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>{news.summary}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {news.entities.map((e) => <Chip key={e} tone="accent">{e}</Chip>)}
            {news.sectors.map((s) => <Chip key={s}>{s}</Chip>)}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)', background: 'var(--buy-bg)' }}>
              <div className="text-xs font-semibold up">Who gets helped</div>
              <ul className="mt-2 space-y-1 text-sm">
                {news.helped.map((h) => <li key={h}>• {h}</li>)}
              </ul>
            </div>
            <div className="rounded-xl border p-3" style={{ borderColor: 'var(--border)', background: 'var(--sell-bg)' }}>
              <div className="text-xs font-semibold down">Who gets hurt</div>
              <ul className="mt-2 space-y-1 text-sm">
                {news.hurt.map((h) => <li key={h}>• {h}</li>)}
              </ul>
            </div>
          </div>
          <div className="mt-4">
            <div className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Impact vector</div>
            <div className="mt-2 flex items-center gap-3">
              <Chip tone={news.impact === 'Bullish' ? 'ok' : news.impact === 'Bearish' ? 'danger' : 'accent'}>{news.impact}</Chip>
              <div className="h-2 flex-1 rounded-full" style={{ background: 'var(--surface-2)' }}>
                <div className="h-2 rounded-full" style={{ width: `${news.confidence}%`, background: 'var(--accent)' }} />
              </div>
              <span className="mono text-xs">{news.confidence}%</span>
            </div>
          </div>
        </Card>

        <Card title="Trade from Thesis">
          <div className="mb-2 text-xs" style={{ color: 'var(--text-soft)' }}>Locked news</div>
          <div className="rounded-lg border p-2 text-xs" style={{ borderColor: 'var(--border)' }}>{news.headline}</div>
          <label className="mt-3 block text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Your thesis</label>
          <textarea className="field mt-1 min-h-24" value={thesis} onChange={(e) => setThesis(e.target.value)} />
          <div className="mt-3 space-y-2">
            {news.related.map((r) => (
              <div key={r.symbol} className="flex items-center justify-between gap-2 rounded-lg border p-2" style={{ borderColor: 'var(--border)' }}>
                <div>
                  <div className="text-sm font-semibold">{r.symbol}</div>
                  <div className="text-xs" style={{ color: 'var(--text-muted)' }}>Bias: {r.bias}</div>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant="buy"
                    className="!px-3 !py-1.5 text-xs"
                    onClick={() => {
                      setSelectedSymbol(r.symbol)
                      navigate('/trade')
                    }}
                  >
                    Buy
                  </Button>
                  <Button
                    variant="sell"
                    className="!px-3 !py-1.5 text-xs"
                    onClick={() => {
                      setSelectedSymbol(r.symbol)
                      navigate('/trade')
                    }}
                  >
                    Sell
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card title="Keyword War-Room">
          {['RBI', 'crude', 'FII', 'war', 'result'].map((k) => (
            <div key={k} className="flex justify-between border-b py-2 text-sm" style={{ borderColor: 'var(--border)' }}>
              <span>{k}</span>
              <Chip tone="accent">live</Chip>
            </div>
          ))}
        </Card>
        <Card title="Macro Calendar">
          {[
            ['Today', 'RBI Policy'],
            ['Wed', 'US CPI'],
            ['Fri', 'India IIP'],
          ].map(([when, what]) => (
            <div key={what} className="flex justify-between border-b py-2 text-sm" style={{ borderColor: 'var(--border)' }}>
              <span>{what}</span>
              <span style={{ color: 'var(--text-soft)' }}>{when}</span>
            </div>
          ))}
        </Card>
        <Card title="Source Controls">
          {sources.map((s) => (
            <label key={s} className="flex items-center justify-between border-b py-2 text-sm" style={{ borderColor: 'var(--border)' }}>
              <span>{s}</span>
              <input type="checkbox" defaultChecked />
            </label>
          ))}
        </Card>
      </div>
    </div>
  )
}
