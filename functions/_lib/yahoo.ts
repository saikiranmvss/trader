const HOSTS = ['https://query1.finance.yahoo.com', 'https://query2.finance.yahoo.com']
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36'

export const SYMBOL_OK = /^[A-Za-z0-9^&._=\-]{1,40}$/
export const RANGES = new Set(['1d', '5d', '1mo', '3mo', '6mo', '1y', '2y', '5y', '10y', 'ytd', 'max'])
export const INTERVALS = new Set(['1m', '2m', '5m', '15m', '30m', '60m', '90m', '1h', '1d', '5d', '1wk', '1mo'])

/** Seconds a response may be reused for, by bar size. */
export function ttlFor(interval: string) {
  if (interval === '1m' || interval === '2m') return 10
  if (interval === '5m' || interval === '15m') return 30
  if (interval.endsWith('m') || interval.endsWith('h')) return 120
  return 900
}

export async function yahooJson(path: string, ttl: number): Promise<any> {
  let last: unknown = null
  for (const host of HOSTS) {
    try {
      const res = await fetch(`${host}${path}`, {
        headers: { 'user-agent': UA, accept: 'application/json' },
        cf: { cacheTtl: ttl, cacheEverything: true },
      } as RequestInit)
      const body = await res.json().catch(() => null)
      if (res.ok && body) return body
      if (res.status === 404 && body) return body
      last = body ?? res.status
    } catch (e) {
      last = e
    }
  }
  throw new Error(typeof last === 'number' ? `Upstream ${last}` : 'Market data source unavailable')
}

export function cached(data: unknown, maxAge: number) {
  return new Response(JSON.stringify(data), {
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': `public, max-age=${maxAge}`,
      'access-control-allow-origin': '*',
    },
  })
}

const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : 0)

export function compactMeta(m: any) {
  return {
    p: num(m?.regularMarketPrice),
    pc: num(m?.previousClose) || num(m?.chartPreviousClose),
    h: num(m?.regularMarketDayHigh),
    l: num(m?.regularMarketDayLow),
    v: num(m?.regularMarketVolume),
    h52: num(m?.fiftyTwoWeekHigh),
    l52: num(m?.fiftyTwoWeekLow),
    t: num(m?.regularMarketTime),
    name: String(m?.longName || m?.shortName || ''),
  }
}
