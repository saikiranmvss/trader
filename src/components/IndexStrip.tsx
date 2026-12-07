import clsx from 'clsx'
import { inr, pct, signed } from '@/lib/format'
import { bySymbol } from '@/lib/instruments'
import { useLiveStore } from '@/store/liveStore'

export function IndexStrip() {
  const indices = useLiveStore((s) => s.indices)
  const connected = useLiveStore((s) => s.connected)

  if (!indices.length) {
    return (
      <div className="card px-5 py-4 ty-subhead" style={{ color: 'var(--text-muted)' }}>
        {connected ? 'Loading index prices…' : 'Index prices will appear here once Angel One is connected.'}
      </div>
    )
  }

  return (
    <div className="scroll-x -mx-1 px-1">
      <div className="flex min-w-max gap-3">
        {indices.map((i) => (
          <div key={i.symbol} className="ticker-card">
            <div className="ty-footnote font-medium" style={{ color: 'var(--text-muted)' }}>
              {bySymbol(i.symbol)?.name ?? i.symbol}
            </div>
            <div className="mono mt-1.5 text-[21px] font-semibold leading-tight tracking-[-0.022em]">{inr(i.ltp)}</div>
            <div className={clsx('mono mt-0.5 text-[13px]', i.changePct >= 0 ? 'up' : 'down')}>
              {signed(i.change)} ({pct(i.changePct)})
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
