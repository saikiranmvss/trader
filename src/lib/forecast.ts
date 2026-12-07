import { useEffect, useMemo, useState } from 'react'
import { dailyClosesCached, loadDailyCloses } from './candles'
import { marketMood, newsFor } from './newsIntel'
import { quoteSignal, type Reason } from './signals'
import { useLiveStore, type LiveQuote } from '@/store/liveStore'

export type Horizon = {
  key: '1D' | '1W' | '1M'
  label: string
  days: number
  mid: number
  low: number
  high: number
  low95: number
  high95: number
  pUp: number
}

export type Forecast = {
  symbol: string
  base: number
  /** One-day standard deviation of returns (fraction). */
  sigma: number
  movePct: number
  score: number
  pUp: number
  bias: 'Bullish' | 'Bearish' | 'Neutral'
  tone: 'buy' | 'sell' | 'default'
  nextSession: Date
  horizons: Horizon[]
  pivots: { p: number; r1: number; r2: number; s1: number; s2: number } | null
  hitRate: number | null
  tested: number
  factors: Reason[]
}

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v))

/** Standard normal CDF (Abramowitz–Stegun). */
export function phi(x: number) {
  const t = 1 / (1 + 0.2316419 * Math.abs(x))
  const d = 0.3989423 * Math.exp((-x * x) / 2)
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))))
  return x > 0 ? 1 - p : p
}

function stdev(v: number[]) {
  if (v.length < 2) return 0
  const m = v.reduce((s, x) => s + x, 0) / v.length
  return Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1))
}

const mean = (v: number[]) => (v.length ? v.reduce((s, x) => s + x, 0) / v.length : NaN)

function rsiAt(closes: number[], end: number, n = 14) {
  const start = Math.max(1, end - n * 4)
  if (end - start < n) return NaN
  let gain = 0
  let loss = 0
  for (let i = start; i < start + n; i++) {
    const d = closes[i] - closes[i - 1]
    if (d >= 0) gain += d
    else loss -= d
  }
  gain /= n
  loss /= n
  for (let i = start + n; i <= end; i++) {
    const d = closes[i] - closes[i - 1]
    gain = (gain * (n - 1) + Math.max(d, 0)) / n
    loss = (loss * (n - 1) + Math.max(-d, 0)) / n
  }
  return loss === 0 ? 100 : 100 - 100 / (1 + gain / loss)
}

type Parts = { trend: number; mom: number; rsi: number; rev: number; rsiValue: number; sigma: number }

/** Features using only closes[0..i], so the same model can be backtested honestly. */
function partsAt(closes: number[], i: number): Parts | null {
  if (i < 50) return null
  const rets: number[] = []
  for (let k = Math.max(1, i - 59); k <= i; k++) rets.push(Math.log(closes[k] / closes[k - 1]))
  const s20 = stdev(rets.slice(-20))
  const s60 = stdev(rets)
  const sigma = Math.sqrt(0.6 * s20 * s20 + 0.4 * s60 * s60) || 0.015
  const sma20 = mean(closes.slice(i - 19, i + 1))
  const sma50 = mean(closes.slice(i - 49, i + 1))
  const trend = clamp((sma20 / sma50 - 1) / (sigma * 3), -1, 1)
  const mom = clamp((closes[i] / closes[i - 20] - 1) / (sigma * Math.sqrt(20)), -1, 1)
  const r = rsiAt(closes, i)
  const rsi = r >= 70 ? -(r - 70) / 30 : r <= 30 ? (30 - r) / 30 : 0
  const rev = clamp(-rets[rets.length - 1] / sigma / 3, -0.5, 0.5)
  return { trend, mom, rsi, rev, rsiValue: r, sigma }
}

/**
 * Next-session tilt. Backtested on Nifty 50 names (2 years, daily): short-term reversal and RSI extremes
 * were right ~52–56% of the time, while trend and momentum had no next-day edge, so they are shown as context only.
 */
const blend = (p: Parts) => clamp(0.6 * clamp(p.rev * 2, -1, 1) + 0.4 * p.rsi, -1, 1)

