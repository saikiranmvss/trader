import { useState } from 'react'
import { StockSearch } from '@/components/market'
import { Button, Card, Field, ListRow, Notice, PageHeader, Segmented } from '@/components/ui'
import { apiEstimateCharges } from '@/lib/api'
import { jwtFromSession } from '@/lib/angel'
import { inr, money, toNum } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'

function Num({ label, value, onChange, step = '0.05', hint }: { label: string; value: number; onChange: (v: number) => void; step?: string; hint?: string }) {
  return (
    <Field label={label} hint={hint}>
      <input className="field mono" type="number" inputMode="decimal" step={step} value={value || ''} onChange={(e) => onChange(Number(e.target.value))} />
    </Field>
  )
}

function PositionSize() {
  const risk = useAppStore((s) => s.risk)
  const rms = useLiveStore((s) => s.rms)
  const [capital, setCapital] = useState(toNum(rms?.net) || 100000)
  const [riskPct, setRiskPct] = useState(risk.maxRiskPct || 1)
  const [entry, setEntry] = useState(0)
  const [stop, setStop] = useState(0)
  const perShare = Math.abs(entry - stop)
  const riskAmt = (capital * riskPct) / 100
  const qty = perShare ? Math.floor(riskAmt / perShare) : 0
  const cost = qty * entry
  return (
    <Card title="Position size" subtitle="How many shares to buy so a stop-out costs only what you planned">
      <div className="grid grid-cols-2 gap-3">
        <Num label="Capital (₹)" value={capital} onChange={setCapital} step="1000" />
        <Num label="Risk per trade (%)" value={riskPct} onChange={setRiskPct} step="0.25" />
        <Num label="Entry price (₹)" value={entry} onChange={setEntry} />
        <Num label="Stop-loss (₹)" value={stop} onChange={setStop} />
      </div>
      <div className="mt-4 rounded-2xl px-4" style={{ background: 'var(--surface-2)' }}>
        <ListRow label="Quantity">
          <span className="font-semibold" style={{ color: 'var(--text)' }}>
            {qty ? `${qty.toLocaleString('en-IN')} shares` : '—'}
          </span>
        </ListRow>
        <ListRow label="Amount at risk">{money(qty * perShare, 0)}</ListRow>
        <ListRow label="Capital needed">{money(cost, 0)}</ListRow>
        <ListRow label="Share of capital">{capital && cost ? `${((cost / capital) * 100).toFixed(1)}%` : '—'}</ListRow>
      </div>
    </Card>
  )
}

function estimate(buy: number, sell: number, qty: number, product: 'DELIVERY' | 'INTRADAY') {
  const bt = buy * qty
  const st = sell * qty
  const turnover = bt + st
  const brk = (v: number) => (product === 'DELIVERY' ? Math.min(20, Math.max(2, v * 0.001)) : Math.min(20, v * 0.0003))
  const brokerage = (bt ? brk(bt) : 0) + (st ? brk(st) : 0)
  const stt = product === 'DELIVERY' ? turnover * 0.001 : st * 0.00025
  const exchange = turnover * 0.0000297
  const sebi = turnover * 0.000001
  const stamp = product === 'DELIVERY' ? bt * 0.00015 : bt * 0.00003
  const gst = (brokerage + exchange + sebi) * 0.18
  const dp = product === 'DELIVERY' && st ? 20 * 1.18 : 0
  const total = brokerage + stt + exchange + sebi + stamp + gst + dp
  return { brokerage, stt, exchange, sebi, stamp, gst, dp, total, gross: st - bt, net: st - bt - total }
}

