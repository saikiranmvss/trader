import { Minus, TrendingDown, TrendingUp } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Button, Chip } from '@/components/ui'
import { inr } from '@/lib/format'
import { newsFor } from '@/lib/newsIntel'
import { combine, quoteSignal, tradePlan, useTechSignal, type Reason, type Signal, type TradePlan } from '@/lib/signals'
import { useLiveStore } from '@/store/liveStore'

export function SignalChip({ signal, showScore }: { signal: Signal; showScore?: boolean }) {
  return (
    <Chip tone={signal.tone}>
      {signal.label}
      {showScore ? ` · ${signal.score > 0 ? '+' : ''}${signal.score}` : ''}
    </Chip>
  )
}

export function ScoreMeter({ score }: { score: number }) {
  const pctPos = (score + 100) / 2
  return (
    <div className="relative h-2 w-full rounded-full" style={{ background: 'linear-gradient(90deg, var(--sell) 0%, var(--surface-2) 50%, var(--buy) 100%)' }}>
      <div
        className="absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rounded-full border-2"
        style={{ left: `${pctPos}%`, background: 'var(--surface)', borderColor: 'var(--text)' }}
      />
    </div>
  )
}

export function ReasonList({ reasons, max = 6 }: { reasons: Reason[]; max?: number }) {
  if (!reasons.length) return <p className="ty-footnote" style={{ color: 'var(--text-soft)' }}>No strong signals right now.</p>
  return (
    <ul className="space-y-2">
      {reasons.slice(0, max).map((r) => (
        <li key={r.text} className="flex items-start gap-2 ty-subhead">
          {r.weight > 0 ? (
            <TrendingUp size={16} className="up mt-0.5 shrink-0" />
          ) : r.weight < 0 ? (
            <TrendingDown size={16} className="down mt-0.5 shrink-0" />
          ) : (
            <Minus size={16} className="mt-0.5 shrink-0" />
          )}
          <span>{r.text}</span>
        </li>
      ))}
    </ul>
  )
}

export function PlanRows({ plan }: { plan: TradePlan }) {
  return (
    <div className="grid grid-cols-3 gap-2 rounded-xl p-3" style={{ background: 'var(--surface-2)' }}>
      <div>
        <div className="stat-label">{plan.side === 'BUY' ? 'Buy near' : 'Sell near'}</div>
        <div className="mono text-[15px] font-semibold">₹{inr(plan.entry)}</div>
      </div>
      <div>
        <div className="stat-label">Stop-loss</div>
        <div className="mono text-[15px] font-semibold down">₹{inr(plan.stop)}</div>
      </div>
      <div>
        <div className="stat-label">Target</div>
        <div className="mono text-[15px] font-semibold up">₹{inr(plan.target)}</div>
      </div>
    </div>
  )
}

/** Live signal for a symbol: quote + daily technicals + news, with a suggested plan. */
export function useSymbolSignal(symbol: string) {
  const q = useLiveStore((s) => s.quoteMap[symbol])
  const news = useLiveStore((s) => s.news)
  const nv = newsFor(symbol, news)
  const { tech, loaded } = useTechSignal(symbol, q?.ltp)
  const intraday = quoteSignal(q, nv)
  const overall = combine(intraday, tech)
  const plan = tradePlan(q, overall, tech?.atr)
  return { q, nv, tech, techLoaded: loaded, intraday, overall, plan }
}

export function SignalPanel({
  symbol,
  onApply,
  compact,
}: {
  symbol: string
  onApply?: (plan: TradePlan) => void
  compact?: boolean
}) {
  const navigate = useNavigate()
  const { q, nv, tech, overall, plan } = useSymbolSignal(symbol)

  const apply = (p: TradePlan) =>
    onApply ? onApply(p) : navigate(`/trade?symbol=${encodeURIComponent(symbol)}&side=${p.side}&sl=${p.stop}&tp=${p.target}`)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <SignalChip signal={overall} showScore />
        {tech ? (
          <span className="ty-caption" style={{ color: 'var(--text-soft)' }}>
            RSI {Number.isFinite(tech.rsi) ? tech.rsi.toFixed(0) : '—'} · 20D avg {Number.isFinite(tech.sma20) ? `₹${inr(tech.sma20)}` : '—'}
          </span>
        ) : null}
      </div>
      <ScoreMeter score={overall.score} />
      <ReasonList reasons={overall.reasons} max={compact ? 3 : 7} />
      {plan ? (
        <div className="space-y-2">
          <div className="ty-footnote font-medium">Suggested plan</div>
          <PlanRows plan={plan} />
          <p className="ty-caption" style={{ color: 'var(--text-soft)' }}>
            {plan.note}
          </p>
          <Button size="sm" variant={plan.side === 'BUY' ? 'buy' : 'sell'} onClick={() => apply(plan)}>
            {onApply ? 'Use these levels' : `Plan a ${plan.side === 'BUY' ? 'buy' : 'sell'}`}
          </Button>
        </div>
      ) : !q ? (
        <p className="ty-footnote" style={{ color: 'var(--text-soft)' }}>
          Connect Angel One to get live levels for this stock.
        </p>
      ) : null}
      {!compact && nv.latest ? (
        <p className="ty-caption" style={{ color: 'var(--text-soft)' }}>
          Latest news: “{nv.latest.headline}”
        </p>
      ) : null}
      <p className="ty-caption" style={{ color: 'var(--text-soft)' }}>
        Signals are automated and can be wrong. They are not investment advice.
      </p>
    </div>
  )
}
