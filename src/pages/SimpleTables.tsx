import { Download } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { ConnectNotice, ErrorNotice, LiveBadge } from '@/components/PageBits'
import { Modal } from '@/components/market'
import { Button, Card, Chip, EmptyState, Field, Notice, PageHeader, Segmented, StatCard } from '@/components/ui'
import { apiCancelOrder, apiModifyOrder, apiPlaceOrder } from '@/lib/api'
import { jwtFromSession } from '@/lib/angel'
import { inr, money, orderStatus, productLabel, sideLabel, signedMoney, toNum } from '@/lib/format'
import { downloadFile, toCsv } from '@/lib/hooks'
import { bySymbol } from '@/lib/instruments'
import { useJournalStore } from '@/store/journalStore'
import { stripSeries, useLiveStore } from '@/store/liveStore'
import { isPaperOrderLive, paperPositions, usePaperStore } from '@/store/paperStore'
import { useAppStore } from '@/store/appStore'
import { PaperOrdersTable } from '@/components/paper'
import { toast } from '@/store/toastStore'
import { LivePrice } from '@/components/live'
import { TomorrowChip } from '@/components/forecast'
import { useForecasts } from '@/lib/forecast'

function Pnl({ value }: { value: number }) {
  return <span className={clsx('mono', value > 0 ? 'up' : value < 0 ? 'down' : '')}>{signedMoney(value)}</span>
}

function useEmptyCopy(what: string) {
  const connected = useLiveStore((s) => s.connected)
  return connected
    ? { title: `No ${what}`, description: undefined }
    : { title: `No ${what} to show`, description: 'Connect Angel One to load your portfolio.' }
}

async function exitLive(p: any) {
  const jwt = jwtFromSession()
  const qty = Math.abs(toNum(p.netqty))
  if (!jwt || !qty) return { ok: false, message: 'Nothing to exit.' }
  const res = await apiPlaceOrder(jwt, {
    variety: 'NORMAL',
    tradingsymbol: String(p.tradingsymbol),
    symboltoken: String(p.symboltoken),
    transactiontype: toNum(p.netqty) > 0 ? 'SELL' : 'BUY',
    exchange: String(p.exchange),
    ordertype: 'MARKET',
    producttype: String(p.producttype),
    duration: 'DAY',
    price: '0',
    squareoff: '0',
    stoploss: '0',
    quantity: String(qty),
  })
  const d = res.data as any
  return { ok: Boolean(d?.status && d?.data?.orderid), message: d?.message || '' }
}

