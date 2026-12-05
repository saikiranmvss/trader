import { useMemo, useState } from 'react'
import { IndexStrip } from '@/components/IndexStrip'
import { Button, Card, Chip, Segmented, Stat } from '@/components/ui'
import { orders } from '@/data/mock'
import { inr, signed } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import clsx from 'clsx'

export function Trade() {
  const { quotes, selectedSymbol, setSelectedSymbol, risk, setRisk, tradeMode } = useAppStore()
  const q = quotes.find((x) => x.symbol === selectedSymbol) ?? quotes[0]
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY')
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT' | 'SL' | 'SL-M'>('LIMIT')
  const [product, setProduct] = useState<'CNC' | 'MIS' | 'NRML'>('MIS')
  const [qty, setQty] = useState(50)
  const [price, setPrice] = useState(q.ltp)
  const [sl, setSl] = useState(Number((q.ltp * 0.99).toFixed(2)))
  const [tp, setTp] = useState(Number((q.ltp * 1.02).toFixed(2)))
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [msg, setMsg] = useState('')

  const riskAmt = useMemo(() => Math.abs(price - sl) * qty, [price, sl, qty])
  const rewardAmt = useMemo(() => Math.abs(tp - price) * qty, [tp, price, qty])
  const rr = riskAmt > 0 ? rewardAmt / riskAmt : 0
  const notional = price * qty

  const blocked =
    risk.killSwitch ||
    (risk.strictStopLoss && !sl) ||
    riskAmt > (risk.maxDailyLoss * risk.maxRiskPct) / 100

  function submit() {
    if (blocked) {
      setMsg('Blocked by risk gates. Check stop-loss / kill-switch / max risk.')
      return
    }
    setMsg(
      `${tradeMode.toUpperCase()} ${side} ${qty} ${q.symbol} ${orderType} @ ${price} accepted (local paper ledger).`,
    )
    setStep(1)
  }

  return (
    <div className="space-y-3">
      <IndexStrip />
      <div className="grid gap-3 xl:grid-cols-[1.3fr_0.9fr]">
        <Card
          title="Order Execution"
          action={
            <div className="flex gap-2 text-xs">
              <Chip tone={step === 1 ? 'accent' : 'default'}>1 Intent</Chip>
              <Chip tone={step === 2 ? 'accent' : 'default'}>2 Risk</Chip>
              <Chip tone={step === 3 ? 'accent' : 'default'}>3 Confirm</Chip>
            </div>
          }
        >
          <div className="mb-3 flex flex-wrap gap-2">
            {quotes.map((s) => (
              <button key={s.symbol} type="button" className="chip" onClick={() => {
                setSelectedSymbol(s.symbol)
                setPrice(s.ltp)
                setSl(Number((s.ltp * 0.99).toFixed(2)))
                setTp(Number((s.ltp * 1.02).toFixed(2)))
              }}>
                {s.symbol}
              </button>
            ))}
          </div>

          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">{q.symbol}</div>
              <div className="mono text-2xl font-bold">{inr(q.ltp)}</div>
            </div>
            <Segmented value={side} options={[{ id: 'BUY', label: 'BUY' }, { id: 'SELL', label: 'SELL' }]} onChange={setSide} />
          </div>

          {step === 1 && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Order type</label>
                  <select className="field mt-1" value={orderType} onChange={(e) => setOrderType(e.target.value as typeof orderType)}>
                    <option>MARKET</option><option>LIMIT</option><option>SL</option><option>SL-M</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Product</label>
                  <select className="field mt-1" value={product} onChange={(e) => setProduct(e.target.value as typeof product)}>
                    <option>CNC</option><option>MIS</option><option>NRML</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Qty</label>
                  <input className="field mt-1" type="number" value={qty} onChange={(e) => setQty(Number(e.target.value))} />
                  <div className="mt-2 flex gap-2">
                    {[25, 50, 100, 250].map((n) => (
                      <button key={n} type="button" className="chip" onClick={() => setQty(n)}>{n}</button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Price</label>
                  <input className="field mt-1" type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
                </div>
                <div>
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Stop-loss</label>
                  <input className="field mt-1" type="number" value={sl} onChange={(e) => setSl(Number(e.target.value))} />
                </div>
                <div>
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Target</label>
                  <input className="field mt-1" type="number" value={tp} onChange={(e) => setTp(Number(e.target.value))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label="Notional" value={`₹${inr(notional, 0)}`} />
                <Stat label="Risk (SL)" value={`₹${inr(riskAmt, 0)}`} tone="down" />
                <Stat label="Reward (TP)" value={`₹${inr(rewardAmt, 0)}`} tone="up" />
                <Stat label="R:R" value={rr.toFixed(2)} />
              </div>
              <Button variant="primary" onClick={() => setStep(2)}>Review Risk</Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="rounded-xl border p-3 text-sm" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                <div>{side} {qty} {q.symbol} via {product} / {orderType}</div>
                <div className="mono mt-1">Entry {inr(price)} · SL {inr(sl)} · TP {inr(tp)}</div>
                <div className="mt-2">Estimated risk ₹{inr(riskAmt, 0)} · R:R {rr.toFixed(2)}</div>
                {blocked && <div className="mt-2 down">Risk gate blocked this ticket.</div>}
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setStep(1)}>Back</Button>
                <Button variant="primary" disabled={blocked} onClick={() => setStep(3)}>Continue</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="text-sm">Confirm {tradeMode.toUpperCase()} order. This cannot be undone once sent to broker.</div>
              <div className="flex gap-2">
                <Button onClick={() => setStep(2)}>Back</Button>
                <Button variant={side === 'BUY' ? 'buy' : 'sell'} onClick={submit}>
                  Confirm {side}
                </Button>
              </div>
            </div>
          )}

          {msg && <div className="mt-3 text-sm" style={{ color: 'var(--ok)' }}>{msg}</div>}
        </Card>

        <div className="space-y-3">
          <Card title="Live Account & Margin">
            <div className="grid grid-cols-2 gap-3">
              <Stat label="Ledger" value="₹2,45,000" />
              <Stat label="Available" value="₹1,82,400" />
              <Stat label="Used" value="₹32,600" />
              <Stat label="Utilization" value="17.8%" />
            </div>
          </Card>

          <Card title="Risk Systems (Always On)">
            <div className="space-y-2 text-sm">
              {[
                ['Kill-switch', risk.killSwitch, () => setRisk({ killSwitch: !risk.killSwitch })],
                ['Strict stop-loss', risk.strictStopLoss, () => setRisk({ strictStopLoss: !risk.strictStopLoss })],
              ].map(([label, on, toggle]) => (
                <label key={String(label)} className="flex items-center justify-between gap-2">
                  <span>{label as string}</span>
                  <input type="checkbox" checked={on as boolean} onChange={toggle as () => void} />
                </label>
              ))}
              <div className="text-xs" style={{ color: 'var(--text-soft)' }}>
                Max daily loss ₹{inr(risk.maxDailyLoss, 0)} · Max risk/trade {risk.maxRiskPct}% · Max positions {risk.maxPositions}
              </div>
            </div>
          </Card>

          <Card title="Discipline Score">
            <div className="mono text-3xl font-bold" style={{ color: 'var(--ok)' }}>92/100</div>
            <div className="mt-2 text-xs" style={{ color: 'var(--text-muted)' }}>Risk limits respected · No revenge trades · SL present</div>
          </Card>

          <Button variant="sell" className="w-full" onClick={() => setMsg('Panic flatten queued (confirm with broker API next).')}>
            Panic Flatten — Square off all
          </Button>
        </div>
      </div>

      <Card title="Order Lifecycle Wall">
        <div className="scroll-x">
          <table className="table">
            <thead>
              <tr>
                <th>Time</th><th>Symbol</th><th>Side</th><th>Qty</th><th>Price</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={`${o.time}-${o.symbol}`}>
                  <td className="mono">{o.time}</td>
                  <td>{o.symbol}</td>
                  <td className={clsx(o.side === 'B' ? 'up' : 'down')}>{o.side}</td>
                  <td className="mono">{o.qty}</td>
                  <td className="mono">{inr(o.price)}</td>
                  <td><Chip tone={o.status === 'Filled' ? 'ok' : o.status === 'Rejected' ? 'danger' : 'accent'}>{o.status}</Chip></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
