import { useEffect, useState } from 'react'
import { loadCandles, type Candle } from '@/lib/candles'
import type { SymbolNewsView } from '@/lib/newsIntel'
import type { LiveQuote } from '@/store/liveStore'

export type Reason = { text: string; weight: number }
export type SignalTone = 'buy' | 'sell' | 'default'

export type Signal = {
  score: number
  label: string
  tone: SignalTone
  reasons: Reason[]
}

export type TradePlan = {
  side: 'BUY' | 'SELL'
  entry: number
  stop: number
  target: number
  rr: number
  note: string
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))
const r2 = (v: number) => Math.round(v * 20) / 20

export function labelFor(score: number): { label: string; tone: SignalTone } {
  if (score >= 45) return { label: 'Strong bullish', tone: 'buy' }
  if (score >= 15) return { label: 'Bullish', tone: 'buy' }
  if (score <= -45) return { label: 'Strong bearish', tone: 'sell' }
  if (score <= -15) return { label: 'Bearish', tone: 'sell' }
  return { label: 'Neutral', tone: 'default' }
}

function finish(reasons: Reason[]): Signal {
  const score = Math.round(clamp(reasons.reduce((s, r) => s + r.weight, 0), -100, 100))
  return { score, ...labelFor(score), reasons: reasons.filter((r) => r.weight !== 0).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)) }
}

/** Intraday read from a single live quote, optionally blended with news sentiment. */
export function quoteSignal(q: LiveQuote | undefined, news?: SymbolNewsView): Signal {
  const reasons: Reason[] = []
  if (q && q.ltp) {
    const ch = q.changePct
    if (Math.abs(ch) >= 0.3)
      reasons.push({ text: `${ch > 0 ? 'Up' : 'Down'} ${Math.abs(ch).toFixed(2)}% today`, weight: clamp(Math.round(ch * 7), -25, 25) })

    const span = q.high - q.low
    if (span > 0) {
      const pos = (q.ltp - q.low) / span
      if (pos >= 0.8) reasons.push({ text: 'Trading near the day’s high', weight: 15 })
      else if (pos <= 0.2) reasons.push({ text: 'Trading near the day’s low', weight: -15 })
    }

    if (q.avgPrice) {
      const d = ((q.ltp - q.avgPrice) / q.avgPrice) * 100
      if (Math.abs(d) >= 0.15)
        reasons.push({
          text: d > 0 ? 'Above the average traded price (VWAP), buyers in control' : 'Below the average traded price (VWAP), sellers in control',
          weight: d > 0 ? 12 : -12,
        })
    }

    if (q.high52 && q.ltp >= q.high52 * 0.97) reasons.push({ text: 'Within 3% of its 52-week high (breakout zone)', weight: 10 })
    if (q.low52 && q.ltp <= q.low52 * 1.03) reasons.push({ text: 'Within 3% of its 52-week low (weak trend)', weight: -10 })

    if (q.totBuy && q.totSell) {
      const ratio = q.totBuy / q.totSell
      if (ratio >= 1.5) reasons.push({ text: `Pending buy orders are ${ratio.toFixed(1)}× sell orders`, weight: 10 })
      else if (ratio <= 0.67) reasons.push({ text: `Pending sell orders are ${(1 / ratio).toFixed(1)}× buy orders`, weight: -10 })
    }

    if (q.upperCircuit && q.ltp >= q.upperCircuit * 0.99) reasons.push({ text: 'At the upper price band (hard to buy)', weight: 5 })
    if (q.lowerCircuit && q.ltp <= q.lowerCircuit * 1.01) reasons.push({ text: 'At the lower price band (hard to sell)', weight: -5 })
  }
  if (news && news.count && news.bias !== 'Neutral') {
    reasons.push({
      text: `${news.bias === 'Up' ? 'Positive' : 'Negative'} news flow (${news.count} ${news.count === 1 ? 'story' : 'stories'})`,
      weight: clamp(Math.round(news.score * 5), -25, 25),
    })
  }
  return finish(reasons)
}

const sma = (v: number[], n: number) => (v.length >= n ? v.slice(-n).reduce((s, x) => s + x, 0) / n : NaN)