export function PositionsPage() {
  const navigate = useNavigate()
  const { positions, quoteMap, refreshPortfolio } = useLiveStore()
  const { fills, exitPosition, reset } = usePaperStore()
  const journal = useJournalStore()
  const tradeMode = useAppStore((s) => s.tradeMode)
  const [tab, setTab] = useState<'live' | 'paper'>(tradeMode)
  const empty = useEmptyCopy('positions today')
  const pnl = (p: any) => {
    const ltp = toNum(quoteMap[stripSeries(p.tradingsymbol)]?.ltp)
    const buy = toNum(p.totalbuyvalue ?? p.buyamount)
    const sell = toNum(p.totalsellvalue ?? p.sellamount)
    if (ltp && Number.isFinite(buy) && Number.isFinite(sell) && (buy || sell)) return sell - buy + toNum(p.netqty) * ltp
    return toNum(p.pnl) || toNum(p.unrealised) || 0
  }
  const total = positions.reduce((s: number, p: any) => s + pnl(p), 0)
  const open = positions.filter((p: any) => toNum(p.netqty) !== 0)

  const paper = paperPositions(fills)
  const paperUnreal = (p: (typeof paper)[number]) => (p.netQty ? ((quoteMap[p.symbol]?.ltp ?? p.avgPrice) - p.avgPrice) * p.netQty : 0)
  const paperTotal = paper.reduce((s, p) => s + p.realized + paperUnreal(p), 0)

  const closeJournal = (symbol: string, price: number) => {
    const e = journal.entries.find((x) => x.symbol === symbol && x.exit === undefined)
    if (e) journal.update(e.id, { exit: price, exitDate: new Date().toISOString() })
  }

  const exitOne = async (p: any) => {
    const sym = stripSeries(p.tradingsymbol)
    if (!window.confirm(`Exit ${Math.abs(toNum(p.netqty))} ${sym} at market price?`)) return
    const r = await exitLive(p)
    toast({ title: r.ok ? `Exit order placed for ${sym}` : `Couldn't exit ${sym}`, body: r.ok ? undefined : r.message, tone: r.ok ? 'ok' : 'danger' })
    if (r.ok) closeJournal(sym, toNum(p.ltp))
    await refreshPortfolio()
  }

  const exitAll = async () => {
    if (!open.length) return
    if (!window.confirm(`Exit all ${open.length} open positions at market price?`)) return
    if (!window.confirm('Are you sure? This sends market orders immediately.')) return
    let ok = 0
    for (const p of open) if ((await exitLive(p)).ok) ok += 1
    toast({ title: `Exit orders placed for ${ok} of ${open.length} positions`, tone: ok === open.length ? 'ok' : 'warn' })
    await refreshPortfolio()
  }

  const exitPaper = (p: (typeof paper)[number]) => {
    const price = quoteMap[p.symbol]?.ltp ?? p.avgPrice
    const o = exitPosition(p.symbol, price)
    if (!o) return
    closeJournal(p.symbol, o.fillPrice ?? price)
    toast({ title: `Closed paper position in ${p.symbol}`, body: `at ₹${inr(o.fillPrice ?? price)}`, tone: 'ok' })
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Positions" subtitle="Today's intraday and carry-forward positions. P&L updates with every tick." actions={<LiveBadge />} />
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { id: 'live', label: `Live (${open.length})` },
          { id: 'paper', label: `Paper (${paper.filter((p) => p.netQty).length})` },
        ]}
      />

      {tab === 'live' ? (
        <>
          <ConnectNotice />
          <ErrorNotice />
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <StatCard label="Total P&L" value={signedMoney(total, 0)} tone={total > 0 ? 'up' : total < 0 ? 'down' : undefined} />
            <StatCard label="Open" value={String(open.length)} />
            <StatCard label="Closed" value={String(positions.length - open.length)} />
          </div>

          <Card
            title="All positions"
            action={
              open.length ? (
                <Button size="sm" variant="danger" onClick={exitAll}>
                  Exit all
                </Button>
              ) : null
            }
            bodyClassName="!pt-0"
          >
            {positions.length ? (
              <div className="scroll-x">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Stock</th>
                      <th>Product</th>
                      <th className="num">Qty</th>
                      <th className="num">Avg. price</th>
                      <th className="num">Last price</th>
                      <th className="num">P&L</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {positions.map((p: any, i: number) => {
                      const qty = toNum(p.netqty)
                      const sym = stripSeries(p.tradingsymbol || p.symbolname)
                      return (
                        <tr key={`${p.tradingsymbol}-${i}`}>
                          <td className="cursor-pointer" onClick={() => navigate(`/stock/${encodeURIComponent(sym)}`)}>
                            <div className="font-medium">{sym}</div>
                            <div className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                              {qty === 0 ? 'Closed' : qty > 0 ? 'Long' : 'Short'}
                            </div>
                          </td>
                          <td style={{ color: 'var(--text-muted)' }}>{productLabel(p.producttype)}</td>
                          <td className="num mono">{Number.isFinite(qty) ? qty : '—'}</td>
                          <td className="num mono">{inr(toNum(p.netprice ?? p.averageprice ?? p.avgnetprice))}</td>
                          <td className="num"><LivePrice value={toNum(quoteMap[sym]?.ltp ?? p.ltp)} /></td>
                          <td className="num">
                            <Pnl value={pnl(p)} />
                          </td>
                          <td className="num">
                            {qty !== 0 ? (
                              <Button size="sm" onClick={() => exitOne(p)}>
                                Exit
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
              <EmptyState
                title={empty.title}
                description={empty.description ?? 'Positions you open today will appear here.'}
                action={
                  <Button size="sm" variant="primary" onClick={() => navigate('/trade')}>
                    Place an order
                  </Button>
                }
              />
            )}
          </Card>
        </>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
            <StatCard label="Paper P&L" value={signedMoney(paperTotal, 0)} tone={paperTotal > 0 ? 'up' : paperTotal < 0 ? 'down' : undefined} />
            <StatCard label="Open" value={String(paper.filter((p) => p.netQty).length)} />
            <StatCard label="Fills" value={String(fills.length)} />
          </div>
          <Card
            title="Paper positions"
            subtitle="Practice trades valued at live prices"
            action={
              fills.length ? (
                <Button size="sm" variant="danger" onClick={() => window.confirm('Reset all paper trades?') && reset()}>
                  Reset
                </Button>
              ) : null
            }
            bodyClassName="!pt-0"
          >
            {paper.length ? (
              <div className="scroll-x">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Stock</th>
                      <th className="num">Qty</th>
                      <th className="num">Avg. price</th>
                      <th className="num">Last price</th>
                      <th className="num">Unrealised</th>
                      <th className="num">Realised</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {paper.map((p) => (
                      <tr key={p.symbol}>
                        <td className="font-medium">{p.symbol}</td>
                        <td className="num mono">{p.netQty}</td>
                        <td className="num mono">{p.netQty ? inr(p.avgPrice) : '—'}</td>
                        <td className="num"><LivePrice value={quoteMap[p.symbol]?.ltp} /></td>
                        <td className="num">
                          <Pnl value={paperUnreal(p)} />
                        </td>
                        <td className="num">
                          <Pnl value={p.realized} />
                        </td>
                        <td className="num">
                          {p.netQty ? (
                            <Button size="sm" onClick={() => exitPaper(p)}>
                              Exit
                            </Button>
                          ) : null}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState
                title="No paper trades yet"
                description="Switch to paper mode and place an order to practise without real money."
                action={
                  <Button size="sm" variant="primary" onClick={() => navigate('/trade')}>
                    Open trade ticket
                  </Button>
                }
              />
            )}
          </Card>
        </>
      )}
    </div>
  )
}

export function HoldingsPage() {
  const navigate = useNavigate()
  const { holdings, quoteMap } = useLiveStore()
  const empty = useEmptyCopy('holdings')
  const ltpOf = (h: any) => toNum(quoteMap[stripSeries(h.tradingsymbol)]?.ltp) || toNum(h.ltp)
  const invested = holdings.reduce((s: number, h: any) => s + toNum(h.averageprice) * toNum(h.quantity) || s, 0)
  const current = holdings.reduce((s: number, h: any) => s + ltpOf(h) * toNum(h.quantity) || s, 0)
  const dayChange = holdings.reduce((s: number, h: any) => {
    const close = toNum(quoteMap[stripSeries(h.tradingsymbol)]?.prevClose) || toNum(h.close)
    return close ? s + (ltpOf(h) - close) * toNum(h.quantity) : s
  }, 0)
  const pnl = current - invested
  const holdSyms = useMemo(() => holdings.map((h: any) => stripSeries(h.tradingsymbol)), [holdings])
  const { forecasts } = useForecasts(holdSyms)
  const swing = holdings.reduce((s: number, h: any) => {
    const f = forecasts[stripSeries(h.tradingsymbol)]
    return f ? s + ltpOf(h) * toNum(h.quantity) * f.sigma : s
  }, 0)

  const exportCsv = () =>
    downloadFile(
      'holdings.csv',
      toCsv(
        holdings.map((h: any) => ({
          symbol: stripSeries(h.tradingsymbol),
          quantity: h.quantity,
          avg_cost: h.averageprice,
          ltp: ltpOf(h),
          value: ltpOf(h) * toNum(h.quantity),
          pnl: (ltpOf(h) - toNum(h.averageprice)) * toNum(h.quantity),
        })),
      ),
    )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Holdings"
        subtitle="Long-term shares in your demat account."
        actions={
          <>
            <Button size="sm" disabled={!holdings.length} onClick={exportCsv}>
              <Download size={14} /> Export
            </Button>
            <LiveBadge />
          </>
        }
      />
      <ConnectNotice />
      <ErrorNotice />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <StatCard label="Next-session swing" value={swing ? `±${money(swing, 0)}` : '—'} foot="Typical one-day move in value" />
        <StatCard label="Invested" value={holdings.length ? money(invested, 0) : '—'} />
        <StatCard label="Current value" value={holdings.length ? money(current, 0) : '—'} />
        <StatCard label="Today" value={holdings.length ? signedMoney(dayChange, 0) : '—'} tone={dayChange > 0 ? 'up' : dayChange < 0 ? 'down' : undefined} />
        <StatCard
          label="Total returns"
          value={holdings.length ? signedMoney(pnl, 0) : '—'}
          tone={pnl > 0 ? 'up' : pnl < 0 ? 'down' : undefined}
          foot={invested ? `${pnl >= 0 ? '+' : '−'}${Math.abs((pnl / invested) * 100).toFixed(2)}%` : undefined}
        />
      </div>

      <Card title="All holdings" bodyClassName="!pt-0">
        {holdings.length ? (
          <div className="scroll-x">
            <table className="table">
              <thead>
                <tr>
                  <th>Stock</th>
                  <th className="num">Qty</th>
                  <th className="num">Avg. cost</th>
                  <th className="num">Last price</th>
                  <th className="num hidden sm:table-cell">Value</th>
                  <th className="num">Returns</th>
                  <th className="num">Next session</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {holdings.map((h: any, i: number) => {
                  const sym = stripSeries(h.tradingsymbol)
                  const qty = toNum(h.quantity)
                  const avg = toNum(h.averageprice)
                  const ltp = ltpOf(h)
                  const ret = (ltp - avg) * qty
                  return (
                    <tr key={`${h.tradingsymbol}-${i}`}>
                      <td className="cursor-pointer" onClick={() => navigate(`/stock/${encodeURIComponent(sym)}`)}>
                        <div className="font-medium">{sym}</div>
                        <div className="ty-caption max-w-[180px] truncate" style={{ color: 'var(--text-soft)' }}>
                          {bySymbol(sym)?.name}
                        </div>
                      </td>
                      <td className="num mono">{qty}</td>
                      <td className="num mono">{inr(avg)}</td>
                      <td className="num"><LivePrice value={ltp} /></td>
                      <td className="num mono hidden sm:table-cell">{inr(ltp * qty)}</td>
                      <td className="num">
                        <Pnl value={ret} />
                        <div className="ty-caption mono" style={{ color: 'var(--text-soft)' }}>
                          {avg ? `${ret >= 0 ? '+' : '−'}${Math.abs(((ltp - avg) / avg) * 100).toFixed(2)}%` : ''}
                        </div>
                      </td>
                      <td className="num"><TomorrowChip f={forecasts[sym]} showRange /></td>
                      <td className="num">
                        <Button size="sm" onClick={() => navigate(`/trade?side=SELL&symbol=${encodeURIComponent(sym)}`)}>
                          Sell
                        </Button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyState title={empty.title} description={empty.description ?? 'Shares you buy for delivery will appear here.'} />
        )}
      </Card>
    </div>
  )
}

type OrderFilter = 'all' | 'open' | 'completed' | 'rejected' | 'trades' | 'paper'

function isOpen(o: any) {
  const s = orderStatus(o.status).label.toLowerCase()
  return s === 'open' || s === 'trigger pending'
}

export function OrdersPage() {
  const { orders, trades, refreshPortfolio } = useLiveStore()
  const empty = useEmptyCopy('orders today')
  const tradeMode = useAppStore((s) => s.tradeMode)
  const paperOrders = usePaperStore((s) => s.orders)
  const [filter, setFilter] = useState<OrderFilter>(tradeMode === 'paper' ? 'paper' : 'all')
  const [paperFilter, setPaperFilter] = useState<'all' | 'open' | 'completed'>('all')
  const [editing, setEditing] = useState<any | null>(null)
  const [price, setPrice] = useState(0)
  const [qty, setQty] = useState(0)
  const [trigger, setTrigger] = useState(0)
  const [msg, setMsg] = useState('')

  const filtered = orders.filter((o: any) => {
    if (filter === 'all') return true
    if (filter === 'open') return isOpen(o)
    return orderStatus(o.status).label.toLowerCase() === filter
  })

  const startEdit = (o: any) => {
    setEditing(o)
    setPrice(toNum(o.price))
    setQty(toNum(o.quantity))
    setTrigger(toNum(o.triggerprice))
    setMsg('')
  }

  const saveEdit = async () => {
    const jwt = jwtFromSession()
    if (!jwt || !editing) return
    const res = await apiModifyOrder(jwt, {
      variety: String(editing.variety || 'NORMAL'),
      orderid: String(editing.orderid),
      ordertype: String(editing.ordertype),
      producttype: String(editing.producttype),
      duration: String(editing.duration || 'DAY'),
      price: String(price),
      quantity: String(qty),
      triggerprice: String(trigger || 0),
      tradingsymbol: String(editing.tradingsymbol),
      symboltoken: String(editing.symboltoken),
      exchange: String(editing.exchange),
    })
    const d = res.data as any
    if (d?.status) {
      toast({ title: 'Order modified', tone: 'ok' })
      setEditing(null)
      await refreshPortfolio()
    } else setMsg(d?.message || 'Could not modify the order.')
  }

  const cancel = async (o: any) => {
    if (!window.confirm(`Cancel order for ${stripSeries(o.tradingsymbol)}?`)) return
    const jwt = jwtFromSession()
    if (!jwt) return
    await apiCancelOrder(jwt, String(o.orderid), o.variety || 'NORMAL')
    await refreshPortfolio()
  }

  return (
    <div className="space-y-5">
      <PageHeader title="Orders" subtitle="Every order placed today through Angel One." actions={<LiveBadge kind="portfolio" />} />
      <ConnectNotice />
      <ErrorNotice />

      <div className="scroll-x">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: `All (${orders.length})` },
            { id: 'open', label: `Open (${orders.filter(isOpen).length})` },
            { id: 'completed', label: 'Completed' },
            { id: 'rejected', label: 'Rejected' },
            { id: 'trades', label: `Trade book (${trades.length})` },
            { id: 'paper', label: `Paper (${paperOrders.length})` },
          ]}
        />
      </div>

      {filter === 'paper' ? (
        <Card
          title="Paper orders"
          subtitle="Simulated orders, filled against live prices"
          action={
            <Segmented
              value={paperFilter}
              onChange={setPaperFilter}
              options={[
                { id: 'all', label: 'All' },
                { id: 'open', label: `Open (${paperOrders.filter(isPaperOrderLive).length})` },
                { id: 'completed', label: 'Filled' },
              ]}
            />
          }
          bodyClassName="!pt-0"
        >
          <PaperOrdersTable filter={paperFilter} />
        </Card>
      ) : filter === 'trades' ? (
        <Card title="Executed trades" subtitle="Each fill reported by the exchange" bodyClassName="!pt-0">
          {trades.length ? (
            <div className="scroll-x">
              <table className="table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Stock</th>
                    <th>Side</th>
                    <th className="num">Qty</th>
                    <th className="num">Price</th>
                    <th className="num hidden sm:table-cell">Value</th>
                  </tr>
                </thead>
                <tbody>
                  {trades.map((t: any, i: number) => (
                    <tr key={`${t.fillid}-${i}`}>
                      <td className="mono" style={{ color: 'var(--text-muted)' }}>
                        {t.filltime}
                      </td>
                      <td className="font-medium">{stripSeries(t.tradingsymbol)}</td>
                      <td className={sideLabel(t.transactiontype) === 'Buy' ? 'up' : 'down'}>{sideLabel(t.transactiontype)}</td>
                      <td className="num mono">{t.fillsize}</td>
                      <td className="num mono">{inr(toNum(t.fillprice))}</td>
                      <td className="num mono hidden sm:table-cell">{inr(toNum(t.fillprice) * toNum(t.fillsize))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState title="No trades executed today" />
          )}
        </Card>
      ) : (
        <Card bodyClassName="!pt-1">
          {filtered.length ? (
            <div className="scroll-x">
              <table className="table">
                <thead>
                  <tr>
                    <th>Time</th>
                    <th>Stock</th>
                    <th>Side</th>
                    <th>Type</th>
                    <th className="num">Qty</th>
                    <th className="num">Price</th>
                    <th>Status</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((o: any, i: number) => {
                    const st = orderStatus(o.status)
                    const side = sideLabel(o.transactiontype)
                    const p = toNum(o.averageprice) || toNum(o.price)
                    return (
                      <tr key={`${o.orderid}-${i}`}>
                        <td className="mono" style={{ color: 'var(--text-muted)' }}>
                          {String(o.updatetime || o.orderentrytime || '').split(' ').pop()}
                        </td>
                        <td>
                          <div className="font-medium">{stripSeries(o.tradingsymbol)}</div>
                          <div className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                            {productLabel(o.producttype)}
                          </div>
                        </td>
                        <td className={side === 'Buy' ? 'up' : 'down'}>{side}</td>
                        <td style={{ color: 'var(--text-muted)' }}>
                          {String(o.ordertype || '').replace('STOPLOSS_', 'SL ').toLowerCase().replace(/^\w/, (c) => c.toUpperCase())}
                        </td>
                        <td className="num mono">
                          {o.filledshares && o.filledshares !== '0' ? `${o.filledshares}/${o.quantity}` : o.quantity}
                        </td>
                        <td className="num mono">{p ? inr(p) : 'Market'}</td>
                        <td>
                          <Chip tone={st.tone}>{st.label}</Chip>
                          {st.label === 'Rejected' && o.text ? (
                            <div className="ty-caption mt-1 max-w-[260px] whitespace-normal" style={{ color: 'var(--text-soft)' }}>
                              {o.text}
                            </div>
                          ) : null}
                        </td>
                        <td className="num">
                          {isOpen(o) ? (
                            <div className="flex justify-end gap-1">
                              <Button size="sm" onClick={() => startEdit(o)}>
                                Modify
                              </Button>
                              <Button size="sm" variant="ghost" className="btn-danger-text" onClick={() => cancel(o)}>
                                Cancel
                              </Button>
                            </div>
                          ) : null}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState
              title={orders.length ? 'No orders match this filter' : empty.title}
              description={orders.length ? undefined : empty.description ?? 'Orders you place will appear here.'}
            />
          )}
        </Card>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Modify ${editing ? stripSeries(editing.tradingsymbol) : ''}`}
        footer={
          <>
            <Button onClick={() => setEditing(null)}>Cancel</Button>
            <Button variant="primary" disabled={qty < 1} onClick={saveEdit}>
              Save changes
            </Button>
          </>
        }
      >
        {editing ? (
          <div className="space-y-4">
            <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
              {sideLabel(editing.transactiontype)} · {productLabel(editing.producttype)} · currently {editing.quantity} @{' '}
              {toNum(editing.price) ? inr(toNum(editing.price)) : 'market'}
            </p>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Quantity">
                <input className="field mono" type="number" min={1} value={qty} onChange={(e) => setQty(Number(e.target.value))} />
              </Field>
              <Field label="Price (₹)">
                <input
                  className="field mono"
                  type="number"
                  step="0.05"
                  value={price}
                  disabled={String(editing.ordertype).includes('MARKET')}
                  onChange={(e) => setPrice(Number(e.target.value))}
                />
              </Field>
              {String(editing.ordertype).startsWith('STOPLOSS') ? (
                <Field label="Trigger (₹)">
                  <input className="field mono" type="number" step="0.05" value={trigger} onChange={(e) => setTrigger(Number(e.target.value))} />
                </Field>
              ) : null}
            </div>
            {msg ? <Notice tone="danger">{msg}</Notice> : null}
          </div>
        ) : null}
      </Modal>
    </div>
  )
}
