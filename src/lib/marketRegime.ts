import type { LiveQuote } from '@/store/liveStore'
import { GLOBAL_MARKETS } from './yahoo'

export type RegimeTone = 'risk_on' | 'neutral' | 'risk_off'

export type MarketRegime = {
  tone: RegimeTone
  label: string
  score: number
  factors: { name: string; detail: string; impact: number }[]
}

function toneOf(changePct: number, bull = 0.35, bear = -0.35): number {
  if (changePct >= bull) return 1
  if (changePct <= bear) return -1
  return 0
}

/** Overall market environment before stock selection (framework §1). */
export function marketRegime(
  quoteMap: Record<string, LiveQuote>,
  risingCount = 0,
  fallingCount = 0,
): MarketRegime {
  const factors: MarketRegime['factors'] = []
  const push = (name: string, q: LiveQuote | undefined, impactScale = 1) => {
    if (!q?.ltp) return
    const impact = toneOf(q.changePct) * impactScale
    factors.push({
      name,
      detail: `${q.changePct >= 0 ? '+' : ''}${q.changePct.toFixed(2)}% · ₹${q.ltp.toFixed(2)}`,
      impact,
    })
  }

  push('Nifty 50', quoteMap.NIFTY, 1.4)
  push('Bank Nifty', quoteMap.BANKNIFTY, 1.1)
  push('Sensex', quoteMap.SENSEX, 0.8)
  push('India VIX', quoteMap['INDIA VIX'], 0)
  const vix = quoteMap['INDIA VIX']
  if (vix?.ltp) {
    // Higher VIX → risk-off. Typical calm <13, stress >18.
    const impact = vix.ltp >= 18 ? -1.2 : vix.ltp <= 13 ? 0.6 : vix.changePct > 5 ? -0.6 : 0
    factors.push({
      name: 'India VIX level',
      detail: `${vix.ltp.toFixed(2)} (${vix.changePct >= 0 ? '+' : ''}${vix.changePct.toFixed(1)}%)`,
      impact,
    })
  }

  for (const g of GLOBAL_MARKETS.filter((x) => x.group === 'US' || x.group === 'Asia' || x.group === 'Macro')) {
    const q = quoteMap[g.y]
    if (!q?.ltp) continue
    const scale = g.short === 'Brent' || g.short === 'USD/INR' ? 0.5 : 0.7
    // Crude up / USDINR up often risk-off for India.
    let impact = toneOf(q.changePct) * scale
    if (g.short === 'Brent' || g.short === 'USD/INR' || g.short === 'DXY') impact = -toneOf(q.changePct) * scale
    factors.push({
      name: g.short,
      detail: `${q.changePct >= 0 ? '+' : ''}${q.changePct.toFixed(2)}%`,
      impact,
    })
  }

  const total = risingCount + fallingCount
  if (total >= 20) {
    const breadth = (risingCount - fallingCount) / total
    factors.push({
      name: 'Market breadth',
      detail: `${risingCount} up / ${fallingCount} down`,
      impact: breadth >= 0.2 ? 1 : breadth <= -0.2 ? -1 : 0,
    })
  }

  const score = factors.reduce((s, f) => s + f.impact, 0)
  const tone: RegimeTone = score >= 1.5 ? 'risk_on' : score <= -1.5 ? 'risk_off' : 'neutral'
  const label =
    tone === 'risk_on' ? 'Supportive tape' : tone === 'risk_off' ? 'Hostile / risk-off' : 'Mixed / sideways'
  return { tone, label, score: Math.round(score * 10) / 10, factors }
}

export function regimeScore10(r: MarketRegime): number {
  if (r.tone === 'risk_on') return Math.min(10, 7 + r.score)
  if (r.tone === 'risk_off') return Math.max(0, 3 + r.score)
  return 5
}