function rsi(closes: number[], n = 14) {
  if (closes.length <= n) return NaN
  let gain = 0
  let loss = 0
  for (let i = 1; i <= n; i++) {
    const d = closes[i] - closes[i - 1]
    if (d >= 0) gain += d
    else loss -= d
  }
  gain /= n
  loss /= n
  for (let i = n + 1; i < closes.length; i++) {
    const d = closes[i] - closes[i - 1]
    gain = (gain * (n - 1) + Math.max(d, 0)) / n
    loss = (loss * (n - 1) + Math.max(-d, 0)) / n
  }
  return loss === 0 ? 100 : 100 - 100 / (1 + gain / loss)
}

function atr(c: Candle[], n = 14) {
  if (c.length <= n) return NaN
  const tr = c.slice(1).map((x, i) => Math.max(x.high - x.low, Math.abs(x.high - c[i].close), Math.abs(x.low - c[i].close)))
  return sma(tr, n)
}

function ema(values: number[], n: number) {
  if (values.length < n) return NaN
  const k = 2 / (n + 1)
  let e = sma(values.slice(0, n), n)
  for (let i = n; i < values.length; i++) e = values[i] * k + e * (1 - k)
  return e
}

function macdHist(closes: number[]) {
  if (closes.length < 35) return NaN
  const macdLine: number[] = []
  for (let i = 0; i < closes.length; i++) {
    const slice = closes.slice(0, i + 1)
    if (slice.length < 26) {
      macdLine.push(NaN)
      continue
    }
    const e12 = ema(slice, 12)
    const e26 = ema(slice, 26)
    macdLine.push(e12 - e26)
  }
  const start = macdLine.findIndex((v) => Number.isFinite(v))
  if (start < 0) return NaN
  const series = macdLine.slice(start) as number[]
  const signal = ema(series, 9)
  const last = series[series.length - 1]
  return Number.isFinite(last) && Number.isFinite(signal) ? last - signal : NaN
}

export type TechView = Signal & {
  rsi: number
  sma20: number
  sma50: number
  ema9: number
  ema20: number
  atr: number
  volRatio: number
  macdHist: number
}

/** Swing read from daily candles: trend, momentum and volume. */
export function techSignal(candles: Candle[], ltp?: number): TechView | null {
  if (candles.length < 25) return null
  const closes = candles.map((c) => c.close)
  if (ltp) closes[closes.length - 1] = ltp
  const last = closes[closes.length - 1]
  const s20 = sma(closes, 20)
  const s50 = sma(closes, 50)
  const e9 = ema(closes, 9)
  const e20 = ema(closes, 20)
  const r = rsi(closes)
  const a = atr(candles)
  const mh = macdHist(closes)
  const vols = candles.map((c) => c.volume)
  const volRatio = vols[vols.length - 1] / (sma(vols.slice(0, -1), 20) || 1)
  const reasons: Reason[] = []

  if (Number.isFinite(s20) && Number.isFinite(s50)) {
    if (last > s20 && s20 > s50) reasons.push({ text: 'Above its 20- and 50-day averages (uptrend)', weight: 22 })
    else if (last < s20 && s20 < s50) reasons.push({ text: 'Below its 20- and 50-day averages (downtrend)', weight: -22 })
    else if (last > s20) reasons.push({ text: 'Back above its 20-day average', weight: 8 })
    else reasons.push({ text: 'Slipped below its 20-day average', weight: -8 })
    const prev20 = sma(closes.slice(0, -5), 20)
    const prev50 = sma(closes.slice(0, -5), 50)
    if (prev20 <= prev50 && s20 > s50) reasons.push({ text: '20-day average just crossed above the 50-day (golden cross)', weight: 12 })
    if (prev20 >= prev50 && s20 < s50) reasons.push({ text: '20-day average just crossed below the 50-day (death cross)', weight: -12 })
  } else if (Number.isFinite(s20)) {
    reasons.push({ text: last > s20 ? 'Above its 20-day average' : 'Below its 20-day average', weight: last > s20 ? 10 : -10 })
  }

  if (Number.isFinite(e9) && Number.isFinite(e20)) {
    if (last > e9 && e9 > e20) reasons.push({ text: 'Short-term EMAs stacked bullish (9 > 20)', weight: 8 })
    else if (last < e9 && e9 < e20) reasons.push({ text: 'Short-term EMAs stacked bearish (9 < 20)', weight: -8 })
  }

  if (Number.isFinite(mh)) {
    if (mh > 0) reasons.push({ text: 'MACD histogram positive (momentum up)', weight: 8 })
    else if (mh < 0) reasons.push({ text: 'MACD histogram negative (momentum down)', weight: -8 })
  }

  if (Number.isFinite(r)) {
    if (r >= 75) reasons.push({ text: `RSI ${r.toFixed(0)}: overbought, pullback risk`, weight: -10 })
    else if (r >= 55) reasons.push({ text: `RSI ${r.toFixed(0)}: healthy momentum`, weight: 10 })
    else if (r <= 25) reasons.push({ text: `RSI ${r.toFixed(0)}: oversold, bounce possible`, weight: 8 })
    else if (r <= 45) reasons.push({ text: `RSI ${r.toFixed(0)}: weak momentum`, weight: -10 })
  }

  if (volRatio >= 1.8) {
    const up = closes[closes.length - 1] >= closes[closes.length - 2]
    reasons.push({ text: `Volume ${volRatio.toFixed(1)}× its 20-day average on an ${up ? 'up' : 'down'} day`, weight: up ? 10 : -10 })
  }

  const hi20 = Math.max(...candles.slice(-21, -1).map((c) => c.high))
  const lo20 = Math.min(...candles.slice(-21, -1).map((c) => c.low))
  if (last > hi20) reasons.push({ text: 'Broke above its 20-day high', weight: 12 })
  if (last < lo20) reasons.push({ text: 'Broke below its 20-day low', weight: -12 })

  // Rough long-term structure vs 200 DMA when enough history exists
  if (closes.length >= 200) {
    const s200 = sma(closes, 200)
    if (Number.isFinite(s200)) {
      reasons.push({
        text: last > s200 ? 'Above 200-DMA (long-term uptrend bias)' : 'Below 200-DMA (long-term downtrend bias)',
        weight: last > s200 ? 10 : -10,
      })
    }
  }

  return { ...finish(reasons), rsi: r, sma20: s20, sma50: s50, ema9: e9, ema20: e20, atr: a, volRatio, macdHist: mh }
}

