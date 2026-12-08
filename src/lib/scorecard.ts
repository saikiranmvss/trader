import type { LiveQuote } from '@/store/liveStore'
import type { SymbolNewsView } from './newsIntel'
import type { MarketRegime } from './marketRegime'
import { regimeScore10 } from './marketRegime'
import type { TechView } from './signals'
import { fundamentalScore, type Fundamentals } from './fundamentals'
import { detectStrategies } from './strategies'

export type ScoreMode = 'intraday' | 'swing'

export type FactorScore = {
  id: string
  name: string
  weight: number
  score: number
  note: string
}

export type StockScorecard = {
  mode: ScoreMode
  total: number
  decision: 'priority' | 'watch' | 'observe' | 'reject'
  factors: FactorScore[]
  strategies: ReturnType<typeof detectStrategies>
  disclaimer: string
}

function clamp10(v: number) {
  return Math.max(0, Math.min(10, v))
}

function decision(total: number): StockScorecard['decision'] {
  if (total >= 90) return 'priority'
  if (total >= 80) return 'watch'
  if (total >= 65) return 'observe'
  return 'reject'
}

function weightedTotal(factors: FactorScore[]) {
  const w = factors.reduce((s, f) => s + f.weight, 0) || 1
  return Math.round(factors.reduce((s, f) => s + f.score * f.weight, 0) / w * 10)
}

