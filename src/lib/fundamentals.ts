import { toYahoo } from './yahoo'

export type Fundamentals = {
  status: boolean
  symbol: string
  name?: string
  pe: number | null
  forwardPe: number | null
  pb: number | null
  peg: number | null
  evEbitda: number | null
  eps: number | null
  bookValue: number | null
  roe: number | null
  roa: number | null
  profitMargin: number | null
  operatingMargin: number | null
  revenueGrowth: number | null
  earningsGrowth: number | null
  debtToEquity: number | null
  currentRatio: number | null
  freeCashflow: number | null
  operatingCashflow: number | null
  targetMean: number | null
  recommendation: string | null
  marketCap: number | null
  dividendYield: number | null
  beta: number | null
  message?: string
}

const cache = new Map<string, { at: number; data: Fundamentals }>()

export async function loadFundamentals(symbol: string): Promise<Fundamentals> {
  const y = toYahoo(symbol)
  if (!y) return { status: false, symbol, pe: null, forwardPe: null, pb: null, peg: null, evEbitda: null, eps: null, bookValue: null, roe: null, roa: null, profitMargin: null, operatingMargin: null, revenueGrowth: null, earningsGrowth: null, debtToEquity: null, currentRatio: null, freeCashflow: null, operatingCashflow: null, targetMean: null, recommendation: null, marketCap: null, dividendYield: null, beta: null, message: 'No data source' }

  const hit = cache.get(y)
  if (hit && Date.now() - hit.at < 30 * 60 * 1000) return hit.data

  try {
    const body = await (await fetch(`/api/market/fundamentals?symbol=${encodeURIComponent(y)}`)).json()
    const data = body as Fundamentals
    if (data?.status) cache.set(y, { at: Date.now(), data })
    return data
  } catch (e) {
    return {
      status: false,
      symbol,
      pe: null,
      forwardPe: null,
      pb: null,
      peg: null,
      evEbitda: null,
      eps: null,
      bookValue: null,
      roe: null,
      roa: null,
      profitMargin: null,
      operatingMargin: null,
      revenueGrowth: null,
      earningsGrowth: null,
      debtToEquity: null,
      currentRatio: null,
      freeCashflow: null,
      operatingCashflow: null,
      targetMean: null,
      recommendation: null,
      marketCap: null,
      dividendYield: null,
      beta: null,
      message: e instanceof Error ? e.message : 'Failed',
    }
  }
}

/** 0–10 quality/value score from available Yahoo fundamentals (illustrative). */
export function fundamentalScore(f: Fundamentals | null, ltp?: number): { score: number; notes: string[] } {
  if (!f?.status) return { score: 5, notes: ['Fundamentals unavailable — treat as unknown'] }
  const notes: string[] = []
  let pts = 0
  let n = 0
  const add = (ok: boolean | null, good: string, bad: string, w = 1) => {
    if (ok === null) return
    n += w
    if (ok) {
      pts += 10 * w
      notes.push(good)
    } else {
      notes.push(bad)
    }
  }

  const roe = f.roe != null ? f.roe * (Math.abs(f.roe) <= 2 ? 100 : 1) : null
  add(roe == null ? null : roe >= 15, `ROE ~${roe?.toFixed(1)}% (≥15% preferred)`, `ROE ~${roe?.toFixed(1)}% (below 15%)`)
  const de = f.debtToEquity
  // Yahoo often reports D/E as percent-like (e.g. 80 = 0.8)
  const deNorm = de == null ? null : de > 5 ? de / 100 : de
  add(deNorm == null ? null : deNorm <= 0.5, `Debt/equity ~${deNorm?.toFixed(2)} (comfortable)`, `Debt/equity ~${deNorm?.toFixed(2)} (elevated)`)
  add(
    f.freeCashflow == null ? null : f.freeCashflow > 0,
    'Free cash flow positive',
    'Free cash flow not positive',
  )
  add(
    f.revenueGrowth == null ? null : f.revenueGrowth > 0.08,
    `Revenue growth ~${((f.revenueGrowth || 0) * 100).toFixed(0)}%`,
    `Revenue growth weak ~${((f.revenueGrowth || 0) * 100).toFixed(0)}%`,
  )
  add(f.pe == null ? null : f.pe > 0 && f.pe < 35, `Trailing P/E ~${f.pe?.toFixed(1)}`, `Trailing P/E stretched ~${f.pe?.toFixed(1)}`)
  add(f.pb == null ? null : f.pb > 0 && f.pb < 8, `P/B ~${f.pb?.toFixed(1)}`, `P/B elevated ~${f.pb?.toFixed(1)}`)
  if (f.targetMean && ltp) {
    const upside = ((f.targetMean - ltp) / ltp) * 100
    add(upside >= 15, `Street target implies ~${upside.toFixed(0)}% upside`, `Limited upside to street target (~${upside.toFixed(0)}%)`)
  }
  if (f.peg != null && f.peg > 0) add(f.peg < 1.5, `PEG ~${f.peg.toFixed(2)}`, `PEG elevated ~${f.peg.toFixed(2)}`)

  const score = n ? pts / n : 5
  return { score: Math.max(0, Math.min(10, Math.round(score * 10) / 10)), notes: notes.slice(0, 8) }
}

export function marginOfSafety(ltp: number, intrinsic: number | null) {
  if (!ltp || !intrinsic || intrinsic <= 0) return null
  return ((intrinsic - ltp) / intrinsic) * 100
}