function backtest(closes: number[]) {
  let hit = 0
  let n = 0
  for (let i = Math.max(50, closes.length - 160); i < closes.length - 1; i++) {
    const p = partsAt(closes, i)
    if (!p) continue
    const s = blend(p)
    if (Math.abs(s) < 0.15) continue
    const up = closes[i + 1] > closes[i]
    if ((s > 0) === up) hit++
    n++
  }
  return { hitRate: n >= 20 ? hit / n : null, tested: n }
}

export function nextTradingDay(from = new Date()) {
  const ist = new Date(from.getTime() + (330 + from.getTimezoneOffset()) * 60000)
  const d = new Date(ist)
  d.setDate(d.getDate() + 1)
  while (d.getDay() === 0 || d.getDay() === 6) d.setDate(d.getDate() + 1)
  return d
}

const btCache = new Map<string, { len: number; last: number; hitRate: number | null; tested: number }>()

export type ForecastExtras = {
  /** Live signal score −100…100 from quote and news. */
  liveScore?: number
  /** Overnight cue in % (e.g. US market move) for index forecasts. */
  globalCue?: number
  vix?: number
  newsMood?: number
}

export function buildForecast(symbol: string, history: number[], q: LiveQuote | undefined, x: ForecastExtras = {}): Forecast | null {
  const closes = history.filter((c) => c > 0)
  if (closes.length < 60) return null
  const base = q?.ltp || closes[closes.length - 1]
  if (q?.ltp) closes[closes.length - 1] = q.ltp
  const p = partsAt(closes, closes.length - 1)
  if (!p) return null

  let sigma = p.sigma
  if (x.vix && /^(NIFTY|BANKNIFTY|FINNIFTY|SENSEX|MIDCPNIFTY)$/.test(symbol)) {
    sigma = 0.5 * sigma + 0.5 * (x.vix / 100 / Math.sqrt(252))
  }

  const factors: Reason[] = []
  const pct = (v: number) => Math.round(v * 100)
  if (Math.abs(p.rev) > 0.1) factors.push({ text: p.rev < 0 ? 'Sharp up day; some give-back is common next session' : 'Sharp down day; a relief bounce is common next session', weight: pct(0.6 * clamp(p.rev * 2, -1, 1)) })
  if (p.rsi) factors.push({ text: `RSI ${p.rsiValue.toFixed(0)}: ${p.rsi < 0 ? 'stretched higher, cooling likely' : 'washed out, bounce likely'}`, weight: pct(p.rsi * 0.4) })
  if (Math.abs(p.trend) > 0.15) factors.push({ text: `Context: 20-day average is ${p.trend > 0 ? 'above' : 'below'} the 50-day (${p.trend > 0 ? 'uptrend' : 'downtrend'})`, weight: 0 })
  if (Math.abs(p.mom) > 0.15) factors.push({ text: `Context: ${p.mom > 0 ? 'up' : 'down'} ${Math.abs((closes[closes.length - 1] / closes[closes.length - 21] - 1) * 100).toFixed(1)}% over the last month`, weight: 0 })

  let score = blend(p)
  if (x.liveScore) {
    const w = clamp(x.liveScore / 100, -1, 1) * 0.3
    score += w
    if (Math.abs(w) >= 0.05) factors.push({ text: `Today’s live action and news lean ${w > 0 ? 'positive' : 'negative'}`, weight: pct(w) })
  }
  if (x.globalCue) {
    const w = clamp(x.globalCue / 2, -0.35, 0.35)
    score += w
    if (Math.abs(w) >= 0.05) factors.push({ text: `US markets ${x.globalCue > 0 ? 'up' : 'down'} ${Math.abs(x.globalCue).toFixed(2)}% overnight`, weight: pct(w) })
  }
  if (x.newsMood) {
    const w = clamp(x.newsMood / 200, -0.2, 0.2)
    score += w
    if (Math.abs(w) >= 0.05) factors.push({ text: `Market news mood is ${w > 0 ? 'positive' : 'negative'}`, weight: pct(w) })
  }
  score = clamp(score, -1, 1)

  const key = symbol
  let bt = btCache.get(key)
  if (!bt || bt.len !== closes.length || Math.abs(bt.last - closes[closes.length - 2]) > 1e-9) {
    const r = backtest(closes)
    bt = { len: closes.length, last: closes[closes.length - 2], ...r }
    btCache.set(key, bt)
  }
  const calib = bt.hitRate === null ? 1 : clamp(1 + (bt.hitRate - 0.52) * 8, 0.25, 1.6)
  const mu = score * 0.2 * sigma * calib

  const mk = (k: Horizon['key'], label: string, days: number, persist: number): Horizon => {
    const d = mu * persist
    const s = sigma * Math.sqrt(days)
    return {
      key: k,
      label,
      days,
      mid: base * Math.exp(d),
      low: base * Math.exp(d - s),
      high: base * Math.exp(d + s),
      low95: base * Math.exp(d - 1.96 * s),
      high95: base * Math.exp(d + 1.96 * s),
      pUp: phi(d / s),
    }
  }
  const horizons = [mk('1D', 'Next session', 1, 1), mk('1W', '1 week', 5, 2), mk('1M', '1 month', 21, 3)]
  const pUp = horizons[0].pUp
  const bias = pUp >= 0.53 ? 'Bullish' : pUp <= 0.47 ? 'Bearish' : 'Neutral'

  let pivots: Forecast['pivots'] = null
  if (q?.high && q.low && q.ltp) {
    const pv = (q.high + q.low + q.ltp) / 3
    pivots = { p: pv, r1: 2 * pv - q.low, s1: 2 * pv - q.high, r2: pv + (q.high - q.low), s2: pv - (q.high - q.low) }
  }

  return {
    symbol,
    base,
    sigma,
    movePct: sigma * 100,
    score: Math.round(score * 100),
    pUp,
    bias,
    tone: bias === 'Bullish' ? 'buy' : bias === 'Bearish' ? 'sell' : 'default',
    nextSession: nextTradingDay(),
    horizons,
    pivots,
    hitRate: bt.hitRate,
    tested: bt.tested,
    factors: factors.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)),
  }
}

