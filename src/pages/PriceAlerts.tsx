import { Trash2 } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { AlertDialog, StockSearch } from '@/components/market'
import { Button, Card, Chip, EmptyState, Notice, PageHeader, Switch } from '@/components/ui'
import { inr, timeAgo } from '@/lib/format'
import { bySymbol } from '@/lib/instruments'
import { conditionLabels, useAlertStore } from '@/store/alertStore'
import { useLiveStore } from '@/store/liveStore'

export function PriceAlertsPage() {
  const { alerts, remove, toggle, clearTriggered } = useAlertStore()
  const quoteMap = useLiveStore((s) => s.quoteMap)
  const [symbol, setSymbol] = useState('')
  const [perm, setPerm] = useState(typeof Notification !== 'undefined' ? Notification.permission : 'denied')

  const active = alerts.filter((a) => !a.triggeredAt)
  const triggered = alerts.filter((a) => a.triggeredAt)

  const fmt = (c: string, v: number) => (c.startsWith('pct') ? `${v}%` : `₹${inr(v)}`)

  return (
    <div className="space-y-5">
      <PageHeader title="Price alerts" subtitle="Alerts are checked on every live tick while TRADER is open. Fired alerts also appear on the bell in the header." />

      {perm !== 'granted' && typeof Notification !== 'undefined' ? (
        <Notice
          tone="info"
          title="Turn on notifications"
          action={
            perm === 'default' ? (
              <Button size="sm" variant="primary" onClick={async () => setPerm(await Notification.requestPermission())}>
                Enable
              </Button>
            ) : null
          }
        >
          {perm === 'denied'
            ? 'Notifications are blocked in your browser settings. Alerts will still show inside TRADER.'
            : 'Allow notifications to hear about alerts even when this tab is in the background.'}
        </Notice>
      ) : null}

      <Card title="Create an alert">
        <StockSearch placeholder="Search a stock to set an alert" onSelect={(i) => setSymbol(i.symbol)} />
      </Card>

      <Card title="Active" subtitle={`${active.length} watching`} bodyClassName="!py-1">
        {active.length ? (
          active.map((a) => {
            const q = quoteMap[a.symbol]
            const distance =
              q && !a.condition.startsWith('pct') ? ((a.value - q.ltp) / q.ltp) * 100 : null
            return (
              <div key={a.id} className="list-row">
                <div className="min-w-0">
                  <Link to={`/stock/${encodeURIComponent(a.symbol)}`} className="list-row-label font-medium">
                    {a.symbol}
                  </Link>
                  <div className="list-row-desc">
                    {conditionLabels[a.condition]} {fmt(a.condition, a.value)}
                    {q ? ` · now ₹${inr(q.ltp)}` : ''}
                    {distance !== null ? ` (${distance >= 0 ? '+' : ''}${distance.toFixed(1)}% away)` : ''}
                  </div>
                  {a.note ? (
                    <div className="list-row-desc italic">{a.note}</div>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <Switch label="Alert on" checked={a.active} onChange={() => toggle(a.id)} />
                  <button type="button" className="btn btn-ghost !p-1.5" aria-label="Delete alert" onClick={() => remove(a.id)} style={{ color: 'var(--sell)' }}>
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            )
          })
        ) : (
          <EmptyState title="No active alerts" description="Search for a stock above to create your first alert." />
        )}
      </Card>

      {triggered.length ? (
        <Card
          title="Triggered"
          action={
            <Button size="sm" variant="ghost" onClick={clearTriggered}>
              Clear all
            </Button>
          }
          bodyClassName="!py-1"
        >
          {triggered.map((a) => (
            <div key={a.id} className="list-row">
              <div className="min-w-0">
                <div className="list-row-label font-medium">
                  {a.symbol} <span className="ty-footnote" style={{ color: 'var(--text-soft)' }}>{bySymbol(a.symbol)?.name}</span>
                </div>
                <div className="list-row-desc">
                  {conditionLabels[a.condition]} {fmt(a.condition, a.value)} · hit at ₹{inr(a.triggeredPrice ?? 0)} · {timeAgo(a.triggeredAt!)}
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Chip tone="warn">Triggered</Chip>
                <Button size="sm" onClick={() => toggle(a.id)}>
                  Re-arm
                </Button>
              </div>
            </div>
          ))}
        </Card>
      ) : null}

      <AlertDialog symbol={symbol} open={Boolean(symbol)} onClose={() => setSymbol('')} />
    </div>
  )
}
