import { useCallback, useEffect, useState } from 'react'
import { ConnectNotice, LiveBadge } from '@/components/PageBits'
import { Modal, StockSearch } from '@/components/market'
import { Button, Card, Chip, EmptyState, Field, Notice, PageHeader, Segmented } from '@/components/ui'
import { apiGttCancel, apiGttCreate, apiGttList } from '@/lib/api'
import { jwtFromSession } from '@/lib/angel'
import { inr, sideLabel, toNum } from '@/lib/format'
import { bySymbol, type Instrument } from '@/lib/instruments'
import { useLiveStore } from '@/store/liveStore'

export function GttPage() {
  const connected = useLiveStore((s) => s.connected)
  const quoteMap = useLiveStore((s) => s.quoteMap)
  const fetchQuotes = useLiveStore((s) => s.fetchQuotes)
  const [rules, setRules] = useState<any[]>([])
  const [error, setError] = useState('')
  const [open, setOpen] = useState(false)
  const [ins, setIns] = useState<Instrument | null>(null)
  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY')
  const [trigger, setTrigger] = useState(0)
  const [price, setPrice] = useState(0)
  const [qty, setQty] = useState(1)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState<{ tone: 'ok' | 'danger'; text: string } | null>(null)

  const load = useCallback(async () => {
    const jwt = jwtFromSession()
    if (!jwt) return
    const r = await apiGttList(jwt)
    const body = r.data as any
    if (Array.isArray(body?.data)) {
      setRules(body.data)
      setError('')
    } else {
      setRules([])
      setError(body?.message && body.message !== 'SUCCESS' ? body.message : '')
    }
  }, [])

  useEffect(() => {
    void load()
    const id = setInterval(() => document.visibilityState === 'visible' && void load(), 20000)
    return () => clearInterval(id)
  }, [load, connected])

  const ltp = ins ? quoteMap[ins.symbol]?.ltp ?? 0 : 0

  useEffect(() => {
    if (!ins) return
    void fetchQuotes([ins.symbol])
  }, [ins, fetchQuotes])

  useEffect(() => {
    if (!ltp) return
    const t = Number((side === 'BUY' ? ltp * 0.97 : ltp * 1.05).toFixed(1))
    setTrigger(t)
    setPrice(t)
  }, [ltp, side])

  async function create() {
    const jwt = jwtFromSession()
    if (!jwt || !ins) return
    setBusy(true)
    const r = await apiGttCreate(jwt, {
      tradingsymbol: ins.tradingsymbol,
      symboltoken: ins.token,
      exchange: ins.exchange,
      transactiontype: side,
      producttype: 'DELIVERY',
      price: String(price),
      qty: String(qty),
      triggerprice: String(trigger),
      disclosedqty: String(qty),
      timeperiod: 365,
    })
    setBusy(false)
    const body = r.data as any
    if (body?.status && body?.data?.id) {
      setMsg({ tone: 'ok', text: `GTT created (ID ${body.data.id}).` })
      setOpen(false)
      await load()
    } else {
      setMsg({ tone: 'danger', text: body?.message || 'Could not create the GTT.' })
    }
  }

  async function cancel(r: any) {
    if (!window.confirm(`Cancel GTT for ${r.tradingsymbol}?`)) return
    const jwt = jwtFromSession()
    if (!jwt) return
    await apiGttCancel(jwt, { id: String(r.id), symboltoken: String(r.symboltoken), exchange: String(r.exchange) })
    await load()
  }

  const active = rules.filter((r) => /new|active/i.test(String(r.status)))
  const past = rules.filter((r) => !active.includes(r))

  return (
    <div className="space-y-5">
      <PageHeader
        title="GTT orders"
        subtitle="Good-till-triggered orders wait at Angel One for up to a year and fire when your trigger price is reached."
        actions={
          <>
            <LiveBadge kind="portfolio" />
            <Button size="sm" variant="primary" disabled={!connected} onClick={() => setOpen(true)}>
              New GTT
            </Button>
          </>
        }
      />
      <ConnectNotice message="Connect Angel One to manage GTT orders." />
      {msg ? <Notice tone={msg.tone}>{msg.text}</Notice> : null}
      {error ? <Notice tone="danger">{error}</Notice> : null}

      <Card title="Active" subtitle={`${active.length} waiting for trigger`} bodyClassName="!pt-0">
        {active.length ? (
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th>Stock</th>
                  <th>Side</th>
                  <th className="num">Trigger</th>
                  <th className="num">Limit price</th>
                  <th className="num">Qty</th>
                  <th className="num hidden sm:table-cell">Expires</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {active.map((r) => (
                  <tr key={r.id}>
                    <td className="font-medium">{String(r.tradingsymbol).replace(/-EQ$/, '')}</td>
                    <td className={sideLabel(r.transactiontype) === 'Buy' ? 'up' : 'down'}>{sideLabel(r.transactiontype)}</td>
                    <td className="num mono">{inr(toNum(r.triggerprice))}</td>
                    <td className="num mono">{inr(toNum(r.price))}</td>
                    <td className="num mono">{r.qty}</td>
                    <td className="num hidden sm:table-cell" style={{ color: 'var(--text-muted)' }}>
                      {r.expirydate ? new Date(r.expirydate).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}
                    </td>
                    <td className="num">
                      <Button size="sm" variant="ghost" className="btn-danger-text" onClick={() => cancel(r)}>
                        Cancel
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState
            title="No active GTT orders"
            description="Use a GTT to buy on a dip or book profit at a target without watching the screen."
          />
        )}
      </Card>

      {past.length ? (
        <Card title="History" bodyClassName="!pt-0">
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th>Stock</th>
                  <th>Side</th>
                  <th className="num">Trigger</th>
                  <th className="num">Qty</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {past.slice(0, 30).map((r) => (
                  <tr key={r.id}>
                    <td className="font-medium">{String(r.tradingsymbol).replace(/-EQ$/, '')}</td>
                    <td>{sideLabel(r.transactiontype)}</td>
                    <td className="num mono">{inr(toNum(r.triggerprice))}</td>
                    <td className="num mono">{r.qty}</td>
                    <td>
                      <Chip tone={/sent|trigger/i.test(r.status) ? 'buy' : 'default'}>{String(r.status).toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}</Chip>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      ) : null}

      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="New GTT order"
        footer={
          <>
            <Button onClick={() => setOpen(false)}>Cancel</Button>
            <Button variant={side === 'BUY' ? 'buy' : 'sell'} disabled={!ins || !trigger || !price || qty < 1 || busy} onClick={create}>
              {busy ? 'Creating…' : `Create ${side === 'BUY' ? 'buy' : 'sell'} GTT`}
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Field label="Stock">
            {ins ? (
              <div className="flex items-center justify-between rounded-xl px-3 py-2.5" style={{ background: 'var(--surface-2)' }}>
                <div>
                  <div className="font-medium">{ins.symbol}</div>
                  <div className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                    {bySymbol(ins.symbol)?.name} {ltp ? `· ₹${inr(ltp)}` : ''}
                  </div>
                </div>
                <Button size="sm" variant="ghost" onClick={() => setIns(null)}>
                  Change
                </Button>
              </div>
            ) : (
              <StockSearch kind="E" onSelect={setIns} autoFocus />
            )}
          </Field>
          <Segmented
            full
            value={side}
            onChange={setSide}
            options={[
              { id: 'BUY', label: 'Buy' },
              { id: 'SELL', label: 'Sell' },
            ]}
          />
          <div className="grid grid-cols-3 gap-3">
            <Field label="Trigger (₹)">
              <input className="field mono" type="number" step="0.05" value={trigger} onChange={(e) => setTrigger(Number(e.target.value))} />
            </Field>
            <Field label="Limit (₹)">
              <input className="field mono" type="number" step="0.05" value={price} onChange={(e) => setPrice(Number(e.target.value))} />
            </Field>
            <Field label="Quantity">
              <input className="field mono" type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} />
            </Field>
          </div>
          <p className="ty-caption" style={{ color: 'var(--text-soft)' }}>
            Delivery (CNC) only. Valid for 365 days. When the price touches the trigger, a limit order is sent at your limit price.
          </p>
        </div>
      </Modal>
    </div>
  )
}
