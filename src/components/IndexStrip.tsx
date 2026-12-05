import clsx from 'clsx'
import { inr, pct, signed } from '@/lib/format'
import { useLiveStore } from '@/store/liveStore'

export function IndexStrip() {
  const indices = useLiveStore((s) => s.indices)
  const lastError = useLiveStore((s) => s.lastError)

  if (!indices.length) {
    return (
      <div className="card px-3 py-3 text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
        {lastError || 'Waiting for live index quotes…'}
      </div>
    )
  }

  return (
    <div className="scroll-x">
      <div className="flex min-w-max gap-2.5 pb-0.5">
        {indices.map((i) => (
          <div key={i.symbol} className="ticker-card">
            <div className="flex items-center justify-between gap-2">
              <div className="text-[10px] font-semibold uppercase tracking-[0.12em]" style={{ color: 'var(--text-soft)' }}>
                {i.symbol}
              </div>
              <span
                className={clsx('h-1.5 w-1.5 rounded-full', i.changePct >= 0 ? 'bg-[var(--buy)]' : 'bg-[var(--sell)]')}
              />
            </div>
            <div className="mono mt-1 text-sm font-semibold tracking-tight">{inr(i.ltp)}</div>
            <div className={clsx('mono mt-0.5 text-[11px] font-medium', i.changePct >= 0 ? 'up' : 'down')}>
              {signed(i.change)} · {pct(i.changePct)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
