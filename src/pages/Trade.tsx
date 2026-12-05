import { useEffect, useState } from 'react'
import clsx from 'clsx'
import { IndexStrip } from '@/components/IndexStrip'
import { Button, Card, Chip, Segmented, Stat } from '@/components/ui'
import { apiCancelOrder, apiPlaceOrder } from '@/lib/api'
import { jwtFromSession } from '@/lib/angel'
import { bySymbol } from '@/lib/instruments'
import { inr } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'

export function Trade() {
  const { selectedSymbol, setSelectedSymbol, risk, setRisk, tradeMode } = useAppStore()
  const { quotes, orders, rms, refreshAll, connected } = useLiveStore()
  const q = quotes.find((x) => x.symbol === selectedSymbol) || quotes[0]
  const ins = bySymbol(q?.symbol || selectedSymbol)

  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY')
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT' | 'STOPLOSS_LIMIT' | 'STOPLOSS_MARKET'>('LIMIT')
  const [product, setProduct] = useState<'DELIVERY' | 'INTRADAY' | 'CARRYFORWARD'>('INTRADAY')
  const [qty, setQty] = useState(1)
  const [price, setPrice] = useState(0)
  const [sl, setSl] = useState(0)
  const [tp, setTp] = useState(0)
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!q) return
    setPrice(Number(q.ltp.toFixed(2)))
    setSl(Number((q.ltp * 0.99).toFixed(2)))
    setTp(Number((q.ltp * 1.02).toFixed(2)))
  }, [q?.symbol, q?.ltp])


  const riskAmt = Math.abs(price - sl) * qty
  const rewardAmt = Math.abs(tp - price) * qty
  const rr = riskAmt > 0 ? rewardAmt / riskAmt : 0
  const blocked =
    !connected ||
    risk.killSwitch ||
    (risk.strictStopLoss && !sl) ||
    (tradeMode === 'live' && riskAmt > (risk.maxDailyLoss * risk.maxRiskPct) / 100)

  async function submit() {
    const jwt = jwtFromSession()
    if (!jwt || !ins) {
      setMsg('Missing Angel session or instrument token')
      return
    }
    if (tradeMode === 'paper') {
      setMsg(`PAPER ${side} ${qty} ${ins.symbol} recorded locally (switch to LIVE to hit Angel).`)
      setStep(1)
      return
    }
    setBusy(true)
    const angelOrderType =
      orderType === 'MARKET'
        ? 'MARKET'
        : orderType === 'LIMIT'
          ? 'LIMIT'
          : orderType === 'STOPLOSS_LIMIT'
            ? 'STOPLOSS_LIMIT'
            : 'STOPLOSS_MARKET'
    const res = await apiPlaceOrder(jwt, {
      variety: 'NORMAL',
      tradingsymbol: ins.tradingsymbol,
      symboltoken: ins.token,
      transactiontype: side,
      exchange: ins.exchange,
      ordertype: angelOrderType,
      producttype: product,
      duration: 'DAY',
      price: angelOrderType === 'MARKET' || angelOrderType === 'STOPLOSS_MARKET' ? '0' : String(price),
      squareoff: '0',
      stoploss: '0',
      quantity: String(qty),
      triggerprice:
        angelOrderType === 'STOPLOSS_LIMIT' || angelOrderType === 'STOPLOSS_MARKET' ? String(sl) : '0',
    })
    setBusy(false)
    const data = res.data as any
    if (data?.status && data?.data?.orderid) {
      setMsg(`Order placed · id ${data.data.orderid}`)
      await refreshAll()
      setStep(1)
    } else {
      setMsg(data?.message || data?._note || 'Order failed — check static IP whitelist / margins / session')
    }
  }

  return (
    <div className="space-y-3">
      <IndexStrip />
      {!connected && (
        <div className="card p-3 text-sm down">Connect Angel One first to trade live.</div>
      )}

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
              <button key={s.symbol} type="button" className="chip" onClick={() => setSelectedSymbol(s.symbol)}>
                {s.symbol}
              </button>
            ))}
          </div>

          <div className="mb-4 flex items-end justify-between gap-3">
            <div>
              <div className="text-sm font-semibold">{q?.symbol || '—'}</div>
              <div className="mono text-2xl font-bold">{q ? inr(q.ltp) : '—'}</div>
            </div>
            <Segmented value={side} options={[{ id: 'BUY', label: 'BUY' }, { id: 'SELL', label: 'SELL' }]} onChange={setSide} />
          </div>

          {step === 1 && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Order type</label>
                  <select className="field mt-1" value={orderType} onChange={(e) => setOrderType(e.target.value as typeof orderType)}>
                    <option value="MARKET">MARKET</option>
                    <option value="LIMIT">LIMIT</option>
                    <option value="STOPLOSS_LIMIT">SL</option>
                    <option value="STOPLOSS_MARKET">SL-M</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Product</label>
                  <select className="field mt-1" value={product} onChange={(e) => setProduct(e.target.value as typeof product)}>
                    <option value="DELIVERY">CNC / DELIVERY</option>
                    <option value="INTRADAY">MIS / INTRADAY</option>
                    <option value="CARRYFORWARD">NRML</option>
                  </select>
                </div>
                <div>
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Qty</label>
                  <input className="field mt-1" type="number" value={qty} onChange={(e) => setQty(Number(e.target.value))} />
                </div>
                <div>
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Price</label>
                  <input className="field mt-1" type="number" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
                </div>
                <div>
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Stop / trigger</label>
                  <input className="field mt-1" type="number" value={sl} onChange={(e) => setSl(Number(e.target.value))} />
                </div>
                <div>
                  <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Target (UI)</label>
                  <input className="field mt-1" type="number" value={tp} onChange={(e) => setTp(Number(e.target.value))} />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <Stat label="Notional" value={`₹${inr(price * qty, 0)}`} />
                <Stat label="Risk" value={`₹${inr(riskAmt, 0)}`} tone="down" />
                <Stat label="Reward" value={`₹${inr(rewardAmt, 0)}`} tone="up" />
                <Stat label="R:R" value={rr.toFixed(2)} />
              </div>
              <Button variant="primary" disabled={!q} onClick={() => setStep(2)}>Review Risk</Button>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-3">
              <div className="rounded-xl border p-3 text-sm" style={{ borderColor: 'var(--border)', background: 'var(--surface-2)' }}>
                {tradeMode.toUpperCase()} {side} {qty} {q?.symbol} · {product} / {orderType}
                <div className="mono mt-1">Entry {price} · SL/trigger {sl} · TP {tp}</div>
                {blocked && <div className="mt-2 down">Blocked by risk gates or disconnected session.</div>}
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setStep(1)}>Back</Button>
                <Button variant="primary" disabled={blocked} onClick={() => setStep(3)}>Continue</Button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-3">
              <div className="text-sm">Confirm sending to Angel One (or paper log).</div>
              <div className="flex gap-2">
                <Button onClick={() => setStep(2)}>Back</Button>
                <Button variant={side === 'BUY' ? 'buy' : 'sell'} disabled={busy} onClick={submit}>
                  Confirm {side}
                </Button>
              </div>
            </div>
          )}
          {msg && <div className="mt-3 text-sm" style={{ color: 'var(--text-muted)' }}>{msg}</div>}
        </Card>

        <div className="space-y-3">
          <Card title="Funds (RMS)">
            {rms ? (
              <div className="grid grid-cols-2 gap-3">
                <Stat label="Available" value={rms.availablecash || rms.net} />
                <Stat label="Collateral" value={rms.collateral || '—'} />
                <Stat label="Utilized" value={rms.utiliseddebits || rms.utilisedpayout || '—'} />
                <Stat label="Net" value={rms.net || '—'} />
              </div>
            ) : (
              <div className="text-sm" style={{ color: 'var(--text-muted)' }}>RMS not loaded</div>
            )}
          </Card>
          <Card title="Risk">
            <label className="flex items-center justify-between text-sm">
              <span>Kill-switch</span>
              <input type="checkbox" checked={risk.killSwitch} onChange={(e) => setRisk({ killSwitch: e.target.checked })} />
            </label>
            <label className="mt-2 flex items-center justify-between text-sm">
              <span>Strict SL</span>
              <input type="checkbox" checked={risk.strictStopLoss} onChange={(e) => setRisk({ strictStopLoss: e.target.checked })} />
            </label>
          </Card>
          <Button
            variant="sell"
            className="w-full"
            onClick={async () => {
              const jwt = jwtFromSession()
              if (!jwt) return
              const open = orders.filter((o: any) => String(o.status).toUpperCase().includes('OPEN') || String(o.status).toUpperCase().includes('TRIGGER'))
              for (const o of open.slice(0, 10)) {
                await apiCancelOrder(jwt, String(o.orderid), o.variety || 'NORMAL')
              }
              setMsg(`Cancel requested for ${open.length} open orders`)
              await refreshAll()
            }}
          >
            Cancel open orders
          </Button>
        </div>
      </div>

      <Card title="Order book (live)">
        <table className="table">
          <thead>
            <tr><th>Time</th><th>Symbol</th><th>Side</th><th>Qty</th><th>Price</th><th>Status</th></tr>
          </thead>
          <tbody>
            {orders.slice(0, 20).map((o: any, i: number) => (
              <tr key={`${o.orderid}-${i}`}>
                <td className="mono text-xs">{o.updatetime}</td>
                <td>{o.tradingsymbol}</td>
                <td className={clsx(String(o.transactiontype).toUpperCase() === 'BUY' ? 'up' : 'down')}>{o.transactiontype}</td>
                <td className="mono">{o.quantity}</td>
                <td className="mono">{o.price}</td>
                <td><Chip>{o.status}</Chip></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!orders.length && <div className="text-sm" style={{ color: 'var(--text-muted)' }}>No orders</div>}
      </Card>
    </div>
  )
}
