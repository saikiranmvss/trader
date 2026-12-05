import { indices, sectors } from '@/data/mock'
import { inr, pct, signed } from '@/lib/format'
import clsx from 'clsx'

export function IndexStrip() {
  return (
    <div className="space-y-2">
      <div className="scroll-x">
        <div className="flex min-w-max gap-2">
          {indices.map((i) => (
            <div
              key={i.symbol}
              className="card min-w-[148px] px-3 py-2"
            >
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
      <div className="scroll-x">
        <div className="flex min-w-max gap-2">
          {sectors.map((s) => (
            <span
              key={s.name}
              className={clsx('chip', s.changePct >= 0 ? 'chip-ok' : 'chip-danger')}
            >
              {s.name} {pct(s.changePct)}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
