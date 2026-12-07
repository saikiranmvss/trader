import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import clsx from 'clsx'
import { ConnectNotice, ErrorNotice, RefreshButton } from '@/components/PageBits'
import { Button, Card, Change, Chip, EmptyState, PageHeader, Segmented, StatCard } from '@/components/ui'
import { inr, money, orderStatus, productLabel, sideLabel, signedMoney, toNum } from '@/lib/format'
import { bySymbol } from '@/lib/instruments'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'

function stockName(tradingsymbol: unknown) {
  return String(tradingsymbol ?? '').replace(/-EQ$|-BE$/, '')
}

function Pnl({ value }: { value: number }) {
  return (
    <span className={clsx('mono', value > 0 ? 'up' : value < 0 ? 'down' : '')}>{signedMoney(value)}</span>
  )
}

function useEmptyCopy(what: string) {
  const connected = useLiveStore((s) => s.connected)
  return connected
    ? { title: `No ${what}`, description: undefined }
    : { title: `No ${what} to show`, description: 'Connect Angel One to load your portfolio.' }
}

export function PositionsPage() {
  const navigate = useNavigate()
  const positions = useLiveStore((s) => s.positions)
  const empty = useEmptyCopy('positions today')
  const pnl = (p: any) => toNum(p.pnl) || toNum(p.unrealised) || 0
  const total = positions.reduce((s: number, p: any) => s + pnl(p), 0)
  const open = positions.filter((p: any) => toNum(p.netqty) !== 0)

  return (
    <div className="space-y-5">
      <PageHeader title="Positions" subtitle="Today's intraday and carry-forward positions." actions={<RefreshButton />} />
      <ConnectNotice />
      <ErrorNotice />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Total P&L" value={signedMoney(total, 0)} tone={total > 0 ? 'up' : total < 0 ? 'down' : undefined} />
        <StatCard label="Open" value={String(open.length)} />
        <StatCard label="Closed" value={String(positions.length - open.length)} />
      </div>

      <Card title="All positions" bodyClassName="!pt-0">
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
                </tr>
              </thead>
              <tbody>
                {positions.map((p: any, i: number) => {
                  const qty = toNum(p.netqty)
                  return (
                    <tr key={`${p.tradingsymbol}-${i}`}>
                      <td>
                        <div className="font-medium">{stockName(p.tradingsymbol || p.symbolname)}</div>
                        <div className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                          {qty === 0 ? 'Closed' : qty > 0 ? 'Long' : 'Short'}
                        </div>
                      </td>
                      <td style={{ color: 'var(--text-muted)' }}>{productLabel(p.producttype)}</td>
                      <td className="num mono">{Number.isFinite(qty) ? qty : '—'}</td>
                      <td className="num mono">{inr(toNum(p.averageprice ?? p.avgnetprice))}</td>
                      <td className="num mono">{inr(toNum(p.ltp))}</td>
                      <td className="num">
                        <Pnl value={pnl(p)} />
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
    </div>
  )
}

export function HoldingsPage() {
  const holdings = useLiveStore((s) => s.holdings)
  const empty = useEmptyCopy('holdings')
  const invested = holdings.reduce((s: number, h: any) => s + toNum(h.averageprice) * toNum(h.quantity) || s, 0)
  const current = holdings.reduce((s: number, h: any) => s + toNum(h.ltp) * toNum(h.quantity) || s, 0)
  const pnl = current - invested

  return (
    <div className="space-y-5">
      <PageHeader title="Holdings" subtitle="Long-term shares in your demat account." actions={<RefreshButton />} />
      <ConnectNotice />
      <ErrorNotice />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
        <StatCard label="Invested" value={holdings.length ? money(invested, 0) : '—'} />
        <StatCard label="Current value" value={holdings.length ? money(current, 0) : '—'} />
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
                  <th className="num">Current value</th>
                  <th className="num">Returns</th>
                </tr>
              </thead>
              <tbody>
                {holdings.map((h: any, i: number) => {
                  const qty = toNum(h.quantity)
                  const avg = toNum(h.averageprice)
                  const ltp = toNum(h.ltp)
                  const ret = toNum(h.profitandloss) || (ltp - avg) * qty
                  return (
                    <tr key={`${h.tradingsymbol}-${i}`}>
                      <td className="font-medium">{stockName(h.tradingsymbol)}</td>
                      <td className="num mono">{qty}</td>
                      <td className="num mono">{inr(avg)}</td>
                      <td className="num mono">{inr(ltp)}</td>
                      <td className="num mono">{inr(ltp * qty)}</td>
                      <td className="num">
                        <Pnl value={ret} />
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

type OrderFilter = 'all' | 'open' | 'completed' | 'rejected'

export function OrdersPage() {
  const orders = useLiveStore((s) => s.orders)
  const empty = useEmptyCopy('orders today')
  const [filter, setFilter] = useState<OrderFilter>('all')

  const filtered = orders.filter((o: any) => {
    if (filter === 'all') return true
    const s = orderStatus(o.status).label.toLowerCase()
    if (filter === 'open') return s === 'open' || s === 'trigger pending'
    return s === filter
  })

  return (
    <div className="space-y-5">
      <PageHeader title="Orders" subtitle="Every order placed today through Angel One." actions={<RefreshButton />} />
      <ConnectNotice />
      <ErrorNotice />

      <div className="scroll-x">
        <Segmented
          value={filter}
          onChange={setFilter}
          options={[
            { id: 'all', label: `All (${orders.length})` },
            { id: 'open', label: 'Open' },
            { id: 'completed', label: 'Completed' },
            { id: 'rejected', label: 'Rejected' },
          ]}
        />
      </div>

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
                </tr>
              </thead>
              <tbody>
                {filtered.map((o: any, i: number) => {
                  const st = orderStatus(o.status)
                  const side = sideLabel(o.transactiontype)
                  const price = toNum(o.averageprice) || toNum(o.price)
                  return (
                    <tr key={`${o.orderid}-${i}`}>
                      <td className="mono" style={{ color: 'var(--text-muted)' }}>
                        {String(o.updatetime || o.orderentrytime || '').split(' ').pop()}
                      </td>
                      <td>
                        <div className="font-medium">{stockName(o.tradingsymbol)}</div>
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
                      <td className="num mono">{price ? inr(price) : 'Market'}</td>
                      <td>
                        <Chip tone={st.tone}>{st.label}</Chip>
                        {st.label === 'Rejected' && o.text ? (
                          <div className="ty-caption mt-1 max-w-[260px] whitespace-normal" style={{ color: 'var(--text-soft)' }}>
                            {o.text}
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
    </div>
  )
}

export function WatchlistsPage() {
  const navigate = useNavigate()
  const quotes = useLiveStore((s) => s.quotes)
  const setSelectedSymbol = useAppStore((s) => s.setSelectedSymbol)

  return (
    <div className="space-y-5">
      <PageHeader title="Watchlist" subtitle="Stocks you're tracking, updated every few seconds." actions={<RefreshButton />} />
      <ConnectNotice />

      <Card bodyClassName="!py-1">
        {quotes.length ? (
          quotes.map((q) => (
            <div key={q.symbol} className="list-row">
              <button
                type="button"
                className="min-w-0 flex-1 text-left"
                onClick={() => {
                  setSelectedSymbol(q.symbol)
                  navigate('/markets')
                }}
              >
                <div className="list-row-label font-medium">{q.symbol}</div>
                <div className="list-row-desc truncate">{bySymbol(q.symbol)?.name}</div>
              </button>
              <div className="w-28 text-right">
                <div className="mono text-[15px]">{inr(q.ltp)}</div>
                <div className="text-[13px]">
                  <Change pctValue={q.changePct} />
                </div>
              </div>
              <div className="hidden gap-2 sm:flex">
                <Button size="sm" variant="buy" onClick={() => navigate(`/trade?side=BUY&symbol=${q.symbol}`)}>
                  Buy
                </Button>
                <Button size="sm" variant="sell" onClick={() => navigate(`/trade?side=SELL&symbol=${q.symbol}`)}>
                  Sell
                </Button>
              </div>
            </div>
          ))
        ) : (
          <EmptyState title="No prices yet" description="Live prices appear once Angel One is connected." />
        )}
      </Card>
    </div>
  )
}
