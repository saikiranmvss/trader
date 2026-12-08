import { Bell } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from './ui'
import { inr, timeAgo } from '@/lib/format'
import { conditionLabels, unreadAlertCount, useAlertStore } from '@/store/alertStore'

export function AlertBell() {
  const navigate = useNavigate()
  const { alerts, inboxOpen, setInboxOpen, markAllSeen, markSeen, remove } = useAlertStore()
  const unread = unreadAlertCount(alerts)
  const triggered = alerts.filter((a) => a.triggeredAt).slice(0, 12)
  const active = alerts.filter((a) => a.active && !a.triggeredAt).length
  const box = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!inboxOpen) return
    markAllSeen()
    const close = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setInboxOpen(false)
    }
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [inboxOpen, markAllSeen, setInboxOpen])

  return (
    <div ref={box} className="relative shrink-0">
      <button
        type="button"
        className="btn btn-ghost !px-2 relative"
        aria-label={unread ? `${unread} new alerts` : 'Alerts'}
        onClick={() => setInboxOpen(!inboxOpen)}
      >
        <Bell size={18} strokeWidth={1.75} />
        {unread > 0 ? (
          <span
            className="absolute right-0.5 top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-semibold text-white"
            style={{ background: 'var(--sell)' }}
          >
            {unread > 9 ? '9+' : unread}
          </span>
        ) : null}
      </button>

      {inboxOpen ? (
        <div
          className="card absolute right-0 top-full z-[70] mt-1.5 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden shadow-[var(--shadow-lg)]"
          role="dialog"
          aria-label="Alert inbox"
        >
          <div className="card-hd !py-3">
            <div>
              <h3>Alerts</h3>
              <p className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                {active} watching · {triggered.length} fired
              </p>
            </div>
            <Button size="sm" variant="ghost" onClick={() => { setInboxOpen(false); navigate('/alerts') }}>
              Manage
            </Button>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {triggered.length ? (
              triggered.map((a) => (
                <Link
                  key={a.id}
                  to={`/stock/${encodeURIComponent(a.symbol)}`}
                  className="list-row block"
                  onClick={() => {
                    markSeen(a.id)
                    setInboxOpen(false)
                  }}
                >
                  <div className="min-w-0 flex-1">
                    <div className="list-row-label font-medium">{a.symbol}</div>
                    <div className="list-row-desc">
                      {conditionLabels[a.condition]} {a.condition.startsWith('pct') ? `${a.value}%` : `₹${inr(a.value)}`}
                      {a.triggeredPrice ? ` · hit ₹${inr(a.triggeredPrice)}` : ''}
                    </div>
                    <div className="list-row-desc">{a.triggeredAt ? timeAgo(a.triggeredAt) : ''}</div>
                  </div>
                  <button
                    type="button"
                    className="btn btn-ghost !px-2 ty-caption"
                    style={{ color: 'var(--text-soft)' }}
                    onClick={(e) => {
                      e.preventDefault()
                      e.stopPropagation()
                      remove(a.id)
                    }}
                  >
                    Dismiss
                  </button>
                </Link>
              ))
            ) : (
              <div className="px-5 py-6 text-center ty-footnote" style={{ color: 'var(--text-muted)' }}>
                No alerts have fired yet. Set price levels from any stock page or Price alerts.
              </div>
            )}
          </div>
        </div>
      ) : null}
    </div>
  )
}
