import { cached, compactMeta, INTERVALS, RANGES, SYMBOL_OK, ttlFor, yahooJson } from '../../_lib/yahoo'

/**
 * Snapshot quotes plus a close-price series for up to 200 symbols.
 * GET /api/market/spark?symbols=RELIANCE.NS,^NSEI&range=1d&interval=5m
 */
export const onRequestGet = async (context: { request: Request }) => {
  const url = new URL(context.request.url)
  const symbols = [
    ...new Set(
      (url.searchParams.get('symbols') || '')
        .split(',')
        .map((s) => s.trim())
        .filter((s) => SYMBOL_OK.test(s)),
    ),
  ].slice(0, 200)
  const range = RANGES.has(url.searchParams.get('range') || '') ? url.searchParams.get('range')! : '1d'
  const interval = INTERVALS.has(url.searchParams.get('interval') || '') ? url.searchParams.get('interval')! : '5m'
  if (!symbols.length) return cached({ status: false, message: 'symbols required', data: {} }, 0)

  const ttl = ttlFor(interval)
  const chunks: string[][] = []
  for (let i = 0; i < symbols.length; i += 20) chunks.push(symbols.slice(i, i + 20))

  const data: Record<string, unknown> = {}
  let failed = 0
  await Promise.all(
    chunks.map(async (chunk) => {
      try {
        const body = await yahooJson(
          `/v7/finance/spark?symbols=${chunk.map(encodeURIComponent).join(',')}&range=${range}&interval=${interval}`,
          ttl,
        )
        for (const r of body?.spark?.result ?? []) {
          const resp = r?.response?.[0]
          if (!resp?.meta) continue
          const ts: number[] = resp.timestamp ?? []
          const closes: (number | null)[] = resp.indicators?.quote?.[0]?.close ?? []
          const t: number[] = []
          const c: number[] = []
          ts.forEach((x, i) => {
            const v = closes[i]
            if (typeof v === 'number' && Number.isFinite(v)) {
              t.push(x)
              c.push(Math.round(v * 100) / 100)
            }
          })
          data[r.symbol] = { ...compactMeta(resp.meta), ts: t, c }
        }
      } catch {
        failed++
      }
    }),
  )

  return cached({ status: failed < chunks.length, data, failed }, Math.min(ttl, 60))
}
