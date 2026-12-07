import { apiCandles } from './api'
import { jwtFromSession } from './angel'
import { bySymbol } from './instruments'

export type ChartRange = '1D' | '5D' | '1M' | '6M' | '1Y' | '5Y'
export type Candle = { time: number; open: number; high: number; low: number; close: number; volume: number }

const IST_MS = 5.5 * 60 * 60 * 1000
const DAY = 24 * 60 * 60 * 1000

const config: Record<ChartRange, { interval: string; lookbackDays: number; sessions?: number }> = {
  '1D': { interval: 'ONE_MINUTE', lookbackDays: 6, sessions: 1 },
  '5D': { interval: 'FIVE_MINUTE', lookbackDays: 10, sessions: 5 },
  '1M': { interval: 'THIRTY_MINUTE', lookbackDays: 31 },
  '6M': { interval: 'ONE_DAY', lookbackDays: 183 },
  '1Y': { interval: 'ONE_DAY', lookbackDays: 366 },
  '5Y': { interval: 'ONE_DAY', lookbackDays: 1825 },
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

const cache = new Map<string, { at: number; candles: Candle[] }>()

export async function loadCandles(symbol: string, range: ChartRange): Promise<{ candles: Candle[]; error: string }> {
  const ins = bySymbol(symbol)
  const jwt = jwtFromSession()
  if (!ins) return { candles: [], error: 'Unknown instrument.' }
  if (!jwt) return { candles: [], error: 'Connect Angel One to load charts.' }

  const key = `${symbol}:${range}`
  const hit = cache.get(key)
  const ttl = range === '1D' ? 45000 : range === '5D' ? 120000 : 600000
  if (hit && Date.now() - hit.at < ttl) return { candles: hit.candles, error: '' }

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

  let candles: Candle[] = body.data
    .map((r: any[]) => {
      const ms = new Date(String(r[0])).getTime()
      return {
        time: toChartTime(ms),
        open: Number(r[1]),
        high: Number(r[2]),
        low: Number(r[3]),
        close: Number(r[4]),
        volume: Number(r[5]) || 0,
      }
    })
    .filter((x: Candle) => Number.isFinite(x.time) && x.close > 0)
    .sort((a: Candle, b: Candle) => a.time - b.time)

  if (c.sessions) {
    const days = [...new Set(candles.map((x) => Math.floor(x.time / 86400)))]
    const keep = new Set(days.slice(-c.sessions))
    candles = candles.filter((x) => keep.has(Math.floor(x.time / 86400)))
  }

  cache.set(key, { at: Date.now(), candles })
  return { candles, error: candles.length ? '' : 'No trades in this period.' }
}
