export type NewsBias = 'Up' | 'Down' | 'Neutral'

export type RawNews = {
  id: string
  time: string
  source: string
  /** All channels that carried this (deduped) story. */
  sources?: string[]
  headline: string
  summary: string
  link?: string
}

export type NewsItem = RawNews & {
  impact: 'Bullish' | 'Bearish' | 'Mixed' | 'Noise'
  /** Net sentiment, roughly −10 … +10. */
  score: number
  confidence: number
  category: string
  horizon: string
  entities: string[]
  sectors: string[]
  helped: string[]
  hurt: string[]
  related: { symbol: string; bias: NewsBias; direct: boolean }[]
  reasons: { text: string; weight: number }[]
  prediction: string
}
