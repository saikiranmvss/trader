import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  type IChartApi,
  type ISeriesApi,
  type SeriesType,
  type UTCTimestamp,
} from 'lightweight-charts'
import clsx from 'clsx'
import { barSeconds, loadCandles, toChartTime, type Candle, type ChartRange } from '@/lib/candles'
import { buildForecast } from '@/lib/forecast'
import { inr, marketSession } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'
import { Segmented } from './ui'

const ranges: ChartRange[] = ['1D', '5D', '1M', '6M', '1Y', '5Y']

function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

const t = (x: number) => x as UTCTimestamp

/** Next n weekday chart-times after `from` (chart time is IST-shifted epoch seconds). */
function futureDays(from: number, n: number) {
  const out: number[] = []
  let d = Math.floor(from / 86400) * 86400
  while (out.length < n) {
    d += 86400
    const wd = new Date(d * 1000).getUTCDay()
    if (wd !== 0 && wd !== 6) out.push(d)
  }
  return out
}

export function PriceChart({ symbol, height = 360, compact }: { symbol: string; height?: number; compact?: boolean }) {
  const theme = useAppStore((s) => s.theme)
  const q = useLiveStore((s) => s.quoteMap[symbol])
  const feedLive = useLiveStore((s) => s.feed.status === 'live')
  const prevClose = q?.prevClose
  const [range, setRange] = useState<ChartRange>('1D')
  const [type, setType] = useState<'line' | 'candle'>('line')
  const [showCone, setShowCone] = useState(true)
  const [candles, setCandles] = useState<Candle[]>([])
  const [source, setSource] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [legend, setLegend] = useState<Candle | null>(null)
  const [liveBar, setLiveBar] = useState<Candle | null>(null)
  const el = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)
  const mainRef = useRef<ISeriesApi<SeriesType> | null>(null)
  const volRef = useRef<ISeriesApi<'Histogram'> | null>(null)
  const lastBar = useRef<Candle | null>(null)
  const cumVol = useRef(0)
  const daily = barSeconds(range) >= 86400

  useEffect(() => {
    let alive = true
    const load = async () => {
      setLoading(true)
      const r = await loadCandles(symbol, range)
      if (!alive) return
      setCandles(r.candles)
      setSource(r.source)
      setError(r.error)
      setLoading(false)
    }
    void load()
    // Streaming keeps the last bar current; a slow resync corrects any missed ticks.
    const id = setInterval(() => document.visibilityState === 'visible' && void load(), range === '1D' ? 300000 : 900000)
    return () => {
      alive = false
      clearInterval(id)
    }
  }, [symbol, range])

  const cone = useMemo(() => {
    if (!daily || range === '5Y' || candles.length < 60) return null
    const f = buildForecast(symbol, candles.map((c) => c.close), undefined)
    if (!f) return null
    const last = candles[candles.length - 1]
    const days = futureDays(last.time, 21)
    const drift21 = Math.log(f.horizons[2].mid / f.base)
    const mk = (z: number) => [
      { time: t(last.time), value: last.close },
      ...days.map((d, i) => {
        const k = i + 1
        return { time: t(d), value: f.base * Math.exp(drift21 * (k / 21) + z * f.sigma * Math.sqrt(k)) }
      }),
    ]
    return { mid: mk(0), hi: mk(1), lo: mk(-1), hi95: mk(1.96), lo95: mk(-1.96) }
  }, [candles, daily, range, symbol])

  useEffect(() => {
    if (!el.current || candles.length < 2) return
    const up = cssVar('--buy')
    const down = cssVar('--sell')
    const text = cssVar('--text-soft')
    const grid = cssVar('--border')
    const accent = cssVar('--accent') || '#0a84ff'
    const first = candles[0].open
    const last = candles[candles.length - 1].close
    const rising = last >= (range === '1D' && prevClose ? prevClose : first)
    const line = rising ? up : down

    const chart = createChart(el.current, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: text,
        fontFamily: 'Inter, system-ui, sans-serif',
        fontSize: 11,
      },
      grid: { vertLines: { visible: false }, horzLines: { color: grid } },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.1, bottom: compact ? 0.08 : 0.22 } },
      timeScale: {
        borderVisible: false,
        timeVisible: !daily,
        secondsVisible: false,
        fixLeftEdge: true,
        rightOffset: 2,
      },
      crosshair: {
        mode: CrosshairMode.Magnet,
        vertLine: { color: text, width: 1, style: LineStyle.Dashed, labelBackgroundColor: cssVar('--surface-3') },
        horzLine: { color: text, width: 1, style: LineStyle.Dashed, labelBackgroundColor: cssVar('--surface-3') },
      },
      handleScroll: !compact,
      handleScale: !compact,
    })
    chartRef.current = chart

    if (type === 'candle') {
      const s = chart.addSeries(CandlestickSeries, {
        upColor: up,
        downColor: down,
        borderVisible: false,
        wickUpColor: up,
        wickDownColor: down,
      })
      s.setData(candles.map((c) => ({ time: t(c.time), open: c.open, high: c.high, low: c.low, close: c.close })))
      mainRef.current = s as ISeriesApi<SeriesType>
    } else {
      const s = chart.addSeries(AreaSeries, {
        lineColor: line,
        lineWidth: 2,
        topColor: `${line}33`,
        bottomColor: `${line}00`,
        priceLineVisible: true,
        priceLineStyle: LineStyle.Dotted,
        lastPriceAnimation: 1,
        crosshairMarkerRadius: 4,
      })
      s.setData(candles.map((c) => ({ time: t(c.time), value: c.close })))
      if (range === '1D' && prevClose) {
        s.createPriceLine({
          price: prevClose,
          color: text,
          lineWidth: 1,
          lineStyle: LineStyle.Dotted,
          axisLabelVisible: false,
          title: 'Prev. close',
        })
      }
      mainRef.current = s as ISeriesApi<SeriesType>
    }

    if (!compact) {
      const v = chart.addSeries(HistogramSeries, { priceFormat: { type: 'volume' }, priceScaleId: '' })
      v.priceScale().applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } })
      v.setData(candles.map((c) => ({ time: t(c.time), value: c.volume, color: c.close >= c.open ? `${up}55` : `${down}55` })))
      volRef.current = v
    } else volRef.current = null

    if (cone && showCone && !compact) {
      const opts = { lineWidth: 1 as const, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false }
      chart.addSeries(LineSeries, { ...opts, color: `${accent}55`, lineStyle: LineStyle.Dotted }).setData(cone.hi95)
      chart.addSeries(LineSeries, { ...opts, color: `${accent}55`, lineStyle: LineStyle.Dotted }).setData(cone.lo95)
      chart.addSeries(LineSeries, { ...opts, color: accent, lineStyle: LineStyle.Dashed }).setData(cone.hi)
      chart.addSeries(LineSeries, { ...opts, color: accent, lineStyle: LineStyle.Dashed }).setData(cone.lo)
      chart.addSeries(LineSeries, { ...opts, color: accent, lineWidth: 2, lineStyle: LineStyle.Dashed, lastValueVisible: true, title: '1M est.' }).setData(cone.mid)
    }

    lastBar.current = { ...candles[candles.length - 1] }
    cumVol.current = 0
    setLiveBar(null)
    chart.timeScale().fitContent()
    const byTime = new Map(candles.map((c) => [c.time, c]))
    chart.subscribeCrosshairMove((p) => {
      const tm = p.time as number | undefined
      if (!tm) return setLegend(null)
      setLegend(byTime.get(tm) ?? (lastBar.current?.time === tm ? lastBar.current : null))
    })

    return () => {
      chart.remove()
      chartRef.current = null
      mainRef.current = null
      volRef.current = null
    }
  }, [candles, type, theme, range, compact, prevClose, daily, cone, showCone])

  // Stream every tick into the last bar (or open a new one).
  const ltp = q?.ltp
  const tradeTime = q?.tradeTime
  const dayVolume = q?.volume
  useEffect(() => {
    const series = mainRef.current
    const bar = lastBar.current
    if (!series || !bar || !ltp) return
    const now = toChartTime(tradeTime || Date.now())
    if (now < bar.time) return
    const step = barSeconds(range)
    let next: Candle
    if (now < bar.time + step) {
      next = { ...bar, high: Math.max(bar.high, ltp), low: Math.min(bar.low, ltp), close: ltp }
    } else {
      if (!marketSession().open && !daily) return
      const time = bar.time + Math.floor((now - bar.time) / step) * step
      next = { time, open: ltp, high: ltp, low: ltp, close: ltp, volume: 0 }
      cumVol.current = dayVolume ?? 0
    }
    if (dayVolume) {
      if (daily) next.volume = Math.max(next.volume, dayVolume)
      else {
        if (cumVol.current && dayVolume > cumVol.current) next.volume += dayVolume - cumVol.current
        cumVol.current = dayVolume
      }
    }
    lastBar.current = next
    if (type === 'candle') series.update({ time: t(next.time), open: next.open, high: next.high, low: next.low, close: next.close } as never)
    else series.update({ time: t(next.time), value: next.close } as never)
    volRef.current?.update({
      time: t(next.time),
      value: next.volume,
      color: `${next.close >= next.open ? cssVar('--buy') : cssVar('--sell')}55`,
    })
    setLiveBar(next)
  }, [ltp, tradeTime, dayVolume, range, type, daily])

  const shown = legend ?? liveBar ?? candles[candles.length - 1]
  const start = range === '1D' && prevClose ? prevClose : candles[0]?.open
  const streaming = feedLive && marketSession().open

  return (
    <div>
      {!compact ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <Segmented value={range} onChange={setRange} options={ranges.map((r) => ({ id: r, label: r }))} />
          <div className="flex items-center gap-2">
            {cone ? (
              <button
                type="button"
                className={clsx('chip', showCone && 'chip-accent')}
                onClick={() => setShowCone((v) => !v)}
                title="Projected 1-month price range (dashed: likely, dotted: wide)"
              >
                Forecast
              </button>
            ) : null}
            <Segmented
              value={type}
              onChange={setType}
              options={[
                { id: 'line', label: 'Line' },
                { id: 'candle', label: 'Candles' },
              ]}
            />
          </div>
        </div>
      ) : null}

      <div className="relative" style={{ height }}>
        {shown && !compact ? (
          <div className="pointer-events-none absolute left-0 top-0 z-10 flex flex-wrap items-center gap-x-3 ty-caption mono" style={{ color: 'var(--text-muted)' }}>
            {streaming && !legend ? (
              <span className="live-badge live-live !py-0.5 !text-[11px]">
                <span className="live-dot" />
                LIVE
              </span>
            ) : null}
            <span>O {inr(shown.open)}</span>
            <span>H {inr(shown.high)}</span>
            <span>L {inr(shown.low)}</span>
            <span>C {inr(shown.close)}</span>
            {start ? (
              <span className={shown.close >= start ? 'up' : 'down'}>{(((shown.close - start) / start) * 100).toFixed(2)}%</span>
            ) : null}
          </div>
        ) : null}
        {candles.length > 1 ? (
          <div ref={el} className="h-full w-full" />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-1 rounded-2xl px-6 text-center" style={{ background: 'var(--surface-2)' }}>
            <div className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
              {loading ? 'Loading chart…' : 'Chart isn’t available'}
            </div>
            {!loading && error ? (
              <div className="ty-caption max-w-md" style={{ color: 'var(--text-soft)' }}>
                {error}
              </div>
            ) : null}
          </div>
        )}
      </div>
      {!compact && source ? (
        <p className="ty-caption mt-2" style={{ color: 'var(--text-soft)' }}>
          Chart data: {source}. The latest bar updates with every live tick.
          {cone && showCone ? ' Dashed lines show the likely 1-month range; dotted lines the wide range.' : ''}
        </p>
      ) : null}
    </div>
  )
}