function Charges() {
  const quoteMap = useLiveStore((s) => s.quoteMap)
  const fetchQuotes = useLiveStore((s) => s.fetchQuotes)
  const [product, setProduct] = useState<'DELIVERY' | 'INTRADAY'>('INTRADAY')
  const [buy, setBuy] = useState(1000)
  const [sell, setSell] = useState(1010)
  const [qty, setQty] = useState(100)
  const [sym, setSym] = useState<{ symbol: string; token: string; exchange: string } | null>(null)
  const [exact, setExact] = useState<string>('')
  const e = estimate(buy, sell, qty, product)

  const fetchExact = async () => {
    const jwt = jwtFromSession()
    if (!jwt || !sym) return
    const legs = [
      { product_type: product, transaction_type: 'BUY', quantity: qty, price: buy, exchange: sym.exchange, symbol_name: sym.symbol, token: sym.token },
      { product_type: product, transaction_type: 'SELL', quantity: qty, price: sell, exchange: sym.exchange, symbol_name: sym.symbol, token: sym.token },
    ]
    const r = await apiEstimateCharges(jwt, legs)
    const total = (r.data as any)?.data?.summary?.total_charges
    setExact(total !== undefined ? money(total) : (r.data as any)?.message || 'Unavailable')
  }

  return (
    <Card title="Charges and break-even" subtitle="Brokerage, taxes and net profit for a round trip">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <Segmented
          value={product}
          onChange={setProduct}
          options={[
            { id: 'INTRADAY', label: 'Intraday' },
            { id: 'DELIVERY', label: 'Delivery' },
          ]}
        />
      </div>
      <StockSearch
        kind="E"
        placeholder="Optional: pick a stock to prefill its price"
        onSelect={async (i) => {
          setSym({ symbol: i.tradingsymbol, token: i.token, exchange: i.exchange })
          setExact('')
          const [q] = await fetchQuotes([i.symbol])
          const p = q?.ltp ?? quoteMap[i.symbol]?.ltp
          if (p) {
            setBuy(Number(p.toFixed(2)))
            setSell(Number((p * 1.01).toFixed(2)))
          }
        }}
      />
      <div className="mt-3 grid grid-cols-3 gap-3">
        <Num label="Buy (₹)" value={buy} onChange={setBuy} />
        <Num label="Sell (₹)" value={sell} onChange={setSell} />
        <Num label="Quantity" value={qty} onChange={setQty} step="1" />
      </div>
      <div className="mt-4 rounded-2xl px-4" style={{ background: 'var(--surface-2)' }}>
        <ListRow label="Brokerage">{money(e.brokerage)}</ListRow>
        <ListRow label="STT">{money(e.stt)}</ListRow>
        <ListRow label="Exchange + SEBI">{money(e.exchange + e.sebi)}</ListRow>
        <ListRow label="Stamp duty">{money(e.stamp)}</ListRow>
        <ListRow label="GST">{money(e.gst)}</ListRow>
        {e.dp ? <ListRow label="DP charges">{money(e.dp)}</ListRow> : null}
        <ListRow label="Total charges">
          <span className="font-semibold" style={{ color: 'var(--text)' }}>
            {money(e.total)}
          </span>
        </ListRow>
        <ListRow label="Net profit">
          <span className={`font-semibold ${e.net >= 0 ? 'up' : 'down'}`}>{money(e.net)}</span>
        </ListRow>
        <ListRow label="Break-even move">{qty ? `${money(e.total / qty)} per share` : '—'}</ListRow>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Button size="sm" disabled={!sym} onClick={fetchExact}>
          Get exact charges from Angel One
        </Button>
        {exact ? <span className="ty-subhead">Angel One: {exact}</span> : null}
      </div>
      <p className="ty-caption mt-3" style={{ color: 'var(--text-soft)' }}>
        Estimate based on standard NSE equity rates. Actual charges may differ slightly.
      </p>
    </Card>
  )
}

function Pivots() {
  const [h, setH] = useState(0)
  const [l, setL] = useState(0)
  const [c, setC] = useState(0)
  const p = (h + l + c) / 3
  const levels = h && l && c
    ? [
        ['Resistance 3', h + 2 * (p - l)],
        ['Resistance 2', p + (h - l)],
        ['Resistance 1', 2 * p - l],
        ['Pivot', p],
        ['Support 1', 2 * p - h],
        ['Support 2', p - (h - l)],
        ['Support 3', l - 2 * (h - p)],
      ]
    : []
  return (
    <Card title="Pivot points" subtitle="Classic floor-trader levels from the previous session">
      <div className="grid grid-cols-3 gap-3">
        <Num label="High" value={h} onChange={setH} />
        <Num label="Low" value={l} onChange={setL} />
        <Num label="Close" value={c} onChange={setC} />
      </div>
      {levels.length ? (
        <div className="mt-4 rounded-2xl px-4" style={{ background: 'var(--surface-2)' }}>
          {levels.map(([name, v]) => (
            <ListRow key={name as string} label={name as string}>
              <span className={`mono ${String(name).startsWith('R') ? 'down' : String(name).startsWith('S') ? 'up' : ''}`}>{inr(v as number)}</span>
            </ListRow>
          ))}
        </div>
      ) : null}
    </Card>
  )
}

