import clsx from 'clsx'
import { CalendarClock } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { Chip } from './ui'
import { ReasonList } from './signals'
import { inr, pct } from '@/lib/format'
import { useForecast, useForecasts, type Forecast } from '@/lib/forecast'
import { bySymbol } from '@/lib/instruments'

export function sessionLabel(d: Date) {
  return d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })
}

/** Compact "↑ 56%" style read for tables. */
export function TomorrowChip({ f, showRange }: { f: Forecast | null | undefined; showRange?: boolean }) {
  if (!f) return <span className="ty-caption" style={{ color: 'var(--text-soft)' }}>—</span>
  const h = f.horizons[0]
  const p = Math.round(f.pUp * 100)
  return (
    <span className="inline-flex flex-col items-end gap-0.5" title={`Chance of closing higher next session: ${p}%. Expected range ₹${inr(h.low)}–₹${inr(h.high)}.`}>
      <Chip tone={f.tone}>
        {f.bias === 'Bullish' ? '▲' : f.bias === 'Bearish' ? '▼' : '◆'} {p}% up
      </Chip>
      {showRange ? (
        <span className="mono text-[11px]" style={{ color: 'var(--text-soft)' }}>
          {inr(h.low, 1)}–{inr(h.high, 1)}
        </span>
      ) : null}
    </span>
  )
}

/** Horizontal band: 95% range, 68% range and the current price. */
export function RangeBand({ f, horizon = 0 }: { f: Forecast; horizon?: number }) {
  const h = f.horizons[horizon]
  const lo = h.low95
  const hi = h.high95
  const at = (v: number) => `${Math.min(100, Math.max(0, ((v - lo) / (hi - lo)) * 100))}%`
  return (
    <div>
      <div className="relative h-3 rounded-full" style={{ background: 'var(--surface-3)' }}>
        <div
          className="absolute top-0 h-3 rounded-full"
          style={{ left: at(h.low), width: `calc(${at(h.high)} - ${at(h.low)})`, background: f.tone === 'sell' ? 'color-mix(in srgb, var(--sell) 35%, transparent)' : f.tone === 'buy' ? 'color-mix(in srgb, var(--buy) 35%, transparent)' : 'color-mix(in srgb, var(--accent) 30%, transparent)' }}
        />
        <div className="absolute top-1/2 h-4 w-0.5 -translate-y-1/2" style={{ left: at(h.mid), background: 'var(--text-muted)' }} />
        <div
          className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ left: at(f.base), background: 'var(--accent)', boxShadow: '0 0 0 2px var(--surface)' }}
        />
      </div>
      <div className="mt-1.5 flex justify-between ty-caption mono" style={{ color: 'var(--text-soft)' }}>
        <span>{inr(h.low95)}</span>
        <span>
          {inr(h.low)} – {inr(h.high)}
        </span>
        <span>{inr(h.high95)}</span>
      </div>
    </div>
  )
}

