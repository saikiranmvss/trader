import { useEffect, useMemo, useRef, useState } from 'react'
import { SignalPanel } from '@/components/signals'
import { ForecastPanel, sessionLabel } from '@/components/forecast'
import { LiveBadge, LivePrice } from '@/components/live'
import { nextTradingDay } from '@/lib/forecast'
import type { TradePlan } from '@/lib/signals'
import { toast } from '@/store/toastStore'
import { isPaperOrderLive } from '@/store/paperStore'
import { PaperOrdersTable } from '@/components/paper'
import { useSearchParams } from 'react-router-dom'
import clsx from 'clsx'
import { ConnectNotice } from '@/components/PageBits'
import { confirmModeSwitch } from '@/components/Header'
import { Button, Card, Change, Chip, EmptyState, Field, ListRow, Notice, PageHeader, Stat, Switch } from '@/components/ui'
import { apiCancelOrder, apiPlaceOrder } from '@/lib/api'
import { jwtFromSession } from '@/lib/angel'
import { bySymbol, INSTRUMENTS } from '@/lib/instruments'
import { inr, money, orderStatus, sideLabel, signedMoney, toNum } from '@/lib/format'
import { useQuotesFor } from '@/lib/hooks'
import { PriceChart } from '@/components/PriceChart'
import { StockSearch, WatchButton } from '@/components/market'
import { useAppStore } from '@/store/appStore'
import { useJournalStore } from '@/store/journalStore'
import { useLiveStore } from '@/store/liveStore'
import { paperPositions, usePaperStore } from '@/store/paperStore'

type Side = 'BUY' | 'SELL'
type OrderType = 'LIMIT' | 'MARKET' | 'STOPLOSS_LIMIT' | 'STOPLOSS_MARKET'
type Product = 'INTRADAY' | 'DELIVERY' | 'CARRYFORWARD'

const orderTypeLabels: Record<OrderType, string> = {
  LIMIT: 'Limit',
  MARKET: 'Market',
  STOPLOSS_LIMIT: 'Stop-loss limit (SL)',
  STOPLOSS_MARKET: 'Stop-loss market (SL-M)',
}

const productLabels: Record<Product, string> = {
  INTRADAY: 'Intraday (MIS)',
  DELIVERY: 'Delivery (CNC)',
  CARRYFORWARD: 'Carry forward (NRML)',
}

function isOpenOrder(o: any) {
  const s = String(o.status).toLowerCase()
  return s.includes('open') || s.includes('trigger') || s.includes('pending')
}

