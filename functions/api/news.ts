import { preflight } from '../_lib/angel'

type Item = {
  id: string
  time: string
  source: string
  sources: string[]
  headline: string
  summary: string
  link: string
}

const FEEDS = [
  { source: 'Economic Times', url: 'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms' },
  { source: 'Economic Times', url: 'https://economictimes.indiatimes.com/markets/stocks/rssfeeds/2146842.cms' },
  { source: 'Economic Times', url: 'https://economictimes.indiatimes.com/markets/stocks/earnings/rssfeeds/2143429.cms' },
  { source: 'Economic Times', url: 'https://economictimes.indiatimes.com/news/economy/rssfeeds/1373380680.cms' },
  { source: 'Economic Times', url: 'https://economictimes.indiatimes.com/markets/forex/rssfeeds/1056496138.cms' },
  { source: 'Moneycontrol', url: 'https://www.moneycontrol.com/rss/latestnews.xml' },
  { source: 'Moneycontrol', url: 'https://www.moneycontrol.com/rss/marketreports.xml' },
  { source: 'Moneycontrol', url: 'https://www.moneycontrol.com/rss/buzzingstocks.xml' },
  { source: 'Moneycontrol', url: 'https://www.moneycontrol.com/rss/results.xml' },
  { source: 'Moneycontrol', url: 'https://www.moneycontrol.com/rss/business.xml' },
  { source: 'Business Line', url: 'https://www.thehindubusinessline.com/markets/feeder/default.rss' },
  { source: 'Business Line', url: 'https://www.thehindubusinessline.com/companies/feeder/default.rss' },
  { source: 'Business Line', url: 'https://www.thehindubusinessline.com/economy/feeder/default.rss' },
  { source: 'Livemint', url: 'https://www.livemint.com/rss/markets' },
  { source: 'Livemint', url: 'https://www.livemint.com/rss/companies' },
  { source: 'Livemint', url: 'https://www.livemint.com/rss/money' },
  { source: 'NDTV Profit', url: 'https://feeds.feedburner.com/ndtvprofit-latest' },
  { source: 'Financial Express', url: 'https://www.financialexpress.com/market/feed/' },
  { source: 'Financial Express', url: 'https://www.financialexpress.com/market/stock-market/feed/' },
  { source: 'Business Today', url: 'https://www.businesstoday.in/rss/markets' },
  { source: 'Business Today', url: 'https://www.businesstoday.in/rssfeeds/?category=markets' },
  { source: 'CNBC TV18', url: 'https://www.cnbctv18.com/commonfeeds/v1/cne/rss/market.xml' },
  { source: 'Zee Business', url: 'https://www.zeebiz.com/markets.xml' },
  { source: 'Investing.com', url: 'https://www.investing.com/rss/news_25.rss' },
  { source: 'Reuters Business', url: 'https://feeds.reuters.com/reuters/businessNews' },
  { source: 'BBC Business', url: 'https://feeds.bbci.co.uk/news/business/rss.xml' },
]

const ENTITIES: Record<string, string> = {
  amp: '&',
  lt: '<',
  gt: '>',
  quot: '"',
  apos: "'",
  nbsp: ' ',
  rsquo: '’',
  lsquo: '‘',
  rdquo: '”',
  ldquo: '“',
  ndash: '–',
  mdash: '—',
  hellip: '…',
  rupee: '₹',
}

function decode(s: string) {
  return s
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
}

function clean(raw: string) {
  const unwrapped = raw.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
  return decode(decode(unwrapped).replace(/<[^>]+>/g, ' '))
    .replace(/\s+/g, ' ')
    .trim()
}

function tag(chunk: string, name: string) {
  const m = chunk.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`, 'i'))
  return m ? clean(m[1]) : ''
}

/** Same story across channels → same key (strip fluff words + punctuation). */
function fingerprint(headline: string) {
  return headline
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\b(the|a|an|to|of|in|on|for|and|or|as|at|by|with|from|after|before|over|under|vs|versus)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 90)
}

function parseRss(xml: string, source: string): Item[] {
  const chunks = xml.split(/<item[\s>]/i).slice(1)
  return chunks.slice(0, 30).flatMap((chunk) => {
    let headline = tag(chunk, 'title')
    if (!headline) return []
    let src = source
    if (source === 'Google News') {
      const pub = tag(chunk, 'source')
      if (pub) {
        src = pub
        headline = headline.replace(new RegExp(`\\s+-\\s+${pub.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`), '')
      }
    }
    const summary = tag(chunk, 'description')
    let link = tag(chunk, 'link')
    if (!link) link = (chunk.match(/<link[^>]*href="([^"]+)"/i) || [])[1] || ''
    const pub = tag(chunk, 'pubDate') || tag(chunk, 'dc:date') || tag(chunk, 'updated')
    const t = new Date(pub).getTime()
    return [
      {
        id: `${src}-${headline.slice(0, 60)}`.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        time: Number.isFinite(t) ? new Date(t).toISOString() : new Date().toISOString(),
        source: src,
        sources: [src],
        headline,
        summary:
          summary && summary.toLowerCase() !== headline.toLowerCase() && !summary.startsWith(headline)
            ? summary.slice(0, 400)
            : '',
        link,
      },
    ]
  })
}

export const onRequestOptions = async () => preflight()

export const onRequestGet = async () => {
  const settled = await Promise.allSettled(
    FEEDS.map(async (f) => {
      const res = await fetch(f.url, {
        headers: {
          'user-agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36',
          accept: 'application/rss+xml, application/xml, text/xml, */*',
        },
        cf: { cacheTtl: 90, cacheEverything: true },
      } as RequestInit)
      if (!res.ok) throw new Error(`${f.source} ${res.status}`)
      return parseRss(await res.text(), f.source)
    }),
  )

  const byFp = new Map<string, Item>()
  const errors: string[] = []
  let feedHits = 0
  for (const row of settled) {
    if (row.status === 'rejected') {
      errors.push(String(row.reason))
      continue
    }
    feedHits++
    for (const it of row.value) {
      const fp = fingerprint(it.headline)
      if (!fp) continue
      const prev = byFp.get(fp)
      if (!prev) {
        byFp.set(fp, it)
        continue
      }
      // Same story on another channel: keep newest, merge source list.
      const sources = [...new Set([...(prev.sources || [prev.source]), ...(it.sources || [it.source])])]
      const newer = it.time > prev.time ? it : prev
      const older = newer === it ? prev : it
      byFp.set(fp, {
        ...newer,
        sources,
        source: sources[0],
        summary: newer.summary || older.summary,
        link: newer.link || older.link,
        id: newer.id,
      })
    }
  }

  const items = [...byFp.values()]
  const dayAgo = Date.now() - 48 * 3600 * 1000
  const fresh = items.filter((i) => new Date(i.time).getTime() > dayAgo)
  const list = (fresh.length >= 20 ? fresh : items).sort((a, b) => b.time.localeCompare(a.time)).slice(0, 200)

  return new Response(
    JSON.stringify({
      status: true,
      count: list.length,
      feedsOk: feedHits,
      feedsTried: FEEDS.length,
      errors,
      data: list,
      fetchedAt: new Date().toISOString(),
    }),
    {
      headers: {
        'content-type': 'application/json; charset=utf-8',
        'access-control-allow-origin': '*',
        'cache-control': 'public, max-age=60',
      },
    },
  )
}
