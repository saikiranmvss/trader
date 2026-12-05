import clsx from 'clsx'
import { inr, pct, signed } from '@/lib/format'
import { useLiveStore } from '@/store/liveStore'

export function IndexStrip() {
  const indices = useLiveStore((s) => s.indices)
  const lastError = useLiveStore((s) => s.lastError)

  if (!indices.length) {
    return (
      <div className="card px-3 py-2 text-sm" style={{ color: 'var(--text-muted)' }}>
        {lastError || 'Waiting for live index quotes… Connect Angel One and refresh.'}
      </div>
    )
  }

  return (
    <div className="scroll-x">
      <div className="flex min-w-max gap-2">
        {indices.map((i) => (
          <div key={i.symbol} className="card min-w-[148px] px-3 py-2">
            <div className="text-[11px] font-semibold" style={{ color: 'var(--text-soft)' }}>
              {i.symbol}
            </div>
            <div className="mono text-sm font-semibold">{inr(i.ltp)}</div>
            <div className={clsx('mono text-xs', i.changePct >= 0 ? 'up' : 'down')}>
              {signed(i.change)} ({pct(i.changePct)})
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
