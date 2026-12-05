import { IndexStrip } from '@/components/IndexStrip'
import { Button, Card, Chip, Stat } from '@/components/ui'
import { newsRiver, quotes } from '@/data/mock'
import { inr, pct } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'

export function Intelligence() {
  const { selectedSymbol, setSelectedSymbol } = useAppStore()
  const q = quotes.find((x) => x.symbol === selectedSymbol) ?? quotes[0]
  const navigate = useNavigate()

  return (
    <div className="space-y-3">
      <IndexStrip />
      <div className="grid gap-3 lg:grid-cols-3">
        <Card title="Pre-Market Brief">
          <Chip tone="ok">Mildly Bullish</Chip>
          <ul className="mt-3 space-y-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            <li>• Bias: Banks/metals lead; IT soft</li>
            <li>• Setup: Buy dips in private banks</li>
            <li>• Watch: RBI follow-through + crude</li>
            <li>• Levels: Nifty 24,680 / 24,820</li>
          </ul>
        </Card>
        <Card title="Opening-Drive Report">
          <ul className="space-y-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            <li>• Open character: orderly trend</li>
            <li>• Leaders: Metal, Energy</li>
            <li>• Laggards: IT</li>
            <li>• Flow tone: mild DII support</li>
          </ul>
        </Card>
        <Card title="What Matters Now">
          {newsRiver.map((n) => (
            <div key={n.id} className="mb-2 border-b pb-2 text-sm last:mb-0 last:border-0" style={{ borderColor: 'var(--border)' }}>
              <div className="flex items-center gap-2">
                <Chip tone="accent">{n.time}</Chip>
                <Chip tone={n.impact === 'Bullish' ? 'ok' : 'danger'}>{n.impact}</Chip>
              </div>
              <div className="mt-1 font-medium">{n.headline}</div>
            </div>
          ))}
        </Card>
      </div>

      <div className="grid gap-3 xl:grid-cols-[1.4fr_0.8fr_0.8fr]">
        <Card
          title={`Symbol Dossier · ${q.symbol}`}
          action={
            <div className="flex gap-2">
              <Button variant="primary" onClick={() => navigate('/trade')}>Trade Idea</Button>
              <Button onClick={() => navigate('/watchlists')}>Watch</Button>
            </div>
          }
        >
          <div className="mb-3 flex flex-wrap gap-2">
            {quotes.map((s) => (
              <button key={s.symbol} type="button" className="chip" onClick={() => setSelectedSymbol(s.symbol)}>
                {s.symbol}
              </button>
            ))}
          </div>
          <div className="mono text-3xl font-bold">{inr(q.ltp)}</div>
          <div className={clsx('mono text-sm', q.changePct >= 0 ? 'up' : 'down')}>{pct(q.changePct)}</div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Stat label="Open" value={inr(q.open)} />
            <Stat label="High" value={inr(q.high)} />
            <Stat label="Low" value={inr(q.low)} />
            <Stat label="Prev" value={inr(q.prevClose)} />
          </div>
        </Card>

        <Card title="Volume Anomaly">
          <div className="mono text-4xl font-bold">1.8×</div>
          <div className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>vs 20D average volume</div>
        </Card>

        <Card title="Setup Readiness">
          <div className="mono text-4xl font-bold" style={{ color: 'var(--accent)' }}>82</div>
          <ul className="mt-3 space-y-1 text-sm">
            <li>✓ Trend alignment</li>
            <li>✓ Volume confirmation</li>
            <li>✓ Key level proximity</li>
            <li>• Risk-reward OK</li>
          </ul>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-4">
        <Card title="Support / Resistance">
          <div className="space-y-2 text-sm mono">
            <div className="flex justify-between"><span>R2</span><span>{inr(q.ltp * 1.02)}</span></div>
            <div className="flex justify-between"><span>R1</span><span>{inr(q.ltp * 1.01)}</span></div>
            <div className="flex justify-between"><span>S1</span><span>{inr(q.ltp * 0.99)}</span></div>
            <div className="flex justify-between"><span>S2</span><span>{inr(q.ltp * 0.98)}</span></div>
          </div>
        </Card>
        <Card title="VWAP Distance">
          <div className="mono text-3xl font-bold up">+0.42%</div>
          <div className="mt-2 text-sm" style={{ color: 'var(--text-muted)' }}>Price above session VWAP</div>
        </Card>
        <Card title="Scenario Cards">
          <div className="space-y-2 text-sm">
            <div className="rounded-lg border p-2" style={{ borderColor: 'var(--border)' }}>If crude +3% → Energy↑ Airlines↓</div>
            <div className="rounded-lg border p-2" style={{ borderColor: 'var(--border)' }}>If USDINR spike → IT mixed</div>
          </div>
        </Card>
        <Card title="Weekly Edge">
          <div className="grid grid-cols-2 gap-2">
            <Stat label="Trades" value="18" />
            <Stat label="Win %" value="61%" />
            <Stat label="Avg R" value="1.4" />
            <Stat label="Net" value="+₹42k" tone="up" />
          </div>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title="AI-Sorted Watchlist Urgency">
          <table className="table">
            <thead>
              <tr><th>Symbol</th><th>Urgency</th><th>Why now</th></tr>
            </thead>
            <tbody>
              <tr><td>HDFCBANK</td><td><Chip tone="danger">High</Chip></td><td>RBI + volume spike</td></tr>
              <tr><td>RELIANCE</td><td><Chip tone="accent">Medium</Chip></td><td>Crude chain + own momentum</td></tr>
              <tr><td>TCS</td><td><Chip>Low</Chip></td><td>Soft IT tape</td></tr>
            </tbody>
          </table>
        </Card>
        <Card title="Post-Trade Autopsy">
          <Chip tone="ok">Well Executed</Chip>
          <ul className="mt-3 space-y-1 text-sm" style={{ color: 'var(--text-muted)' }}>
            <li>✓ Thesis matched outcome</li>
            <li>✓ Stop respected</li>
            <li>✓ Size within risk %</li>
            <li>• Exit could be tighter next time</li>
          </ul>
        </Card>
      </div>
    </div>
  )
}
