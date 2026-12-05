import clsx from 'clsx'
import { inr, pct, signed } from '@/lib/format'
import { useLiveStore } from '@/store/liveStore'

export function IndexStrip() {
  const indices = useLiveStore((s) => s.indices)
  const lastError = useLiveStore((s) => s.lastError)

  if (!indices.length) {
    return (
      <div className="card px-3 py-2 text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
        {lastError || 'Waiting for live index quotes…'}
      </div>
    )
  }

  return (
    <div className="scroll-x -mx-0.5 px-0.5">
      <div className="flex min-w-max gap-2 pb-0.5">
        {indices.map((i) => (
          <div key={i.symbol} className="card min-w-[120px] sm:min-w-[148px] px-2.5 sm:px-3 py-2">
            <div className="text-[10px] sm:text-[11px] font-semibold" style={{ color: 'var(--text-soft)' }}>
              {i.symbol}
            </div>
            <div className="mono text-xs sm:text-sm font-semibold">{inr(i.ltp)}</div>
            <div className={clsx('mono text-[10px] sm:text-xs', i.changePct >= 0 ? 'up' : 'down')}>
              {signed(i.change)} ({pct(i.changePct)})
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
