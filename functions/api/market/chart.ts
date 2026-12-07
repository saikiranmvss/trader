import { cached, compactMeta, INTERVALS, RANGES, SYMBOL_OK, ttlFor, yahooJson } from '../../_lib/yahoo'

/**
 * OHLCV candles for one symbol.
 * GET /api/market/chart?symbol=RELIANCE.NS&range=1d&interval=1m
 */
export const onRequestGet = async (context: { request: Request }) => {
  const url = new URL(context.request.url)
  const symbol = url.searchParams.get('symbol') || ''
  const range = RANGES.has(url.searchParams.get('range') || '') ? url.searchParams.get('range')! : '1d'
  const interval = INTERVALS.has(url.searchParams.get('interval') || '') ? url.searchParams.get('interval')! : '1m'
  if (!SYMBOL_OK.test(symbol)) return cached({ status: false, message: 'Invalid symbol' }, 0)

  const ttl = ttlFor(interval)
  try {
    const body = await yahooJson(
      `/v8/finance/chart/${encodeURIComponent(symbol)}?range=${range}&interval=${interval}&includePrePost=false`,
      ttl,
    )
    const r = body?.chart?.result?.[0]
    if (!r) return cached({ status: false, message: body?.chart?.error?.description || 'No data' }, 30)
    const q = r.indicators?.quote?.[0] ?? {}
    const t: number[] = []
    const o: number[] = []
    const h: number[] = []
    const l: number[] = []
    const c: number[] = []
    const v: number[] = []
    const r2 = (x: number) => Math.round(x * 100) / 100
    ;(r.timestamp ?? []).forEach((ts: number, i: number) => {
      const close = q.close?.[i]
      if (typeof close !== 'number' || !Number.isFinite(close)) return
      t.push(ts)
      c.push(r2(close))
      o.push(r2(q.open?.[i] ?? close))
      h.push(r2(q.high?.[i] ?? close))
      l.push(r2(q.low?.[i] ?? close))
      v.push(q.volume?.[i] ?? 0)
    })
    return cached({ status: true, meta: compactMeta(r.meta), t, o, h, l, c, v }, Math.min(ttl, 60))
  } catch (e) {
    return cached({ status: false, message: e instanceof Error ? e.message : 'Unavailable' }, 0)
  }
}
