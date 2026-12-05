import clsx from 'clsx'
import { IndexStrip } from '@/components/IndexStrip'
import { Button, Card, Chip, Stat } from '@/components/ui'
import { inr, pct } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'
import { useNavigate } from 'react-router-dom'

export function Intelligence() {
  const { selectedSymbol, setSelectedSymbol } = useAppStore()
  const { quotes, news, indices, connected } = useLiveStore()
  const q = quotes.find((x) => x.symbol === selectedSymbol) || quotes[0]
  const nifty = indices.find((i) => i.symbol === 'NIFTY')
  const navigate = useNavigate()

  const bias =
    nifty && nifty.changePct > 0.2 ? 'Bullish' : nifty && nifty.changePct < -0.2 ? 'Bearish' : 'Neutral'

  return (
    <div className="space-y-3">
      <IndexStrip />
      {!connected && <div className="card p-3 text-sm down">Connect Angel for live intelligence inputs.</div>}

      <div className="grid gap-3 lg:grid-cols-3">
        <Card title="Pre-market / open bias">
          <Chip tone={bias === 'Bullish' ? 'ok' : bias === 'Bearish' ? 'danger' : 'accent'}>{bias}</Chip>
          <ul className="mt-3 space-y-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            <li>• Nifty: {nifty ? `${inr(nifty.ltp)} (${pct(nifty.changePct)})` : '—'}</li>
            <li>• Derived from live index quote only (no dummy narrative)</li>
            <li>• Pair with news river before entries</li>
          </ul>
        </Card>
        <Card title="What matters now">
          {!news.length ? (
            <div className="text-sm" style={{ color: 'var(--text-muted)' }}>Waiting for live news</div>
          ) : (
            news.slice(0, 4).map((n) => (
              <div key={n.id} className="mb-2 border-b pb-2 text-sm" style={{ borderColor: 'var(--border)' }}>
                <Chip tone={n.impact === 'Bullish' ? 'ok' : n.impact === 'Bearish' ? 'danger' : 'accent'}>{n.impact}</Chip>
                <div className="mt-1 font-medium">{n.headline}</div>
              </div>
            ))
          )}
        </Card>
        <Card title="Setup readiness">
          <div className="mono text-4xl font-bold" style={{ color: 'var(--accent)' }}>
            {q ? Math.min(95, Math.round(55 + Math.abs(q.changePct) * 10 + (q.volume > 0 ? 10 : 0))) : 0}
          </div>
          <div className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>Heuristic from live move + volume presence</div>
        </Card>
      </div>

      <Card
        title={q ? `Symbol dossier · ${q.symbol}` : 'Symbol dossier'}
        action={<Button variant="primary" disabled={!q} onClick={() => navigate('/trade')}>Trade</Button>}
      >
        <div className="mb-3 flex flex-wrap gap-2">
          {quotes.map((s) => (
            <button key={s.symbol} type="button" className="chip" onClick={() => setSelectedSymbol(s.symbol)}>
              {s.symbol}
            </button>
          ))}
        </div>
        {q ? (
          <>
            <div className="mono text-3xl font-bold">{inr(q.ltp)}</div>
            <div className={clsx('mono text-sm', q.changePct >= 0 ? 'up' : 'down')}>{pct(q.changePct)}</div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              <Stat label="Open" value={inr(q.open)} />
              <Stat label="High" value={inr(q.high)} />
              <Stat label="Low" value={inr(q.low)} />
              <Stat label="Prev" value={inr(q.prevClose)} />
            </div>
          </>
        ) : (
          <div className="text-sm" style={{ color: 'var(--text-muted)' }}>No quote</div>
        )}
      </Card>
    </div>
  )
}
