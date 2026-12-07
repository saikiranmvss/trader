import { useEffect, useMemo, useRef, useState } from 'react'
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineStyle,
  createChart,
  type IChartApi,
  type UTCTimestamp,
} from 'lightweight-charts'
import { loadCandles, toChartTime, type Candle, type ChartRange } from '@/lib/candles'
import { inr } from '@/lib/format'
import { useAppStore } from '@/store/appStore'
import { useLiveStore } from '@/store/liveStore'
import { Segmented } from './ui'

const ranges: ChartRange[] = ['1D', '5D', '1M', '6M', '1Y', '5Y']

function cssVar(name: string) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim()
}

export function PriceChart({ symbol, height = 360, compact }: { symbol: string; height?: number; compact?: boolean }) {
  const theme = useAppStore((s) => s.theme)
  const ticks = useLiveStore((s) => s.ticks[symbol])
  const prevClose = useLiveStore((s) => s.quoteMap[symbol]?.prevClose)
  const [range, setRange] = useState<ChartRange>('1D')
  const [type, setType] = useState<'line' | 'candle'>('line')
  const [candles, setCandles] = useState<Candle[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(true)
  const [legend, setLegend] = useState<Candle | null>(null)
  const el = useRef<HTMLDivElement>(null)
  const chartRef = useRef<IChartApi | null>(null)

  useEffect(() => {
    let alive = true
    const load = async () => {
      setLoading(true)
      const r = await loadCandles(symbol, range)
      if (!alive) return
      setCandles(r.candles)
      setError(r.error)
      setLoading(false)
    }
    void load()
    const id = range === '1D' ? setInterval(load, 60000) : undefined
    return () => {
      alive = false
      if (id) clearInterval(id)
    }
  }, [symbol, range])

  const fallback = useMemo<Candle[]>(() => {
    if (candles.length || range !== '1D' || !ticks?.length) return []
    return ticks.map(([ms, p]) => ({ time: toChartTime(ms), open: p, high: p, low: p, close: p, volume: 0 }))
  }, [candles.length, range, ticks])

  const data = candles.length ? candles : fallback
  const usingFallback = !candles.length && fallback.length > 1

  useEffect(() => {
    if (!el.current || data.length < 2) return
    const up = cssVar('--buy')
    const down = cssVar('--sell')
    const text = cssVar('--text-soft')
    const grid = cssVar('--border')
    const first = data[0].open
    const last = data[data.length - 1].close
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
        timeVisible: range === '1D' || range === '5D' || range === '1M',
        secondsVisible: false,
        fixLeftEdge: true,
        fixRightEdge: true,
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

    const t = (c: Candle) => c.time as UTCTimestamp
    if (type === 'candle' && !usingFallback) {
      const s = chart.addSeries(CandlestickSeries, {
        upColor: up,
        downColor: down,
        borderVisible: false,
        wickUpColor: up,
        wickDownColor: down,
      })
      s.setData(data.map((c) => ({ time: t(c), open: c.open, high: c.high, low: c.low, close: c.close })))
    } else {
      const s = chart.addSeries(AreaSeries, {
        lineColor: line,
        lineWidth: 2,
        topColor: `${line}33`,
        bottomColor: `${line}00`,
        priceLineVisible: false,
        crosshairMarkerRadius: 4,
      })
      s.setData(data.map((c) => ({ time: t(c), value: c.close })))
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
    }

    if (!compact && !usingFallback) {
      const v = chart.addSeries(HistogramSeries, { priceFormat: { type: 'volume' }, priceScaleId: '' })
      v.priceScale().applyOptions({ scaleMargins: { top: 0.84, bottom: 0 } })
      v.setData(
        data.map((c) => ({ time: t(c), value: c.volume, color: c.close >= c.open ? `${up}55` : `${down}55` })),
      )
    }

    chart.timeScale().fitContent()
    const byTime = new Map(data.map((c) => [c.time, c]))
    chart.subscribeCrosshairMove((p) => setLegend(p.time ? byTime.get(p.time as number) ?? null : null))

    return () => {
      chart.remove()
      chartRef.current = null
    }
  }, [data, type, theme, range, compact, usingFallback, prevClose])

  const shown = legend ?? data[data.length - 1]
  const start = data[0]?.open

  return (
    <div>
      {!compact ? (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <Segmented value={range} onChange={setRange} options={ranges.map((r) => ({ id: r, label: r }))} />
          <Segmented
            value={type}
            onChange={setType}
            options={[
              { id: 'line', label: 'Line' },
              { id: 'candle', label: 'Candles' },
            ]}
          />
        </div>
      ) : null}

      <div className="relative" style={{ height }}>
        {shown && !compact ? (
          <div className="pointer-events-none absolute left-0 top-0 z-10 flex flex-wrap gap-x-3 ty-caption mono" style={{ color: 'var(--text-muted)' }}>
            <span>O {inr(shown.open)}</span>
            <span>H {inr(shown.high)}</span>
            <span>L {inr(shown.low)}</span>
            <span>C {inr(shown.close)}</span>
            {start ? (
              <span className={shown.close >= start ? 'up' : 'down'}>
                {(((shown.close - start) / start) * 100).toFixed(2)}%
              </span>
            ) : null}
          </div>
        ) : null}
        {data.length > 1 ? (
          <div ref={el} className="h-full w-full" />
        ) : (
          <div
            className="flex h-full flex-col items-center justify-center gap-1 rounded-2xl px-6 text-center"
            style={{ background: 'var(--surface-2)' }}
          >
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

      {usingFallback && !compact ? (
        <p className="ty-caption mt-2" style={{ color: 'var(--text-soft)' }}>
          Showing live prices recorded since you opened TRADER. Historical data: {error || 'unavailable'}.
        </p>
      ) : null}
    </div>
  )
}
