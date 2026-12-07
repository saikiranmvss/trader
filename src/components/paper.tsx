import { useNavigate } from 'react-router-dom'
import { Button, Chip, EmptyState } from '@/components/ui'
import { inr } from '@/lib/format'
import { isPaperOrderLive, paperRoleLabel, usePaperStore, type PaperOrder } from '@/store/paperStore'

const typeLabel: Record<PaperOrder['type'], string> = {
  MARKET: 'Market',
  LIMIT: 'Limit',
  STOPLOSS_LIMIT: 'SL',
  STOPLOSS_MARKET: 'SL-M',
}

function statusChip(o: PaperOrder) {
  switch (o.status) {
    case 'COMPLETE':
      return <Chip tone="buy">Filled</Chip>
    case 'OPEN':
      return <Chip tone="accent">Open</Chip>
    case 'TRIGGER_PENDING':
      return <Chip tone="warn">Trigger pending</Chip>
    case 'CANCELLED':
      return <Chip>Cancelled</Chip>
    case 'REJECTED':
      return <Chip tone="sell">Rejected</Chip>
  }
}

export function PaperOrdersTable({
  limit,
  filter = 'all',
  showAction = true,
}: {
  limit?: number
  filter?: 'all' | 'open' | 'completed'
  showAction?: boolean
}) {
  const navigate = useNavigate()
  const { orders, cancel } = usePaperStore()
  const list = [...orders]
    .reverse()
    .filter((o) => (filter === 'open' ? isPaperOrderLive(o) : filter === 'completed' ? o.status === 'COMPLETE' : true))
    .slice(0, limit ?? 500)

  if (!list.length)
    return (
      <EmptyState
        title={orders.length ? 'No paper orders match this filter' : 'No paper orders yet'}
        description={orders.length ? undefined : 'Paper orders you place from the trade ticket appear here.'}
        action={
          orders.length || !showAction ? undefined : (
            <Button size="sm" variant="primary" onClick={() => navigate('/trade')}>
              Open trade ticket
            </Button>
          )
        }
      />
    )

  return (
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
          {list.map((o) => {
            const at = o.fillTime ?? o.time
            const shown = o.status === 'COMPLETE' ? o.fillPrice : o.type.startsWith('STOPLOSS') ? o.trigger : o.price
            return (
              <tr key={o.id}>
                <td className="mono" style={{ color: 'var(--text-muted)' }}>
                  {new Date(at).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false })}
                  <div className="ty-caption">{new Date(at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</div>
                </td>
                <td className="cursor-pointer" onClick={() => navigate(`/stock/${encodeURIComponent(o.symbol)}`)}>
                  <div className="font-medium">{o.symbol}</div>
                  <div className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                    {paperRoleLabel[o.role]}
                    {o.role === 'ENTRY' && (o.stop || o.target)
                      ? ` · SL ${o.stop ? inr(o.stop) : '—'} / TP ${o.target ? inr(o.target) : '—'}`
                      : ''}
                  </div>
                </td>
                <td className={o.side === 'BUY' ? 'up' : 'down'}>{o.side === 'BUY' ? 'Buy' : 'Sell'}</td>
                <td style={{ color: 'var(--text-muted)' }}>{typeLabel[o.type]}</td>
                <td className="num mono">{o.qty}</td>
                <td className="num mono">
                  {shown ? inr(shown) : 'Market'}
                  {o.status !== 'COMPLETE' && o.type.startsWith('STOPLOSS') ? (
                    <div className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                      trigger
                    </div>
                  ) : null}
                </td>
                <td>{statusChip(o)}</td>
                <td className="num">
                  {isPaperOrderLive(o) ? (
                    <Button size="sm" variant="ghost" className="btn-danger-text" onClick={() => cancel(o.id)}>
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
  )
}