export function Trade() {
  const { selectedSymbol, setSelectedSymbol, risk, setRisk, tradeMode, setTradeMode } = useAppStore()
  const { orders, positions, rms, refreshAll, connected, quoteMap: liveQuotes } = useLiveStore()
  const paperFills = usePaperStore((s) => s.fills)
  const paperOrders = usePaperStore((s) => s.orders)
  const placePaper = usePaperStore((s) => s.place)
  const cancelPaper = usePaperStore((s) => s.cancel)
  const startingCash = usePaperStore((s) => s.startingCash)
  const isPaper = tradeMode === 'paper'
  const addJournal = useJournalStore((s) => s.add)
  const [params] = useSearchParams()
  const planFromUrl = useRef(params.get('sl') || params.get('tp') ? { sl: Number(params.get('sl')), tp: Number(params.get('tp')) } : null)
  const [thesis, setThesis] = useState('')

  const [side, setSide] = useState<Side>(params.get('side') === 'SELL' ? 'SELL' : 'BUY')
  const [orderType, setOrderType] = useState<OrderType>('LIMIT')
  const [product, setProduct] = useState<Product>('INTRADAY')
  const [qty, setQty] = useState(1)
  const [price, setPrice] = useState(0)
  const [sl, setSl] = useState(0)
  const [tp, setTp] = useState(0)
  const [step, setStep] = useState<'details' | 'review'>('details')
  const [result, setResult] = useState<{ tone: 'ok' | 'danger' | 'info'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    const s = params.get('symbol')
    if (s && bySymbol(s)) setSelectedSymbol(s)
  }, [params, setSelectedSymbol])

  const picked = bySymbol(selectedSymbol)
  const ins = picked && picked.kind === 'E' ? picked : INSTRUMENTS.find((i) => i.symbol === 'RELIANCE')!
  const { quoteMap } = useQuotesFor([ins.symbol])
  const q = quoteMap[ins.symbol]
  const ltp = q?.ltp ?? 0

  useEffect(() => {
    if (!ltp) return
    const dir = side === 'BUY' ? 1 : -1
    setPrice(Number(ltp.toFixed(2)))
    const plan = planFromUrl.current
    planFromUrl.current = null
    setSl(plan?.sl || Number((ltp * (1 - dir * 0.01)).toFixed(2)))
    setTp(plan?.tp || Number((ltp * (1 + dir * 0.02)).toFixed(2)))
    // Only reset levels when the stock or side changes, not on every tick.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ins.symbol, side, Boolean(ltp)])

  const isMarket = orderType === 'MARKET' || orderType === 'STOPLOSS_MARKET'
  const entry = isMarket ? ltp : price
  const riskAmt = sl ? Math.abs(entry - sl) * qty : 0
  const rewardAmt = tp ? Math.abs(tp - entry) * qty : 0
  const rr = riskAmt > 0 ? rewardAmt / riskAmt : 0
  const perTradeLimit = (risk.maxDailyLoss * risk.maxRiskPct) / 100
  const openPositions =
    tradeMode === 'paper'
      ? paperPositions(paperFills).filter((p) => p.netQty !== 0).length
      : positions.filter((p: any) => toNum(p.netqty) !== 0).length
  const paperPos = paperPositions(paperFills)
  const paperRealized = paperPos.reduce((s, p) => s + p.realized, 0)
  const paperDeployed = paperPos.reduce((s, p) => s + Math.abs(p.netQty) * p.avgPrice, 0)
  const paperLive = paperOrders.filter(isPaperOrderLive)
  const perShareRisk = sl ? Math.abs(entry - sl) : 0
  const sizedQty = perShareRisk ? Math.max(1, Math.floor(perTradeLimit / perShareRisk)) : 0
  const nudge = (pct: number) => setPrice((p) => Number((p * (1 + pct / 100)).toFixed(2)))

  const dayPnl = useMemo(() => {
    if (isPaper) {
      return paperPos.reduce((s, p) => {
        const px = liveQuotes[p.symbol]?.ltp || p.avgPrice
        return s + (px - p.avgPrice) * p.netQty
      }, paperRealized)
    }
    return positions.reduce((s: number, p: any) => s + toNum(p.pnl ?? p.unrealised ?? p.unrealized), 0)
  }, [isPaper, paperPos, liveQuotes, positions, paperRealized])

  const issues = useMemo(() => {
    const list: string[] = []
    if (!connected && !isPaper) list.push('Connect Angel One to place live orders.')
    if (isPaper && isMarket && !ltp) list.push('A live price is needed for a market order. Use a limit order or connect Angel One.')
    if (risk.killSwitch) list.push('New orders are paused. Turn off “Pause new orders” to continue.')
    if (dayPnl <= -Math.abs(risk.maxDailyLoss))
      list.push(
        `Daily loss limit hit (${money(dayPnl, 0)} vs cap −${money(risk.maxDailyLoss, 0)}). New risk is blocked — protect capital.`,
      )
    if (qty < 1 || !Number.isInteger(qty)) list.push('Quantity must be a whole number of at least 1.')
    if (!isMarket && price <= 0) list.push('Enter a limit price.')
    if (risk.strictStopLoss && !sl) list.push('A stop-loss is required by your risk settings.')
    if (sl && entry && side === 'BUY' && sl >= entry) list.push('For a buy order, the stop-loss must be below the entry price.')
    if (sl && entry && side === 'SELL' && sl <= entry) list.push('For a sell order, the stop-loss must be above the entry price.')
    if (riskAmt > perTradeLimit)
      list.push(`This trade risks ${money(riskAmt, 0)}, above your per-trade limit of ${money(perTradeLimit, 0)}.`)
    if (openPositions >= risk.maxPositions)
      list.push(`You already have ${openPositions} open positions, which is your limit.`)
    if (rr > 0 && rr < 1)
      list.push('Risk-to-reward is under 1:1 after your levels — prefer ≥ 1:2 for real money.')
    return list
  }, [
    connected,
    isPaper,
    ltp,
    risk,
    dayPnl,
    qty,
    isMarket,
    price,
    sl,
    entry,
    side,
    riskAmt,
    perTradeLimit,
    openPositions,
    rr,
  ])

  const applyPlan = (p: TradePlan) => {
    setSide(p.side)
    // Side change resets levels via the effect above, so queue the plan for it.
    planFromUrl.current = { sl: p.stop, tp: p.target }
    if (p.side === side) {
      setSl(p.stop)
      setTp(p.target)
      setPrice(p.entry)
      planFromUrl.current = null
    }
    setStep('details')
  }

  async function submit() {
    setResult(null)
    const logJournal = () =>
      addJournal({
        symbol: ins.symbol,
        side,
        qty,
        entry,
        stop: sl,
        target: tp,
        thesis,
        tags: [],
        mode: tradeMode,
      })
    if (isPaper) {
      const stopType = orderType.startsWith('STOPLOSS')
      const o = placePaper(
        {
          symbol: ins.symbol,
          side,
          qty,
          type: orderType,
          price: isMarket ? 0 : price,
          trigger: stopType ? sl : 0,
          product,
          stop: stopType ? undefined : sl || undefined,
          target: tp || undefined,
          note: thesis || undefined,
        },
        ltp,
      )
      if (o.status === 'REJECTED') {
        setResult({ tone: 'danger', text: 'Paper order rejected: no live price available for a market order.' })
        return
      }
      logJournal()
      const filled = o.status === 'COMPLETE'
      const text = filled
        ? `Paper order filled: ${sideLabel(side)} ${qty} ${ins.symbol} at ${money(o.fillPrice)}.${sl || tp ? ' Stop-loss and target orders are now active.' : ''}`
        : `Paper order placed: ${sideLabel(side)} ${qty} ${ins.symbol}. It's ${o.status === 'OPEN' ? 'open' : 'waiting for its trigger'} and fills when the live price reaches ${money(stopType ? sl : price)}.`
      setResult({ tone: filled ? 'ok' : 'info', text })
      toast({ title: filled ? 'Paper order filled' : 'Paper order placed', body: `${sideLabel(side)} ${qty} ${ins.symbol}`, tone: 'ok', href: '/orders' })
      setThesis('')
      setStep('details')
      return
    }
    const jwt = jwtFromSession()
    if (!jwt) {
      setResult({ tone: 'danger', text: 'Your Angel One session has expired. Reconnect and try again.' })
      return
    }
    setBusy(true)
    const res = await apiPlaceOrder(jwt, {
      variety: orderType.startsWith('STOPLOSS') ? 'STOPLOSS' : 'NORMAL',
      tradingsymbol: ins.tradingsymbol,
      symboltoken: ins.token,
      transactiontype: side,
      exchange: ins.exchange,
      ordertype: orderType,
      producttype: product,
      duration: 'DAY',
      price: isMarket ? '0' : String(price),
      squareoff: '0',
      stoploss: '0',
      quantity: String(qty),
      triggerprice: orderType.startsWith('STOPLOSS') ? String(sl) : '0',
    })
    setBusy(false)
    const data = res.data as any
    if (data?.status && data?.data?.orderid) {
      logJournal()
      setThesis('')
      setResult({ tone: 'ok', text: `Order placed. Order ID ${data.data.orderid}. Saved to your journal.` })
      setStep('details')
      await refreshAll()
    } else {
      setResult({
        tone: 'danger',
        text: `Order not placed. ${data?.message || 'Check your margin, session, and registered static IP.'}`,
      })
    }
  }

  async function cancelOrder(o: any) {
    const jwt = jwtFromSession()
    if (!jwt) return
    await apiCancelOrder(jwt, String(o.orderid), o.variety || 'NORMAL')
    await refreshAll()
  }

  async function cancelAll() {
    const open = orders.filter(isOpenOrder)
    if (!open.length) {
      setResult({ tone: 'info', text: 'There are no open orders to cancel.' })
      return
    }
    if (!window.confirm(`Cancel all ${open.length} open orders?`)) return
    const jwt = jwtFromSession()
    if (!jwt) return
    for (const o of open) await apiCancelOrder(jwt, String(o.orderid), o.variety || 'NORMAL')
    setResult({ tone: 'info', text: `Cancellation requested for ${open.length} open orders.` })
    await refreshAll()
  }

  const placeLabel = `Place ${tradeMode === 'paper' ? 'paper ' : ''}${side === 'BUY' ? 'buy' : 'sell'} order`
  const openCount = orders.filter(isOpenOrder).length

  return (
    <div className="space-y-5">
      <PageHeader title="Trade" subtitle="Place orders on NSE and BSE through your Angel One account." />

      <ConnectNotice message="Connect your account to see live prices and place orders." />
      {tradeMode === 'paper' ? (
        <Notice
          tone="info"
          title="Paper trading is on"
          action={
            <Button size="sm" onClick={() => confirmModeSwitch('live') && setTradeMode('live')}>
              Switch to live
            </Button>
          }
        >
          Orders are simulated with live prices and never sent to the exchange. Market orders fill instantly; limit and stop orders wait
          until the price reaches them. Your stop-loss and target become automatic exit orders.
        </Notice>
      ) : (
        <Notice tone="warn" title="Live trading is on">
          Orders are sent to Angel One and use real money.
        </Notice>
      )}

      <div className="grid gap-5 xl:grid-cols-[1.35fr_0.9fr]">
        <Card
          title={step === 'details' ? 'New order' : 'Review order'}
          subtitle={step === 'details' ? 'Step 1 of 2' : 'Step 2 of 2'}
        >
          <StockSearch
            kind="E"
            placeholder="Search any stock to trade"
            onSelect={(i) => {
              setSelectedSymbol(i.symbol)
              setStep('details')
            }}
          />
          <div className="mb-5 mt-4 flex flex-wrap items-end justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="ty-title3">{ins.symbol}</span>
                <span className="chip">{ins.exchange}</span>
                <WatchButton symbol={ins.symbol} size="icon" />
              </div>
              <div className="ty-footnote truncate" style={{ color: 'var(--text-soft)' }}>
                {ins.name}
              </div>
            </div>
            <div className="text-right">
              <div className="flex flex-wrap items-center gap-2"><LivePrice value={ltp} className="text-[28px] font-semibold leading-tight tracking-[-0.026em]" /><LiveBadge /></div>
              {q ? <Change value={q.change} pctValue={q.changePct} /> : null}
            </div>
          </div>
          <div className="mb-5">
            <PriceChart symbol={ins.symbol} height={120} compact />
          </div>

          <div className="mb-5 grid grid-cols-2 gap-1 rounded-full p-[3px]" style={{ background: 'var(--surface-2)' }}>
            {(['BUY', 'SELL'] as Side[]).map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => {
                  setSide(s)
                  setStep('details')
                }}
                className="rounded-full py-2 text-[15px] font-medium transition"
                style={{
                  background: side === s ? (s === 'BUY' ? 'var(--buy)' : 'var(--sell)') : 'transparent',
                  color: side === s ? '#fff' : 'var(--text-muted)',
                }}
              >
                {s === 'BUY' ? 'Buy' : 'Sell'}
              </button>
            ))}
          </div>

          {step === 'details' && (
            <div className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Order type">
                  <select className="field" value={orderType} onChange={(e) => setOrderType(e.target.value as OrderType)}>
                    {Object.entries(orderTypeLabels).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field label="Product">
                  <select className="field" value={product} onChange={(e) => setProduct(e.target.value as Product)}>
                    {Object.entries(productLabels).map(([id, label]) => (
                      <option key={id} value={id}>
                        {label}
                      </option>
                    ))}
                  </select>
                </Field>
                <Field
                  label="Quantity"
                  hint={sizedQty ? `Your risk limit allows up to ${sizedQty.toLocaleString('en-IN')} shares` : 'Number of shares'}
                >
                  <div className="flex gap-2">
                    <input
                      className="field mono"
                      type="number"
                      inputMode="numeric"
                      min={1}
                      step={1}
                      value={qty}
                      onChange={(e) => setQty(Number(e.target.value))}
                    />
                    <Button size="sm" className="shrink-0" disabled={!sizedQty} onClick={() => setQty(sizedQty)}>
                      Size by risk
                    </Button>
                  </div>
                </Field>
                <Field label="Limit price (₹)" hint={isMarket ? 'Executes at the best available price' : undefined}>
                  <input
                    className="field mono"
                    type="number"
                    inputMode="decimal"
                    step="0.05"
                    disabled={isMarket}
                    value={isMarket ? '' : price}
                    placeholder={isMarket ? 'Market price' : ''}
                    onChange={(e) => setPrice(Number(e.target.value))}
                  />
                  {!isMarket ? (
                    <div className="mt-2 flex flex-wrap gap-1.5 whitespace-nowrap">
                      {[-1, -0.5, 0.5, 1].map((p) => (
                        <button key={p} type="button" className="chip" onClick={() => nudge(p)}>
                          {p > 0 ? '+' : '−'}
                          {Math.abs(p)}%
                        </button>
                      ))}
                      <button type="button" className="chip" disabled={!ltp} onClick={() => setPrice(Number(ltp.toFixed(2)))}>
                        Last price
                      </button>
                    </div>
                  ) : null}
                </Field>
                <Field
                  label="Stop-loss (₹)"
                  hint={
                    orderType.startsWith('STOPLOSS')
                      ? 'Also used as the trigger price'
                      : isPaper
                        ? 'Becomes an automatic stop-loss exit'
                        : 'Used to calculate your risk'
                  }
                >
                  <input
                    className="field mono"
                    type="number"
                    inputMode="decimal"
                    step="0.05"
                    value={sl || ''}
                    onChange={(e) => setSl(Number(e.target.value))}
                  />
                </Field>
                <Field label="Target (₹)" hint={isPaper ? 'Becomes an automatic exit order' : 'For planning only; not sent to the exchange'}>
                  <input
                    className="field mono"
                    type="number"
                    inputMode="decimal"
                    step="0.05"
                    value={tp || ''}
                    onChange={(e) => setTp(Number(e.target.value))}
                  />
                </Field>
                <Field label="Trade note (optional)" hint="Saved to your journal with the order" className="sm:col-span-2">
                  <input className="field" value={thesis} placeholder="Why are you taking this trade?" onChange={(e) => setThesis(e.target.value)} />
                </Field>
              </div>

              <div className="grid grid-cols-2 gap-4 rounded-2xl p-4 sm:grid-cols-4" style={{ background: 'var(--surface-2)' }}>
                <Stat label="Order value" value={money(entry * qty, 0)} />
                <Stat label="Max loss" value={money(riskAmt, 0)} tone={riskAmt ? 'down' : undefined} />
                <Stat label="Potential gain" value={money(rewardAmt, 0)} tone={rewardAmt ? 'up' : undefined} />
                <Stat label="Reward to risk" value={rr ? `${rr.toFixed(2)} : 1` : '—'} />
              </div>

              <Button variant="primary" size="lg" className="w-full sm:w-auto" disabled={!ltp && isMarket} onClick={() => setStep('review')}>
                Review order
              </Button>
            </div>
          )}

          {step === 'review' && (
            <div className="space-y-5">
              <div className="rounded-2xl px-4" style={{ background: 'var(--surface-2)' }}>
                <ListRow label="Action">
                  <span className={side === 'BUY' ? 'up' : 'down'}>
                    {sideLabel(side)} {qty} × {ins.symbol}
                  </span>
                </ListRow>
                <ListRow label="Order type">{orderTypeLabels[orderType]}</ListRow>
                <ListRow label="Product">{productLabels[product]}</ListRow>
                <ListRow label="Price">{isMarket ? `Market (≈ ${money(ltp)})` : money(price)}</ListRow>
                <ListRow label="Stop-loss">{sl ? money(sl) : 'None'}</ListRow>
                <ListRow label="Target">{tp ? money(tp) : 'None'}</ListRow>
                <ListRow label="Estimated value">{money(entry * qty)}</ListRow>
                <ListRow label="Mode">{tradeMode === 'paper' ? 'Paper (simulated)' : 'Live (real money)'}</ListRow>
              </div>

              {issues.length > 0 ? (
                <Notice tone="danger" title="This order can't be placed yet">
                  <ul className="mt-1 list-disc space-y-0.5 pl-4">
                    {issues.map((i) => (
                      <li key={i}>{i}</li>
                    ))}
                  </ul>
                </Notice>
              ) : (
                <Notice tone="ok">All risk checks passed.</Notice>
              )}

              <div className="flex flex-wrap gap-2">
                <Button onClick={() => setStep('details')}>Edit order</Button>
                <Button
                  variant={side === 'BUY' ? 'buy' : 'sell'}
                  size="lg"
                  disabled={busy || issues.length > 0}
                  onClick={submit}
                >
                  {busy ? 'Placing order…' : placeLabel}
                </Button>
              </div>
            </div>
          )}

          {result && (
            <div className="mt-5">
              <Notice tone={result.tone}>{result.text}</Notice>
            </div>
          )}
        </Card>

        <div className="space-y-5">
          <Card title="Signals" subtitle={`Automated read on ${ins.symbol}`}>
            <SignalPanel symbol={ins.symbol} onApply={applyPlan} compact />
          </Card>

          <Card title={`Outlook for ${sessionLabel(nextTradingDay())}`} subtitle="Use the expected range to size your stop-loss and target">
            <ForecastPanel symbol={ins.symbol} compact />
          </Card>

          <Card title="Funds" subtitle={isPaper ? 'Paper account' : 'From your Angel One account'}>
            {isPaper ? (
              <div className="grid grid-cols-2 gap-4">
                <Stat label="Virtual cash" value={money(startingCash + paperRealized - paperDeployed, 0)} />
                <Stat label="Deployed" value={money(paperDeployed, 0)} />
                <Stat label="Realised P&L" value={signedMoney(paperRealized, 0)} tone={paperRealized > 0 ? 'up' : paperRealized < 0 ? 'down' : undefined} />
                <Stat label="Open orders" value={String(paperLive.length)} />
              </div>
            ) : rms ? (
              <div className="grid grid-cols-2 gap-4">
                <Stat label="Available cash" value={money(rms.availablecash ?? rms.net, 0)} />
                <Stat label="Net balance" value={money(rms.net, 0)} />
                <Stat label="Used margin" value={money(rms.utiliseddebits, 0)} />
                <Stat label="Collateral" value={money(rms.collateral, 0)} />
              </div>
            ) : (
              <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
                {connected ? 'Loading your funds…' : 'Connect Angel One to see your available funds.'}
              </p>
            )}
          </Card>

          <Card title="Risk controls">
            <div className="list-row">
              <div>
                <div className="list-row-label">Pause new orders</div>
                <div className="list-row-desc">Blocks every new order until turned off</div>
              </div>
              <Switch label="Pause new orders" checked={risk.killSwitch} onChange={(v) => setRisk({ killSwitch: v })} />
            </div>
            <div className="list-row">
              <div>
                <div className="list-row-label">Require stop-loss</div>
                <div className="list-row-desc">Orders must include a stop-loss price</div>
              </div>
              <Switch label="Require stop-loss" checked={risk.strictStopLoss} onChange={(v) => setRisk({ strictStopLoss: v })} />
            </div>
            <ListRow label="Max risk per trade">{money(perTradeLimit, 0)}</ListRow>
            <ListRow label="Open positions">
              {openPositions} of {risk.maxPositions}
            </ListRow>
            <div className="pt-3">
              <Button variant="danger" className="w-full" disabled={!connected || !openCount} onClick={cancelAll}>
                Cancel all open orders{openCount ? ` (${openCount})` : ''}
              </Button>
            </div>
          </Card>
        </div>
      </div>

      {isPaper ? (
        <Card
          title="Paper orders"
          subtitle={paperOrders.length ? `${paperLive.length} open · ${paperOrders.length} total` : undefined}
          bodyClassName="!pt-0"
        >
          <PaperOrdersTable limit={25} showAction={false} />
        </Card>
      ) : null}

      <Card
        className={isPaper ? 'hidden' : undefined}
        title="Today's orders"
        subtitle={orders.length ? `${orders.length} orders` : undefined}
        bodyClassName="!pt-0"
      >
        {orders.length ? (
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Stock</th>
                  <th>Side</th>
                  <th className="num">Qty</th>
                  <th className="num">Price</th>
                  <th>Status</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {orders.slice(0, 25).map((o: any, i: number) => {
                  const st = orderStatus(o.status)
                  return (
                    <tr key={`${o.orderid}-${i}`}>
                      <td className="mono" style={{ color: 'var(--text-muted)' }}>
                        {String(o.updatetime || '').split(' ').pop()}
                      </td>
                      <td className="font-medium">{String(o.tradingsymbol).replace('-EQ', '')}</td>
                      <td className={clsx(sideLabel(o.transactiontype) === 'Buy' ? 'up' : 'down')}>
                        {sideLabel(o.transactiontype)}
                      </td>
                      <td className="num mono">{o.quantity}</td>
                      <td className="num mono">{toNum(o.price) ? inr(toNum(o.price)) : 'Market'}</td>
                      <td>
                        <Chip tone={st.tone}>{st.label}</Chip>
                      </td>
                      <td className="num">
                        {isOpenOrder(o) ? (
                          <Button size="sm" variant="ghost" className="btn-danger-text" onClick={() => cancelOrder(o)}>
                            Cancel
                          </Button>
                        ) : null}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title="No orders today" description="Orders you place will appear here." />
        )}
      </Card>
    </div>
  )
}
