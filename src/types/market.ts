export type NewsItem = {
  id: string
  time: string
  source: string
  headline: string
  summary: string
  link?: string
  impact: 'Bullish' | 'Bearish' | 'Mixed' | 'Noise'
  confidence: number
  entities: string[]
  sectors: string[]
  helped: string[]
  hurt: string[]
  related: { symbol: string; bias: 'Up' | 'Down' | 'Neutral' }[]
}