const INDEXES = new Set(['NIFTY', 'BANKNIFTY', 'FINNIFTY', 'SENSEX', 'MIDCPNIFTY'])

/** Live forecasts for many symbols; history loads once and the base price follows the stream. */
export function useForecasts(symbols: string[]) {
  const key = symbols.join(',')
  const [history, setHistory] = useState<Record<string, number[]>>(() => {
    const out: Record<string, number[]> = {}
    for (const s of symbols) {
      const c = dailyClosesCached(s)
      if (c) out[s] = c
    }
    return out
  })
  const [loading, setLoading] = useState(false)
  const quoteMap = useLiveStore((s) => s.quoteMap)
  const news = useLiveStore((s) => s.news)

  useEffect(() => {
    if (!symbols.length) return
    let alive = true
    setLoading(true)
    loadDailyCloses(key.split(',')).then((h) => {
      if (!alive) return
      setHistory(h)
      setLoading(false)
    })
    return () => {
      alive = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const mood = useMemo(() => marketMood(news).avg * 20, [news])
  const spx = quoteMap['^GSPC']?.changePct
  const vix = quoteMap['INDIA VIX']?.ltp

  const forecasts = useMemo(() => {
    const out: Record<string, Forecast | null> = {}
    for (const s of symbols) {
      const q = quoteMap[s]
      const isIndex = INDEXES.has(s)
      out[s] = buildForecast(s, history[s] ?? [], q, {
        liveScore: isIndex ? undefined : quoteSignal(q, newsFor(s, news)).score,
        globalCue: isIndex ? spx : undefined,
        vix: isIndex ? vix : undefined,
        newsMood: isIndex ? mood : undefined,
      })
    }
    return out
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, history, quoteMap, news, mood, spx, vix])

  return { forecasts, loading }
}

export function useForecast(symbol: string) {
  const { forecasts, loading } = useForecasts(symbol ? [symbol] : [])
  return { forecast: forecasts[symbol] ?? null, loading }
}