/** Framework §11 multi-factor score — illustrative screening, not P(profit). */
export function buildScorecard(input: {
  mode: ScoreMode
  quote?: LiveQuote
  nifty?: LiveQuote
  sectorPct?: number
  tech?: TechView | null
  news?: SymbolNewsView
  regime: MarketRegime
  fundamentals?: Fundamentals | null
  rr?: number
}): StockScorecard {
  const { mode, quote: q, nifty, sectorPct, tech, news, regime, fundamentals, rr } = input
  const factors: FactorScore[] = []

  const mkt = regimeScore10(regime)
  factors.push({
    id: 'market',
    name: 'Overall market',
    weight: mode === 'intraday' ? 15 : 10,
    score: clamp10(mkt),
    note: regime.label,
  })

  let sectorScore = 5
  let sectorNote = 'Sector move unknown'
  if (typeof sectorPct === 'number') {
    sectorScore = clamp10(5 + sectorPct * 2)
    sectorNote = `Sector ~${sectorPct >= 0 ? '+' : ''}${sectorPct.toFixed(2)}%`
  }
  factors.push({
    id: 'sector',
    name: 'Sector strength',
    weight: mode === 'intraday' ? 10 : 10,
    score: sectorScore,
    note: sectorNote,
  })

  let priceScore = 5
  let priceNote = 'No price'
  if (q?.ltp) {
    let s = 5 + Math.max(-3, Math.min(3, q.changePct))
    if (tech) {
      if (tech.sma20 && q.ltp > tech.sma20) s += 1
      if (tech.sma50 && q.ltp > tech.sma50) s += 1
      if (tech.rsi >= 45 && tech.rsi <= 70) s += 0.8
      if (tech.rsi > 78) s -= 1.5
    }
    priceScore = clamp10(s)
    priceNote = `Day ${q.changePct >= 0 ? '+' : ''}${q.changePct.toFixed(2)}%` + (tech?.rsi ? ` · RSI ${tech.rsi.toFixed(0)}` : '')
  }
  factors.push({
    id: 'price',
    name: 'Price action & trend',
    weight: mode === 'intraday' ? 20 : 12,
    score: priceScore,
    note: priceNote,
  })

  let volScore = 5
  let volNote = 'Volume unknown'
  if (tech?.volRatio) {
    volScore = clamp10(4 + Math.min(4, tech.volRatio))
    volNote = `${tech.volRatio.toFixed(1)}× 20-day volume`
  } else if (q?.totBuy && q?.totSell) {
    const ratio = q.totBuy / q.totSell
    volScore = clamp10(5 + (ratio - 1) * 2)
    volNote = `Buy/sell pending ${ratio.toFixed(2)}×`
  }
  factors.push({
    id: 'volume',
    name: 'Volume & order flow',
    weight: mode === 'intraday' ? 20 : 8,
    score: volScore,
    note: volNote,
  })

  let newsScore = 5
  let newsNote = 'No recent news bias'
  if (news && news.count) {
    newsScore = clamp10(5 + news.score * 0.8)
    newsNote = `${news.bias} · ${news.count} stories · conf ${Math.round(news.confidence * 100)}%`
  }
  factors.push({
    id: 'news',
    name: 'News & catalysts',
    weight: mode === 'intraday' ? 10 : 8,
    score: newsScore,
    note: newsNote,
  })

  let rsScore = 5
  let rsNote = 'Relative strength N/A'
  if (q?.ltp && nifty?.ltp) {
    const rs = q.changePct - nifty.changePct
    rsScore = clamp10(5 + rs * 1.5)
    rsNote = `vs Nifty ${rs >= 0 ? '+' : ''}${rs.toFixed(2)} pts`
  }
  factors.push({
    id: 'rs',
    name: 'Relative strength',
    weight: mode === 'intraday' ? 10 : 10,
    score: rsScore,
    note: rsNote,
  })

  let rrScore = 5
  let rrNote = 'Set entry / stop / target'
  if (rr && rr > 0) {
    rrScore = clamp10(rr >= 2 ? 9 : rr >= 1.5 ? 7 : rr >= 1 ? 5 : 3)
    rrNote = `R:R ${rr.toFixed(2)}`
  }
  factors.push({
    id: 'rr',
    name: 'Risk-to-reward',
    weight: mode === 'intraday' ? 10 : 10,
    score: rrScore,
    note: rrNote,
  })

  let liqScore = 5
  let liqNote = 'Check liquidity on Trade ticket'
  if (q?.volume) {
    liqScore = q.volume > 500_000 ? 9 : q.volume > 100_000 ? 7 : q.volume > 20_000 ? 5 : 3
    liqNote = `Day volume ${q.volume.toLocaleString('en-IN')}`
  }
  factors.push({
    id: 'liquidity',
    name: 'Liquidity & execution',
    weight: 5,
    score: liqScore,
    note: liqNote,
  })

  if (mode === 'swing') {
    const fund = fundamentalScore(fundamentals || null, q?.ltp)
    factors.push({
      id: 'quality',
      name: 'Business quality (fundamentals)',
      weight: 18,
      score: clamp10(fund.score),
      note: fund.notes[0] || 'See fundamentals panel',
    })
    let valScore = 5
    let valNote = 'Valuation sparse'
    if (fundamentals?.status) {
      const pe = fundamentals.pe
      const peg = fundamentals.peg
      valScore = clamp10(
        5 +
          (pe != null && pe > 0 && pe < 25 ? 2 : pe != null && pe > 40 ? -2 : 0) +
          (peg != null && peg > 0 && peg < 1.2 ? 2 : peg != null && peg > 2 ? -1.5 : 0) +
          (fundamentals.targetMean && q?.ltp && fundamentals.targetMean > q.ltp * 1.15 ? 1.5 : 0),
      )
      valNote = [pe != null ? `P/E ${pe.toFixed(1)}` : null, peg != null ? `PEG ${peg.toFixed(2)}` : null]
        .filter(Boolean)
        .join(' · ') || valNote
    }
    factors.push({
      id: 'valuation',
      name: 'Valuation',
      weight: 14,
      score: valScore,
      note: valNote,
    })
  }

  const total = weightedTotal(factors)
  const strategies = detectStrategies(q, tech, news?.bias)

  return {
    mode,
    total,
    decision: decision(total),
    factors,
    strategies,
    disclaimer:
      'Screening score only — not a probability of profit. Backtest and paper-trade before risking capital. Capital protection first.',
  }
}

export const decisionLabel: Record<StockScorecard['decision'], string> = {
  priority: 'Priority candidate — verify checklist',
  watch: 'Strong watchlist candidate',
  observe: 'Observe only',
  reject: 'Reject / no trade',
}
