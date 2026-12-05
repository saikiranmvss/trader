import clsx from 'clsx'
import { inr, pct, signed } from '@/lib/format'
import { useLiveStore } from '@/store/liveStore'

export function IndexStrip() {
  const indices = useLiveStore((s) => s.indices)
  const lastError = useLiveStore((s) => s.lastError)

  if (!indices.length) {
    return (
      <div className="card px-4 py-4 text-[14px]" style={{ color: 'var(--text-muted)' }}>
        {lastError || 'Waiting for live index quotes…'}
      </div>
    )
  }

  return (
    <div className="scroll-x">
      <div className="flex min-w-max gap-3">
        {indices.map((i) => (
          <div key={i.symbol} className="ticker-card">
            <div className="text-[12px] font-medium" style={{ color: 'var(--text-soft)' }}>
              {i.symbol}
            </div>
            <div className="mono mt-1 text-[19px] font-semibold tracking-tight">{inr(i.ltp)}</div>
            <div className={clsx('mono mt-1 text-[13px] font-medium', i.changePct >= 0 ? 'up' : 'down')}>
              {signed(i.change)} ({pct(i.changePct)})
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
