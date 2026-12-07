import { KEY_INDICES } from '@/store/liveStore'
import { LiveIndexCard } from './live'

export function IndexStrip() {
  return (
    <div className="scroll-x -mx-1 px-1">
      <div className="flex min-w-max gap-3">
        {KEY_INDICES.map((s) => (
          <LiveIndexCard key={s} symbol={s} />
        ))}
      </div>
    </div>
  )
}
