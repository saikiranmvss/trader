import type { LiveQuote } from '@/store/liveStore'
import type { TechView } from './signals'

export type StrategyId =
  | 'breakout'
  | 'pullback'
  | 'vwap_bounce'
  | 'orb'
  | 'mean_reversion'
  | 'news_momentum'

export type StrategyHit = {
  id: StrategyId
  name: string
  side: 'BUY' | 'SELL' | 'WAIT'
  confidence: number
  why: string
  danger?: string
}

/** Named setups from the framework §8 — rule-based, not guarantees. */
export function detectStrategies(
  q: LiveQuote | undefined,
  tech: TechView | null | undefined,
  newsBias?: 'Up' | 'Down' | 'Neutral',
): StrategyHit[] {
  if (!q?.ltp) return []
  const hits: StrategyHit[] = []
  const span = q.high - q.low
  const mid = (q.high + q.low) / 2
  const nearHigh = span > 0 && (q.ltp - q.low) / span >= 0.85
  const nearLow = span > 0 && (q.ltp - q.low) / span <= 0.15
  const volOk = !tech || tech.volRatio >= 1.2

  // Breakout: near day/52W high with volume
  if (nearHigh && q.changePct > 0.6 && (volOk || (q.high52 && q.ltp >= q.high52 * 0.99))) {
    hits.push({
      id: 'breakout',
      name: 'Breakout',
      side: 'BUY',
      confidence: Math.min(90, 55 + Math.abs(q.changePct) * 4),
      why: 'Price pressing highs with supportive day move' + (tech?.volRatio ? ` · vol ${tech.volRatio.toFixed(1)}×` : ''),
      danger: 'Do not chase a vertical extension; wait for a hold above breakout level.',
    })
  }

  // Trend pullback: uptrend tech but dipped toward VWAP/avg
  if (tech && tech.sma20 && q.ltp > tech.sma20 && tech.rsi > 45 && tech.rsi < 65 && q.avgPrice) {
    const toVwap = ((q.ltp - q.avgPrice) / q.avgPrice) * 100
    if (toVwap > -1.2 && toVwap < 0.4 && q.changePct >= -0.8) {
      hits.push({
        id: 'pullback',
        name: 'Trend pullback',
        side: 'BUY',
        confidence: 62,
        why: 'Above 20-DMA with RSI healthy; pullback near VWAP',
        danger: 'Invalid if price closes back below 20-DMA with rising volume.',
      })
    }
  }

  // VWAP bounce
  if (q.avgPrice && q.changePct > 0.3) {
    const d = ((q.ltp - q.avgPrice) / q.avgPrice) * 100
    if (d >= -0.25 && d <= 0.55 && nearLow === false) {
      hits.push({
        id: 'vwap_bounce',
        name: 'VWAP bounce',
        side: 'BUY',
        confidence: 58,
        why: 'Holding / reclaiming VWAP while day is green',
        danger: 'Fails if VWAP is lost with expanding sell volume.',
      })
    }
  }

  // Opening-range style: use day range as proxy when LTP breaks mid with momentum
  if (span > 0 && q.open) {
    const orbHigh = Math.max(q.open, mid)
    const orbLow = Math.min(q.open, mid)
    if (q.ltp > orbHigh && q.changePct > 0.4) {
      hits.push({
        id: 'orb',
        name: 'Opening-range breakout (proxy)',
        side: 'BUY',
        confidence: 56,
        why: 'Price cleared the early mid-range with a positive day',
        danger: 'True ORB uses first 15–30m high/low; confirm on your chart timeframe.',
      })
    } else if (q.ltp < orbLow && q.changePct < -0.4) {
      hits.push({
        id: 'orb',
        name: 'Opening-range breakdown (proxy)',
        side: 'SELL',
        confidence: 54,
        why: 'Price lost the early mid-range on a down day',
      })
    }
  }

  // Mean reversion: stretched RSI / near extremes in calm tape
  if (tech && Number.isFinite(tech.rsi)) {
    if (tech.rsi >= 78 && nearHigh) {
      hits.push({
        id: 'mean_reversion',
        name: 'Mean reversion (fade stretch)',
        side: 'SELL',
        confidence: 50,
        why: `RSI ${tech.rsi.toFixed(0)} near day highs — stretched`,
        danger: 'Dangerous in strong trends; prefer sideways regimes only.',
      })
    }
    if (tech.rsi <= 22 && nearLow) {
      hits.push({
        id: 'mean_reversion',
        name: 'Mean reversion (bounce stretch)',
        side: 'BUY',
        confidence: 50,
        why: `RSI ${tech.rsi.toFixed(0)} near day lows — stretched`,
        danger: 'Catching a falling knife if market/sector is risk-off.',
      })
    }
  }

  // News momentum
  if (newsBias === 'Up' && q.changePct > 0.5 && (tech?.volRatio ?? 1) >= 1.1) {
    hits.push({
      id: 'news_momentum',
      name: 'News momentum',
      side: 'BUY',
      confidence: 60,
      why: 'Positive news bias with price and volume confirmation',
      danger: 'Verify authenticity, materiality and whether already priced in.',
    })
  }
  if (newsBias === 'Down' && q.changePct < -0.5) {
    hits.push({
      id: 'news_momentum',
      name: 'News momentum (weakness)',
      side: 'SELL',
      confidence: 58,
      why: 'Negative news bias with price confirmation',
    })
  }

  return hits.sort((a, b) => b.confidence - a.confidence)
}
