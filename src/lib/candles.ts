import { apiCandles } from './api'
import { jwtFromSession } from './angel'
import { bySymbol } from './instruments'
import { yahooChart, yahooSpark } from './yahoo'

export type ChartRange = '1D' | '5D' | '1M' | '6M' | '1Y' | '5Y'
export type Candle = { time: number; open: number; high: number; low: number; close: number; volume: number }

const IST_MS = 5.5 * 60 * 60 * 1000
const DAY = 24 * 60 * 60 * 1000

const config: Record<
  ChartRange,
  { interval: string; lookbackDays: number; sessions?: number; yRange: string; yInterval: string; barSec: number }
> = {
  '1D': { interval: 'ONE_MINUTE', lookbackDays: 6, sessions: 1, yRange: '1d', yInterval: '1m', barSec: 60 },
  '5D': { interval: 'FIVE_MINUTE', lookbackDays: 10, sessions: 5, yRange: '5d', yInterval: '5m', barSec: 300 },
  '1M': { interval: 'THIRTY_MINUTE', lookbackDays: 31, yRange: '1mo', yInterval: '30m', barSec: 1800 },
  '6M': { interval: 'ONE_DAY', lookbackDays: 183, yRange: '6mo', yInterval: '1d', barSec: 86400 },
  '1Y': { interval: 'ONE_DAY', lookbackDays: 366, yRange: '1y', yInterval: '1d', barSec: 86400 },
  '5Y': { interval: 'ONE_DAY', lookbackDays: 1825, yRange: '5y', yInterval: '1wk', barSec: 604800 },
}

export function barSeconds(range: ChartRange) {
  return config[range].barSec
}

/** Angel expects "yyyy-MM-dd HH:mm" in IST regardless of the browser's timezone. */
function istStamp(ms: number) {
  const t = new Date(ms + IST_MS)
  const p = (x: number) => String(x).padStart(2, '0')
  return `${t.getUTCFullYear()}-${p(t.getUTCMonth() + 1)}-${p(t.getUTCDate())} ${p(t.getUTCHours())}:${p(t.getUTCMinutes())}`
}

/** Chart time: epoch seconds shifted so the axis reads in IST. */
export function toChartTime(ms: number) {
  return Math.floor((ms + IST_MS) / 1000)
}

const cache = new Map<string, { at: number; candles: Candle[]; source: string }>()

async function fromAngel(symbol: string, range: ChartRange): Promise<{ candles: Candle[]; error: string }> {
  const ins = bySymbol(symbol)
  const jwt = jwtFromSession()
  if (!ins || !jwt) return { candles: [], error: 'Angel One is not connected.' }
  const c = config[range]
  const now = Date.now()
  const res = await apiCandles(jwt, {
    exchange: ins.exchange,
    symboltoken: ins.token,
    interval: c.interval,
    fromdate: istStamp(now - c.lookbackDays * DAY),
    todate: istStamp(now),
  })
  const body = res.data as any
  if (!Array.isArray(body?.data)) {
    return {
      candles: [],
      error: body?.message ? `${body.message}${body.errorcode ? ` (${body.errorcode})` : ''}` : 'Chart data is unavailable.',
    }
  }
  const candles: Candle[] = body.data
    .map((r: any[]) => ({
      time: toChartTime(new Date(String(r[0])).getTime()),
      open: Number(r[1]),
      high: Number(r[2]),
      low: Number(r[3]),
      close: Number(r[4]),
      volume: Number(r[5]) || 0,
    }))
    .filter((x: Candle) => Number.isFinite(x.time) && x.close > 0)
    .sort((a: Candle, b: Candle) => a.time - b.time)
  return { candles, error: '' }
}

async function fromYahoo(symbol: string, range: ChartRange): Promise<{ candles: Candle[]; error: string }> {
  const c = config[range]
  const r = await yahooChart(symbol, c.yRange, c.yInterval)
  if (!r.data) return { candles: [], error: r.error }
  const d = r.data
  const daily = c.barSec >= 86400
  const candles: Candle[] = d.t.map((t, i) => {
    let time = toChartTime(t * 1000)
    if (daily) time = Math.floor(time / 86400) * 86400
    return { time, open: d.o[i], high: d.h[i], low: d.l[i], close: d.c[i], volume: d.v[i] || 0 }
  })
  const dedup = new Map<number, Candle>()
  for (const x of candles) if (x.close > 0) dedup.set(x.time, x)
  return { candles: [...dedup.values()].sort((a, b) => a.time - b.time), error: '' }
}

export async function loadCandles(
  symbol: string,
  range: ChartRange,
): Promise<{ candles: Candle[]; error: string; source: string }> {
  if (!bySymbol(symbol) && !symbol.startsWith('^') && !/[=-]/.test(symbol)) {
    return { candles: [], error: 'Unknown instrument.', source: '' }
  }
  const key = `${symbol}:${range}`
  const hit = cache.get(key)
  const ttl = range === '1D' ? 45000 : range === '5D' ? 120000 : 600000
  if (hit && Date.now() - hit.at < ttl) return { candles: hit.candles, error: '', source: hit.source }

  let source = 'Angel One'
  let r = jwtFromSession() ? await fromAngel(symbol, range) : { candles: [] as Candle[], error: '' }
  if (!r.candles.length) {
    const y = await fromYahoo(symbol, range)
    if (y.candles.length) {
      r = y
      source = 'Yahoo Finance'
    } else if (!r.error) r = y
  }

  let candles = r.candles
  const c = config[range]
  if (c.sessions) {
    const days = [...new Set(candles.map((x) => Math.floor(x.time / 86400)))]
    const keep = new Set(days.slice(-c.sessions))
    candles = candles.filter((x) => keep.has(Math.floor(x.time / 86400)))
  }
  if (candles.length) cache.set(key, { at: Date.now(), candles, source })
  return { candles, error: candles.length ? '' : r.error || 'No trades in this period.', source }
}

/** One year of daily closes per symbol, shared by every forecast on screen. */
const dailyCache = new Map<string, { at: number; closes: number[] }>()
const dailyInflight = new Map<string, Promise<void>>()
const DAILY_TTL = 30 * 60 * 1000

export function dailyClosesCached(symbol: string): number[] | undefined {
  return dailyCache.get(symbol)?.closes
}

export async function loadDailyCloses(symbols: string[]): Promise<Record<string, number[]>> {
  const now = Date.now()
  const need = symbols.filter((s) => {
    const hit = dailyCache.get(s)
    return (!hit || now - hit.at > DAILY_TTL) && !dailyInflight.has(s)
  })
  if (need.length) {
    const job = yahooSpark(need, '1y', '1d').then((snaps) => {
      for (const s of need) {
        const snap = snaps[s]
        dailyCache.set(s, { at: Date.now(), closes: snap?.c ?? [] })
      }
    })
    const done = job.finally(() => need.forEach((s) => dailyInflight.delete(s)))
    need.forEach((s) => dailyInflight.set(s, done))
  }
  await Promise.all(symbols.map((s) => dailyInflight.get(s)).filter(Boolean))
  const out: Record<string, number[]> = {}
  for (const s of symbols) out[s] = dailyCache.get(s)?.closes ?? []
  return out
}