export function combine(...signals: (Signal | null | undefined)[]): Signal {
  const all = signals.filter(Boolean) as Signal[]
  if (!all.length) return finish([])
  const score = Math.round(clamp(all.reduce((s, x) => s + x.score, 0) / Math.max(1, all.length * 0.75), -100, 100))
  return { score, ...labelFor(score), reasons: all.flatMap((s) => s.reasons).sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)) }
}

/** Entry/stop/target from the day range (and ATR when available) for the signal's direction. */
export function tradePlan(q: LiveQuote | undefined, sig: Signal, atrValue?: number): TradePlan | null {
  if (!q?.ltp) return null
  const side: 'BUY' | 'SELL' = sig.score >= 0 ? 'BUY' : 'SELL'
  const ltp = q.ltp
  const vol = atrValue && Number.isFinite(atrValue) ? atrValue * 0.6 : ltp * 0.012
  let stop: number
  if (side === 'BUY') {
    const dayLow = q.low && q.low < ltp ? q.low * 0.998 : ltp - vol
    stop = clamp(dayLow, ltp - vol * 2, ltp - vol * 0.5)
  } else {
    const dayHigh = q.high && q.high > ltp ? q.high * 1.002 : ltp + vol
    stop = clamp(dayHigh, ltp + vol * 0.5, ltp + vol * 2)
  }
  const risk = Math.abs(ltp - stop)
  const target = side === 'BUY' ? ltp + risk * 2 : ltp - risk * 2
  const note =
    sig.tone === 'default'
      ? 'No clear edge. Consider waiting for a move above the day’s high or below the day’s low.'
      : side === 'BUY'
        ? 'Stop sits just below the day’s low; target is twice the risk.'
        : 'Stop sits just above the day’s high; target is twice the risk.'
  return { side, entry: r2(ltp), stop: r2(stop), target: r2(target), rr: 2, note }
}

/** Loads ~6 months of daily candles and computes the technical view. */
export function useTechSignal(symbol: string, ltp?: number) {
  const [candles, setCandles] = useState<Candle[]>([])
  const [error, setError] = useState('')
  useEffect(() => {
    let alive = true
    setCandles([])
    setError('')
    loadCandles(symbol, '6M').then((r) => {
      if (!alive) return
      setCandles(r.candles)
      setError(r.error)
    })
    return () => {
      alive = false
    }
  }, [symbol])
  return { tech: techSignal(candles, ltp), error, loaded: candles.length > 0 }
}
