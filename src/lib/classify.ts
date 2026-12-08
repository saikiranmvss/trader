/**
 * Rule-based market classifications from live quotes and day stats.
 * These are deterministic labels (not AI / not forecasts).
 */
import type { LiveQuote } from '@/store/liveStore'

export type ClassTone = 'buy' | 'sell' | 'warn' | 'default' | 'accent'

export type ClassTag = {
  id: string
  label: string
  tone: ClassTone
  /** Short why, for tooltips. */
  why: string
}

export type ScanId =
  | 'leaders'
  | 'laggards'
  | 'near_high'
  | 'near_low'
  | 'gap_up'
  | 'gap_down'
  | 'volume'
  | 'circuit_up'
  | 'circuit_down'
  | 'vwap_above'
  | 'vwap_below'

export const SCAN_META: Record<ScanId, { title: string; hint: string }> = {
  leaders: { title: 'Day leaders', hint: 'Biggest % gains today among names with a live price' },
  laggards: { title: 'Day laggards', hint: 'Biggest % falls today' },
  near_high: { title: 'Near 52-week high', hint: 'Within 3% of the 52-week high' },
  near_low: { title: 'Near 52-week low', hint: 'Within 3% of the 52-week low' },
  gap_up: { title: 'Gap up', hint: 'Opened at least 1% above the previous close' },
  gap_down: { title: 'Gap down', hint: 'Opened at least 1% below the previous close' },
  volume: { title: 'Heavy volume', hint: 'Turnover in the top tier of the current universe' },
  circuit_up: { title: 'Near upper circuit', hint: 'Within 2% of the upper price band' },
  circuit_down: { title: 'Near lower circuit', hint: 'Within 2% of the lower price band' },
  vwap_above: { title: 'Above VWAP', hint: 'Last price above the average traded price' },
  vwap_below: { title: 'Below VWAP', hint: 'Last price below the average traded price' },
}

export function classifyQuote(q: LiveQuote): ClassTag[] {
  if (!q?.ltp) return []
  const tags: ClassTag[] = []
  if (q.changePct >= 3) tags.push({ id: 'hot_up', label: 'Strong day', tone: 'buy', why: `Up ${q.changePct.toFixed(2)}% today` })
  else if (q.changePct <= -3) tags.push({ id: 'hot_down', label: 'Weak day', tone: 'sell', why: `Down ${Math.abs(q.changePct).toFixed(2)}% today` })

  if (q.high52 && q.ltp >= q.high52 * 0.97)
    tags.push({ id: 'near_high', label: 'Near 52W high', tone: 'accent', why: `₹${q.ltp} vs 52W high ₹${q.high52}` })
  if (q.low52 && q.ltp <= q.low52 * 1.03)
    tags.push({ id: 'near_low', label: 'Near 52W low', tone: 'warn', why: `₹${q.ltp} vs 52W low ₹${q.low52}` })

  if (q.open && q.prevClose) {
    const gap = ((q.open - q.prevClose) / q.prevClose) * 100
    if (gap >= 1) tags.push({ id: 'gap_up', label: 'Gap up', tone: 'buy', why: `Opened ${gap.toFixed(2)}% above prev. close` })
    if (gap <= -1) tags.push({ id: 'gap_down', label: 'Gap down', tone: 'sell', why: `Opened ${Math.abs(gap).toFixed(2)}% below prev. close` })
  }

  if (q.upperCircuit && q.ltp >= q.upperCircuit * 0.98)
    tags.push({ id: 'circuit_up', label: 'Near upper band', tone: 'warn', why: 'Close to the upper circuit' })
  if (q.lowerCircuit && q.ltp <= q.lowerCircuit * 1.02)
    tags.push({ id: 'circuit_down', label: 'Near lower band', tone: 'warn', why: 'Close to the lower circuit' })

  if (q.avgPrice) {
    const d = ((q.ltp - q.avgPrice) / q.avgPrice) * 100
    if (d >= 0.25) tags.push({ id: 'vwap_above', label: 'Above VWAP', tone: 'buy', why: `${d.toFixed(2)}% above avg. traded price` })
    if (d <= -0.25) tags.push({ id: 'vwap_below', label: 'Below VWAP', tone: 'sell', why: `${Math.abs(d).toFixed(2)}% below avg. traded price` })
  }

  const span = q.high - q.low
  if (span > 0) {
    const pos = (q.ltp - q.low) / span
    if (pos >= 0.9) tags.push({ id: 'day_high', label: 'At day high', tone: 'buy', why: 'Trading near the session high' })
    if (pos <= 0.1) tags.push({ id: 'day_low', label: 'At day low', tone: 'sell', why: 'Trading near the session low' })
  }
  return tags
}

export function matchesScan(q: LiveQuote, scan: ScanId, turnoverCut = 0): boolean {
  if (!q?.ltp) return false
  switch (scan) {
    case 'leaders':
      return q.changePct > 0
    case 'laggards':
      return q.changePct < 0
    case 'near_high':
      return Boolean(q.high52 && q.ltp >= q.high52 * 0.97)
    case 'near_low':
      return Boolean(q.low52 && q.ltp <= q.low52 * 1.03)
    case 'gap_up':
      return Boolean(q.open && q.prevClose && (q.open - q.prevClose) / q.prevClose >= 0.01)
    case 'gap_down':
      return Boolean(q.open && q.prevClose && (q.open - q.prevClose) / q.prevClose <= -0.01)
    case 'volume':
      return q.volume * q.ltp >= turnoverCut && q.volume > 0
    case 'circuit_up':
      return Boolean(q.upperCircuit && q.ltp >= q.upperCircuit * 0.98)
    case 'circuit_down':
      return Boolean(q.lowerCircuit && q.ltp <= q.lowerCircuit * 1.02)
    case 'vwap_above':
      return Boolean(q.avgPrice && q.ltp > q.avgPrice)
    case 'vwap_below':
      return Boolean(q.avgPrice && q.ltp < q.avgPrice)
  }
}

export function runScan(quotes: LiveQuote[], scan: ScanId, limit = 40): LiveQuote[] {
  const list = quotes.filter((q) => q.ltp > 0)
  const turnovers = list.map((q) => q.volume * q.ltp).sort((a, b) => b - a)
  const cut = scan === 'volume' && turnovers.length ? turnovers[Math.min(19, turnovers.length - 1)] : 0
  const hit = list.filter((q) => matchesScan(q, scan, cut))
  if (scan === 'leaders') return hit.sort((a, b) => b.changePct - a.changePct).slice(0, limit)
  if (scan === 'laggards') return hit.sort((a, b) => a.changePct - b.changePct).slice(0, limit)
  if (scan === 'volume') return hit.sort((a, b) => b.volume * b.ltp - a.volume * a.ltp).slice(0, limit)
  return hit.sort((a, b) => Math.abs(b.changePct) - Math.abs(a.changePct)).slice(0, limit)
}

/** Market breadth snapshot from a quote universe. */
export function breadth(quotes: LiveQuote[]) {
  const live = quotes.filter((q) => q.ltp > 0)
  const up = live.filter((q) => q.changePct > 0).length
  const down = live.filter((q) => q.changePct < 0).length
  const flat = live.length - up - down
  const avg = live.length ? live.reduce((s, q) => s + q.changePct, 0) / live.length : 0
  return { n: live.length, up, down, flat, avg, ratio: down ? up / down : up ? Infinity : 0 }
}