function Averaging() {
  const [q1, setQ1] = useState(0)
  const [p1, setP1] = useState(0)
  const [q2, setQ2] = useState(0)
  const [p2, setP2] = useState(0)
  const qty = q1 + q2
  const avg = qty ? (q1 * p1 + q2 * p2) / qty : 0
  return (
    <Card title="Average price" subtitle="Your new average after adding to a position">
      <div className="grid grid-cols-2 gap-3">
        <Num label="Current qty" value={q1} onChange={setQ1} step="1" />
        <Num label="Current avg (₹)" value={p1} onChange={setP1} />
        <Num label="Add qty" value={q2} onChange={setQ2} step="1" />
        <Num label="Add at (₹)" value={p2} onChange={setP2} />
      </div>
      <div className="mt-4 rounded-2xl px-4" style={{ background: 'var(--surface-2)' }}>
        <ListRow label="Total quantity">{qty || '—'}</ListRow>
        <ListRow label="New average">{avg ? money(avg) : '—'}</ListRow>
        <ListRow label="Total invested">{money(q1 * p1 + q2 * p2, 0)}</ListRow>
      </div>
      {q2 && p2 < p1 ? (
        <div className="mt-3">
          <Notice tone="warn">Averaging down increases risk on a losing trade. Make sure it was part of your plan.</Notice>
        </div>
      ) : null}
    </Card>
  )
}

function RiskReward() {
  const [entry, setEntry] = useState(0)
  const [stop, setStop] = useState(0)
  const [target, setTarget] = useState(0)
  const [qty, setQty] = useState(100)
  const [costs, setCosts] = useState(40)
  const risk = Math.abs(entry - stop)
  const reward = Math.abs(target - entry)
  const rr = risk ? reward / risk : 0
  const plannedLoss = risk * qty + costs
  const plannedProfit = reward * qty - costs
  const netRr = plannedLoss > 0 ? plannedProfit / plannedLoss : 0
  const breakEvenWin = netRr > 0 ? 1 / (1 + netRr) : rr ? 1 / (1 + rr) : 0
  return (
    <Card title="Risk to reward" subtitle="Including costs — prefer ≥ 1:2 net before real money">
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        <Num label="Entry" value={entry} onChange={setEntry} />
        <Num label="Stop" value={stop} onChange={setStop} />
        <Num label="Target" value={target} onChange={setTarget} />
        <Num label="Shares" value={qty} onChange={setQty} step="1" />
        <Num label="Est. costs (₹)" value={costs} onChange={setCosts} step="1" />
      </div>
      <div className="mt-4 rounded-2xl px-4" style={{ background: 'var(--surface-2)' }}>
        <ListRow label="Gross reward : risk">{rr ? `1 : ${rr.toFixed(2)}` : '—'}</ListRow>
        <ListRow label="Net after costs">{netRr ? `1 : ${netRr.toFixed(2)}` : '—'}</ListRow>
        <ListRow label="Planned net loss">{money(plannedLoss, 0)}</ListRow>
        <ListRow label="Potential net profit">{money(plannedProfit, 0)}</ListRow>
        <ListRow label="Break-even win rate">{netRr || rr ? `${(breakEvenWin * 100).toFixed(0)}%` : '—'}</ListRow>
        <ListRow label="Verdict">
          {netRr || rr
            ? (netRr || rr) >= 2
              ? <span className="up">Favourable</span>
              : (netRr || rr) >= 1
                ? 'Acceptable'
                : <span className="down">Poor</span>
            : '—'}
        </ListRow>
      </div>
    </Card>
  )
}

export function ToolsPage() {
  return (
    <div className="space-y-5">
      <PageHeader title="Calculators" subtitle="Calculators to plan trades before you place them." />
      <div className="grid gap-5 lg:grid-cols-2">
        <PositionSize />
        <Charges />
        <RiskReward />
        <Pivots />
        <Averaging />
      </div>
    </div>
  )
}