export function ForecastBody({ f, compact }: { f: Forecast; compact?: boolean }) {
  const h = f.horizons[0]
  const p = Math.round(f.pUp * 100)
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <Chip tone={f.tone}>{f.bias === 'Neutral' ? 'No clear tilt' : f.bias}</Chip>
        <span className="ty-subhead">
          <b className={clsx(p > 50 ? 'up' : p < 50 ? 'down' : '')}>{p}%</b> chance of closing higher
        </span>
        <span className="ty-caption" style={{ color: 'var(--text-soft)' }}>
          · typical move ±{f.movePct.toFixed(2)}%
        </span>
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between ty-footnote">
          <span className="font-medium">Expected range, {sessionLabel(f.nextSession)}</span>
          <span className="mono" style={{ color: 'var(--text-muted)' }}>
            mid ₹{inr(h.mid)}
          </span>
        </div>
        <RangeBand f={f} />
        <p className="mt-1 ty-caption" style={{ color: 'var(--text-soft)' }}>
          Inner band holds about 2 in 3 sessions; outer band about 19 in 20.
        </p>
      </div>

      {!compact ? (
        <div className="grid grid-cols-3 gap-2">
          {f.horizons.map((x) => (
            <div key={x.key} className="rounded-xl p-3" style={{ background: 'var(--surface-2)' }}>
              <div className="stat-label">{x.label}</div>
              <div className="mono text-[15px] font-semibold">₹{inr(x.mid)}</div>
              <div className="mono text-[11px]" style={{ color: 'var(--text-soft)' }}>
                {inr(x.low, 1)}–{inr(x.high, 1)}
              </div>
              <div className={clsx('text-[12px] mt-0.5', x.pUp >= 0.5 ? 'up' : 'down')}>{Math.round(x.pUp * 100)}% up</div>
            </div>
          ))}
        </div>
      ) : null}

      {f.pivots ? (
        <div>
          <div className="mb-1.5 ty-footnote font-medium">Levels for next session (pivot points)</div>
          <div className="grid grid-cols-5 gap-1.5 text-center">
            {(
              [
                ['S2', f.pivots.s2, 'down'],
                ['S1', f.pivots.s1, 'down'],
                ['Pivot', f.pivots.p, ''],
                ['R1', f.pivots.r1, 'up'],
                ['R2', f.pivots.r2, 'up'],
              ] as const
            ).map(([k, v, tone]) => (
              <div key={k} className="rounded-lg px-1 py-2" style={{ background: 'var(--surface-2)' }}>
                <div className="stat-label">{k}</div>
                <div className={clsx('mono text-[12.5px] font-medium', tone)}>{inr(v)}</div>
              </div>
            ))}
          </div>
        </div>
      ) : null}

      {!compact ? <ReasonList reasons={f.factors} max={5} /> : null}

      <p className="ty-caption" style={{ color: 'var(--text-soft)' }}>
        {f.hitRate !== null
          ? `This model called the next-day direction right ${Math.round(f.hitRate * 100)}% of the time over the last ${f.tested} signals for this stock. `
          : ''}
        Statistical estimate, not a guarantee or advice.
      </p>
    </div>
  )
}

/** Self-loading forecast card for one symbol. */
export function ForecastPanel({ symbol, compact }: { symbol: string; compact?: boolean }) {
  const { forecast, loading } = useForecast(symbol)
  if (!forecast)
    return (
      <p className="ty-footnote" style={{ color: 'var(--text-soft)' }}>
        {loading ? 'Building the forecast…' : 'Not enough price history for a forecast.'}
      </p>
    )
  return <ForecastBody f={forecast} compact={compact} />
}

export function ForecastTitle({ text = 'Tomorrow’s outlook' }: { text?: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <CalendarClock size={16} />
      {text}
    </span>
  )
}

/** Next-session outlook tiles for a set of indices or stocks. */
export function OutlookTiles({ symbols, names }: { symbols: string[]; names?: Record<string, string> }) {
  const { forecasts, loading } = useForecasts(symbols)
  const navigate = useNavigate()
  return (
    <div className="grid gap-3 sm:grid-cols-3">
      {symbols.map((s) => {
        const f = forecasts[s]
        const h = f?.horizons[0]
        return (
          <button
            key={s}
            type="button"
            className="rounded-2xl p-4 text-left transition-colors hover:brightness-[0.98]"
            style={{ background: 'var(--surface-2)' }}
            onClick={() => navigate(`/stock/${encodeURIComponent(s)}`)}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="ty-footnote font-semibold">{names?.[s] ?? bySymbol(s)?.name ?? s}</span>
              {f ? <Chip tone={f.tone}>{f.bias === 'Neutral' ? 'Flat' : f.bias}</Chip> : null}
            </div>
            {f && h ? (
              <>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className={clsx('text-[24px] font-semibold tracking-tight', f.pUp > 0.5 ? 'up' : f.pUp < 0.5 ? 'down' : '')}>
                    {Math.round(f.pUp * 100)}%
                  </span>
                  <span className="ty-caption" style={{ color: 'var(--text-soft)' }}>
                    chance of a higher close
                  </span>
                </div>
                <div className="mt-2">
                  <RangeBand f={f} />
                </div>
                <div className="mt-1 ty-caption" style={{ color: 'var(--text-soft)' }}>
                  ±{f.movePct.toFixed(2)}% typical move{f.factors[0] ? ` · ${f.factors[0].text}` : ''}
                </div>
              </>
            ) : (
              <div className="mt-3 ty-caption" style={{ color: 'var(--text-soft)' }}>
                {loading ? 'Building forecast…' : 'Forecast unavailable'}
              </div>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function pctMove(f: Forecast) {
  return pct((f.horizons[0].mid / f.base - 1) * 100)
}
