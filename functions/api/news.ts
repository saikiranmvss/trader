import { json, preflight } from '../_lib/angel'

type Item = {
  id: string
  time: string
  source: string
  headline: string
  summary: string
  link: string
  impact: 'Bullish' | 'Bearish' | 'Mixed' | 'Noise'
  confidence: number
  entities: string[]
  sectors: string[]
  helped: string[]
  hurt: string[]
  related: { symbol: string; bias: 'Up' | 'Down' | 'Neutral' }[]
}

const FEEDS = [
  { source: 'Moneycontrol', url: 'https://www.moneycontrol.com/rss/latestnews.xml' },
  { source: 'Economic Times', url: 'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms' },
  { source: 'Hindu Business', url: 'https://www.thehindubusinessline.com/markets/feeder/default.rss' },
  { source: 'BBC Business', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
  { source: 'Reuters Business', url: 'https://www.reutersagency.com/feed/?taxonomy=best-topics&post_type=best' },
]

const SYMBOL_MAP: { re: RegExp; symbol: string; sector: string }[] = [
  { re: /\breliance\b|\bril\b/i, symbol: 'RELIANCE', sector: 'Energy' },
  { re: /\bhdfc\s*bank\b/i, symbol: 'HDFCBANK', sector: 'Banking' },
  { re: /\bicici\s*bank\b/i, symbol: 'ICICIBANK', sector: 'Banking' },
  { re: /\bsbi\b|\bstate bank\b/i, symbol: 'SBIN', sector: 'Banking' },
  { re: /\btcs\b|\btata consultancy\b/i, symbol: 'TCS', sector: 'IT' },
  { re: /\binfosys\b|\binfy\b/i, symbol: 'INFY', sector: 'IT' },
  { re: /\bitc\b/i, symbol: 'ITC', sector: 'FMCG' },
  { re: /\bongc\b|\bcrude\b|\boil\b/i, symbol: 'ONGC', sector: 'Energy' },
  { re: /\brbi\b|\brepo\b|\bbank(ing)?\b/i, symbol: 'HDFCBANK', sector: 'Banking' },
  { re: /\bnifty\b|\bsensex\b/i, symbol: 'NIFTY', sector: 'Index' },
]

function strip(html: string) {
  return html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim()
}

function impactFromText(text: string): { impact: Item['impact']; confidence: number } {
  const t = text.toLowerCase()
  const bull = (t.match(/\b(surge|rally|gain|up|rise|bull|rate cut|profit|beat)\b/g) || []).length
  const bear = (t.match(/\b(fall|drop|crash|down|bear|loss|miss|war|sanction|hike)\b/g) || []).length
  if (bull > bear + 1) return { impact: 'Bullish', confidence: Math.min(90, 55 + bull * 8) }
  if (bear > bull + 1) return { impact: 'Bearish', confidence: Math.min(90, 55 + bear * 8) }
  if (bull || bear) return { impact: 'Mixed', confidence: 50 }
  return { impact: 'Noise', confidence: 35 }
}

function entitiesFrom(text: string) {
  const entities: string[] = []
  const sectors: string[] = []
  const related: Item['related'] = []
  for (const row of SYMBOL_MAP) {
    if (row.re.test(text)) {
      if (!entities.includes(row.symbol)) entities.push(row.symbol)
      if (!sectors.includes(row.sector)) sectors.push(row.sector)
      related.push({
        symbol: row.symbol,
        bias: /fall|drop|loss|war|hike/i.test(text)
          ? 'Down'
          : /surge|rally|gain|cut|profit/i.test(text)
            ? 'Up'
            : 'Neutral',
      })
    }
  }
  return { entities, sectors, related }
}

function parseRss(xml: string, source: string): Item[] {
  const chunks = xml.split(/<item[\s>]/i).slice(1)
  return chunks.slice(0, 12).map((chunk, idx) => {
    const title = strip((chunk.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1] || 'Untitled')
    const desc = strip((chunk.match(/<description[^>]*>([\s\S]*?)<\/description>/i) || [])[1] || '')
    const link = strip((chunk.match(/<link[^>]*>([\s\S]*?)<\/link>/i) || [])[1] || '')
    const pub = strip((chunk.match(/<pubDate[^>]*>([\s\S]*?)<\/pubDate>/i) || [])[1] || '')
    const text = `${title} ${desc}`
    const { impact, confidence } = impactFromText(text)
    const mapped = entitiesFrom(text)
    const helped =
      impact === 'Bullish' ? mapped.entities.slice(0, 3) : impact === 'Mixed' ? mapped.entities.slice(0, 1) : []
    const hurt = impact === 'Bearish' ? mapped.entities.slice(0, 3) : []
    let time = pub
    try {
      time = pub
        ? new Date(pub).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Kolkata' })
        : '--:--'
    } catch {
      time = '--:--'
    }
    return {
      id: `${source}-${idx}-${title.slice(0, 24)}`,
      time,
      source,
      headline: title.replace(/^<!\[CDATA\[|\]\]>$/g, ''),
      summary: desc.slice(0, 280) || title,
      link,
      impact,
      confidence,
      entities: mapped.entities,
      sectors: mapped.sectors,
      helped,
      hurt,
      related: mapped.related.slice(0, 4),
    }
  })
}

export const onRequestOptions = async () => preflight()

export const onRequestGet = async () => {
  const settled = await Promise.allSettled(
    FEEDS.map(async (f) => {
      const res = await fetch(f.url, {
        headers: { 'user-agent': 'TRADER/1.0 (+https://trader.cloudteor.com)' },
      })
      if (!res.ok) throw new Error(`${f.source} ${res.status}`)
      const xml = await res.text()
      return parseRss(xml, f.source)
    }),
  )

  const items: Item[] = []
  const errors: string[] = []
  for (const row of settled) {
    if (row.status === 'fulfilled') items.push(...row.value)
    else errors.push(String(row.reason))
  }

  items.sort((a, b) => b.confidence - a.confidence)

  return json({
    status: true,
    count: items.length,
    errors,
    data: items.slice(0, 40),
    fetchedAt: new Date().toISOString(),
  })
}
