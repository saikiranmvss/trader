import { allInstruments, bySymbol, type Instrument } from '@/lib/instruments'
import type { NewsBias, NewsItem, RawNews } from '@/types/market'

/** Weighted cues. Patterns are matched on lower-cased text with word boundaries. */
const CUES: { re: RegExp; w: number; text: string }[] = [
  // Strong positive
  { re: /\b(record|all[- ]time) high/, w: 3, text: 'Record high' },
  { re: /\bbeats? (street |analyst )?(estimates|expectations|forecasts)/, w: 3, text: 'Beat estimates' },
  { re: /\b(net )?profit (jumps|soars|surges|rises|climbs|doubles|up)\b/, w: 3, text: 'Profit growth' },
  { re: /\b(revenue|sales|income) (jumps|soars|surges|rises|grows|up)\b/, w: 2, text: 'Revenue growth' },
  { re: /\b(bags?|wins?|secures?|bagged|won|secured|receives?) (an? )?(\w+ )?(order|contract|deal|project)s?\b/, w: 3, text: 'New order or contract' },
  { re: /\bupgrade[sd]?\b|\braises? target\b|\btarget (price )?(raised|hiked)\b/, w: 2, text: 'Analyst upgrade' },
  { re: /\b(buy|outperform|overweight) (rating|call)\b|\brates? (it )?buy\b/, w: 2, text: 'Buy rating' },
  { re: /\b(usfda|fda|dcgi) (nod|approval|approves)\b|\bgets? (regulatory )?approval\b/, w: 2, text: 'Regulatory approval' },
  { re: /\bbuy ?back\b/, w: 2, text: 'Share buyback' },
  { re: /\bbonus (issue|shares)\b|\bstock split\b/, w: 1, text: 'Bonus or split' },
  { re: /\b(special |interim |final )?dividend\b/, w: 1, text: 'Dividend' },
  { re: /\brate cut\b|\bcuts? (repo|interest) rates?\b/, w: 2, text: 'Rate cut' },
  { re: /\b(fii|fpi|foreign) (buying|inflows?|investors? buy)\b|\binflows?\b/, w: 1, text: 'Fund inflows' },
  { re: /\b(surg(e|es|ed|ing)|soar(s|ed|ing)?|skyrocket\w*|zoom(s|ed)?)\b/, w: 2, text: 'Sharp rise' },
  { re: /\b(rall(y|ies|ied)|jump(s|ed)?|spurt(s|ed)?|climb(s|ed)?|rebound(s|ed)?)\b/, w: 2, text: 'Rally' },
  { re: /\b(gain(s|ed)?|rise[sn]?|rising|rose|advance[sd]?|higher|up \d)/, w: 1, text: 'Gains' },
  { re: /\b(strong|robust|healthy|upbeat|bullish|stellar|solid) (demand|growth|results|numbers|quarter|outlook|show)/, w: 2, text: 'Strong results or outlook' },
  { re: /\bmargin(s)? (expand|expansion|improve)/, w: 2, text: 'Margin expansion' },
  { re: /\b(acquires?|acquisition|stake (buy|hike)|ups stake|raises stake)\b/, w: 1, text: 'Acquisition or stake buy' },
  { re: /\b(expansion|capacity addition|new plant|capex)\b/, w: 1, text: 'Expansion' },
  { re: /\b(green|positive) (opening|start|territory)\b/, w: 1, text: 'Positive start' },
  { re: /\b(ipo|listing) (gains?|pops?|premium)\b/, w: 2, text: 'Strong listing' },
  { re: /\b52[- ]week high\b|\bfresh high\b|\blifetime high\b/, w: 2, text: 'New 52-week high' },
  { re: /\b(stocks?|shares?) to buy\b|\btop picks?\b|\bbuy call\b|\b(tech|technical) picks?\b/, w: 2, text: 'Analyst buy idea' },
  { re: /\bmultibagger\b/, w: 1, text: 'Strong past returns' },
  { re: /\bl-?1 bidder\b|\blowest bidder\b/, w: 2, text: 'Lowest bidder for a project' },
  { re: /\b52[- ]week low\b|\bfresh low\b/, w: -2, text: 'New 52-week low' },
  { re: /\b(stocks?|shares?) to (sell|avoid)\b/, w: -2, text: 'Analyst sell idea' },
  // Negative
  { re: /\b(plung(e|es|ed|ing)|crash(es|ed|ing)?|tank(s|ed)?|nosedive[sd]?|collapse[sd]?)\b/, w: -3, text: 'Sharp fall' },
  { re: /\bmiss(es|ed)? (street |analyst )?(estimates|expectations|forecasts)/, w: -3, text: 'Missed estimates' },
  { re: /\b(net )?(profit|earnings) (falls|drops|declines|slumps|dips|plunges|down)\b/, w: -3, text: 'Profit decline' },
  { re: /\b(net )?loss(es)?\b(?! of appetite)/, w: -2, text: 'Losses' },
  { re: /\bdowngrade[sd]?\b|\bcuts? target\b|\btarget (price )?(cut|lowered)\b/, w: -2, text: 'Analyst downgrade' },
  { re: /\b(sell|underperform|underweight|reduce) (rating|call)\b/, w: -2, text: 'Sell rating' },
  { re: /\b(probe|raid|searches|investigation|show[- ]cause|penalty|penalised|fined|fraud|scam|default(s|ed)?)\b/, w: -3, text: 'Regulatory or legal trouble' },
  { re: /\bban(s|ned)?\b|\bsuspend(s|ed)?\b/, w: -2, text: 'Ban or suspension' },
  { re: /\brate hike\b|\b(hikes?|raises?) (repo|interest) rates?\b/, w: -2, text: 'Rate hike' },
  { re: /\b(fii|fpi|foreign) (selling|outflows?|investors? sell)\b|\boutflows?\b/, w: -1, text: 'Fund outflows' },
  { re: /\b(slump(s|ed)?|tumble[sd]?|slide[sd]?|sink(s)?|sank|skid(s|ded)?)\b/, w: -2, text: 'Slide' },
  { re: /\b(fall(s|en|ing)?|fell|drop(s|ped)?|decline[sd]?|dip(s|ped)?|lower|down \d|shed(s)?)\b/, w: -1, text: 'Declines' },
  { re: /\b(sell-?off|selling pressure|profit booking|bloodbath)\b/, w: -2, text: 'Selling pressure' },
  { re: /\b(weak|muted|subdued|tepid|disappointing|poor) (demand|growth|results|numbers|quarter|outlook|show)/, w: -2, text: 'Weak results or outlook' },
  { re: /\bmargin(s)? (pressure|contract|squeeze|shrink)/, w: -2, text: 'Margin pressure' },
  { re: /\b(war|conflict|airstrikes?|sanctions?|tariffs?|trade war|attacks? on)\b/, w: -2, text: 'Geopolitical risk' },
  { re: /\b(inflation (rises|jumps|spikes)|slowdown|recession|stagflation)\b/, w: -2, text: 'Economic slowdown' },
  { re: /\b(resigns?|resignation|exits?|quits?) (as )?(ceo|cfo|md|chairman|director)/, w: -1, text: 'Leadership exit' },
  { re: /\b(pledge[sd]?|stake sale|offload(s|ed)?|block deal)\b/, w: -1, text: 'Promoter stake sale' },
  { re: /\b(recall(s|ed)?|warning letter|import alert|observations)\b/, w: -2, text: 'Product or plant issue' },
  { re: /\b(layoffs?|job cuts|strike)\b/, w: -1, text: 'Layoffs or strike' },
  { re: /\b(red|negative) (opening|start|territory)\b/, w: -1, text: 'Negative start' },
]

const NEGATION = /\b(no|not|never|without|fails? to|unlikely to)\s+(\w+\s+){0,2}$/
const EASING = /^\s*(bets?|fears?|worries|concerns?|risks?|pressure|odds)?\s*(cool|cools|cooled|ease|eases|eased|easing|fade|fades|faded|recede|recedes|subside|subsides)\b/
const MACRO_SUBJECT = /^(today'?s |spot |mcx |indian? |us )?(gold|silver|crude|brent|oil prices?|rupee|bonds?|govt bonds|g-secs?|treasury|yields?|dollar)\b/

/** Topic → sectors it moves and the usual direction (1 = good for sector when the cue is positive). */
const TOPICS: { re: RegExp; category: string; sectors: string[]; horizon: string }[] = [
  { re: /\b(q[1-4]|quarter(ly)?|results?|earnings|profit|revenue|ebitda|guidance)\b/, category: 'Earnings', sectors: [], horizon: '1–3 days' },
  { re: /\b(order|contract|deal|project|tender)s?\b/, category: 'Orders & deals', sectors: [], horizon: 'Intraday to 2 days' },
  { re: /\b(upgrade|downgrade|target price|rating|brokerage|initiates coverage)\b/, category: 'Analyst view', sectors: [], horizon: 'Intraday to 1 week' },
  { re: /\b(dividend|bonus|split|buyback|record date|rights issue|ofs)\b/, category: 'Corporate action', sectors: [], horizon: 'Until record date' },
  { re: /\b(sebi|probe|raid|penalty|court|nclt|ban)\b/, category: 'Regulatory', sectors: [], horizon: 'Days to weeks' },
  { re: /\b(rbi|repo|monetary policy|interest rates?|liquidity|crr)\b/, category: 'Policy & rates', sectors: ['Financial Services', 'Realty', 'Automobile and Auto Components'], horizon: 'Weeks' },
  { re: /\b(crude|brent|oil prices?|opec)\b/, category: 'Commodities', sectors: ['Oil Gas & Consumable Fuels', 'Chemicals'], horizon: 'Days to weeks' },
  { re: /\b(gold|silver|metal prices|copper|aluminium|steel prices|iron ore)\b/, category: 'Commodities', sectors: ['Metals & Mining'], horizon: 'Days to weeks' },
  { re: /\b(monsoon|rainfall|kharif|rabi|rural demand)\b/, category: 'Macro', sectors: ['Fast Moving Consumer Goods', 'Automobile and Auto Components', 'Chemicals'], horizon: 'Weeks' },
  { re: /\b(gdp|inflation|cpi|wpi|iip|fiscal deficit|gst collection|pmi)\b/, category: 'Macro', sectors: ['Financial Services'], horizon: 'Weeks' },
  { re: /\b(budget|tax|duty|pli|subsidy|government policy)\b/, category: 'Government policy', sectors: [], horizon: 'Weeks' },
  { re: /\b(fed|us markets?|wall street|dow|nasdaq|treasury|dollar index|global cues)\b/, category: 'Global', sectors: ['Information Technology'], horizon: 'Intraday to days' },
  { re: /\b(rupee|forex|usd\/inr|dollar)\b/, category: 'Currency', sectors: ['Information Technology', 'Healthcare'], horizon: 'Days' },
  { re: /\b(auto sales|vehicle sales|dispatches|ev)\b/, category: 'Sector data', sectors: ['Automobile and Auto Components'], horizon: '1–3 days' },
  { re: /\b(it services|tech spending|deal wins|attrition|h-1b)\b/, category: 'Sector data', sectors: ['Information Technology'], horizon: 'Days' },
  { re: /\b(pharma|usfda|drug|generic|api)\b/, category: 'Sector data', sectors: ['Healthcare'], horizon: 'Days' },
  { re: /\b(defence|defense|drdo|navy|army|air force)\b/, category: 'Sector data', sectors: ['Capital Goods'], horizon: 'Days to weeks' },
  { re: /\b(cement|infra(structure)?|roads?|highways?|railways?)\b/, category: 'Sector data', sectors: ['Construction', 'Construction Materials', 'Capital Goods'], horizon: 'Weeks' },
  { re: /\b(telecom|tariff hike|spectrum|5g|arpu)\b/, category: 'Sector data', sectors: ['Telecommunication'], horizon: 'Days to weeks' },
  { re: /\b(housing|real estate|property|realty)\b/, category: 'Sector data', sectors: ['Realty'], horizon: 'Weeks' },
  { re: /\b(power demand|electricity|renewable|solar|coal)\b/, category: 'Sector data', sectors: ['Power'], horizon: 'Weeks' },
  { re: /\b(nifty|sensex|market (wrap|close|opening)|closing bell|opening bell|stocks to watch)\b/, category: 'Market update', sectors: [], horizon: 'Intraday' },
  { re: /\b(ipo|listing|gmp|subscribed)\b/, category: 'IPO', sectors: [], horizon: 'Listing day' },
]

/** Common short names used in headlines. */
const ALIASES: Record<string, string> = {
  ril: 'RELIANCE',
  'reliance industries': 'RELIANCE',
  'reliance jio': 'RELIANCE',
  sbi: 'SBIN',
  'state bank': 'SBIN',
  'l&t': 'LT',
  'larsen': 'LT',
  hul: 'HINDUNILVR',
  'hindustan unilever': 'HINDUNILVR',
  airtel: 'BHARTIARTL',
  'bharti airtel': 'BHARTIARTL',
  infosys: 'INFY',
  tcs: 'TCS',
  wipro: 'WIPRO',
  'hcl tech': 'HCLTECH',
  'tech mahindra': 'TECHM',
  'm&m': 'M&M',
  mahindra: 'M&M',
  maruti: 'MARUTI',
  'tata steel': 'TATASTEEL',
  'tata power': 'TATAPOWER',
  'tata motors': 'TMPV',
  'sun pharma': 'SUNPHARMA',
  "dr reddy's": 'DRREDDY',
  'dr reddys': 'DRREDDY',
  kotak: 'KOTAKBANK',
  'kotak bank': 'KOTAKBANK',
  'hdfc bank': 'HDFCBANK',
  'icici bank': 'ICICIBANK',
  'axis bank': 'AXISBANK',
  'bajaj finance': 'BAJFINANCE',
  'bajaj finserv': 'BAJAJFINSV',
  'bajaj auto': 'BAJAJ-AUTO',
  'adani ports': 'ADANIPORTS',
  'adani enterprises': 'ADANIENT',
  'adani green': 'ADANIGREEN',
  'adani power': 'ADANIPOWER',
  zomato: 'ETERNAL',
  eternal: 'ETERNAL',
  'jio financial': 'JIOFIN',
  indigo: 'INDIGO',
  interglobe: 'INDIGO',
  ongc: 'ONGC',
  ntpc: 'NTPC',
  'power grid': 'POWERGRID',
  'coal india': 'COALINDIA',
  bel: 'BEL',
  'bharat electronics': 'BEL',
  hal: 'HAL',
  'hindustan aeronautics': 'HAL',
  bpcl: 'BPCL',
  ioc: 'IOC',
  'indian oil': 'IOC',
  hpcl: 'HINDPETRO',
  gail: 'GAIL',
  'vedanta': 'VEDL',
  'hindalco': 'HINDALCO',
  'jsw steel': 'JSWSTEEL',
  'ultratech': 'ULTRACEMCO',
  'asian paints': 'ASIANPAINT',
  'titan': 'TITAN',
  'nestle': 'NESTLEIND',
  'britannia': 'BRITANNIA',
  'itc': 'ITC',
  'paytm': 'PAYTM',
  'nykaa': 'NYKAA',
  'irctc': 'IRCTC',
  'irfc': 'IRFC',
  'lic': 'LICI',
  'yes bank': 'YESBANK',
  'pnb': 'PNB',
  'punjab national bank': 'PNB',
  'bank of baroda': 'BANKBARODA',
  'canara bank': 'CANBK',
  'union bank': 'UNIONBANK',
  'indusind': 'INDUSINDBK',
  'idfc first': 'IDFCFIRSTB',
  'cipla': 'CIPLA',
  'lupin': 'LUPIN',
  'apollo hospitals': 'APOLLOHOSP',
  'dmart': 'DMART',
  'avenue supermarts': 'DMART',
  'trent': 'TRENT',
  'eicher': 'EICHERMOT',
  'royal enfield': 'EICHERMOT',
  'hero motocorp': 'HEROMOTOCO',
  'tvs motor': 'TVSMOTOR',
  'ashok leyland': 'ASHOKLEY',
  'grasim': 'GRASIM',
  'shriram finance': 'SHRIRAMFIN',
  'hdfc life': 'HDFCLIFE',
  'sbi life': 'SBILIFE',
  'dixon': 'DIXON',
  'polycab': 'POLYCAB',
  'suzlon': 'SUZLON',
  'bhel': 'BHEL',
  'mazagon dock': 'MAZDOCK',
  'cochin shipyard': 'COCHINSHIP',
  'rvnl': 'RVNL',
  'nhpc': 'NHPC',
  'sail': 'SAIL',
  'nmdc': 'NMDC',
  'tata elxsi': 'TATAELXSI',
  'ltimindtree': 'LTIM',
  'persistent systems': 'PERSISTENT',
  'coforge': 'COFORGE',
  'mphasis': 'MPHASIS',
  'jubilant foodworks': 'JUBLFOOD',
  'vodafone idea': 'IDEA',
  'hdfc amc': 'HDFCAMC',
  'nippon amc': 'NAM-INDIA',
  'nalco': 'NATIONALUM',
  'hg infra': 'HGINFRA',
  'h.g. infra': 'HGINFRA',
  'bajaj housing': 'BAJAJHFL',
  'ola electric': 'OLAELEC',
  'swiggy': 'SWIGGY',
  'hyundai motor india': 'HYUNDAI',
  'waaree': 'WAAREEENER',
  'adani total gas': 'ATGL',
  'adani energy': 'ADANIENSOL',
}

const INDEX_ALIASES: Record<string, string> = {
  nifty: 'NIFTY',
  'nifty 50': 'NIFTY',
  sensex: 'SENSEX',
  'bank nifty': 'BANKNIFTY',
  'nifty bank': 'BANKNIFTY',
}

const GENERIC = new Set(
  'india indian bank national state power steel general united new oil global hindustan bharat tata adani bajaj mahindra jindal aditya birla godrej hdfc icici kotak reliance jsw larsen sun first capital finance financial industries services life insurance company corporation limited motors energy gas housing'.split(
    ' ',
  ),
)

const STOPW = new Set(['of', 'and', 'the', '&', 'co', 'company', 'india', 'indian', 'for', 'in'])

/** Everyday words and places that are also the first word of a company name. */
const COMMON = new Set(
  'central federal chennai mumbai delhi bombay calcutta madras gujarat bengal karnataka kerala punjab rajasthan maharashtra andhra union global crude petro natural premier prime supreme great eastern western southern northern metro urban rural credit mutual money value smart digital future alpha delta sigma omega royal classic vision quality motor rain gold silver steel cement sugar paper glass power textile chemical cables tyres share market stock exchange trade bonds yield equity asset wealth health life home house city metal oil gas coal water solar green energy infra capital finance housing'.split(
    ' ',
  ),
)

/** Tickers that are mostly used as plain words in market headlines. */
const TICKER_STOP = new Set(['BSE', 'MCX', 'CDSL', 'CAMS', 'GST', 'IPO', 'CEO', 'FII', 'DII', 'USA', 'EPS', 'NAV', 'ETF', 'GDP', 'RBI', 'AGM'])

type Matcher = { re: RegExp; symbol: string; len: number }
let matchers: Matcher[] = []
let tickerMatchers: Matcher[] = []
let builtFor = 0

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

function buildMatchers() {
  const list = allInstruments()
  if (builtFor === list.length && matchers.length) return
  const names = new Map<string, string>()
  const tickers = new Map<string, string>()
  const put = (alias: string, symbol: string) => {
    const a = alias.toLowerCase().trim()
    if (a.length < 3 || names.has(a)) return
    names.set(a, symbol)
  }
  for (const [a, s] of Object.entries(ALIASES)) if (bySymbol(s)) put(a, s)
  for (const [a, s] of Object.entries(INDEX_ALIASES)) put(a, s)
  for (const i of list) {
    if (i.kind !== 'E' || !i.tier) continue
    const full = i.name.toLowerCase().replace(/^the\s+/, '').replace(/\s+/g, ' ').trim()
    const name = full.replace(/\s*\((india|i)\)|\s+(limited|ltd\.?|company|co\.?|corporation)$|(?<!\bof)\s+india$/g, '').trim()
    const alias = name.includes(' ') || (name.length >= 4 && !COMMON.has(name)) ? name : full.includes(' ') ? full : ''
    if (alias) put(alias, i.symbol)
    const words = name.split(' ')
    if (
      words.length > 2 &&
      !STOPW.has(words[0]) &&
      !STOPW.has(words[1]) &&
      !((GENERIC.has(words[0]) || COMMON.has(words[0])) && GENERIC.has(words[1]))
    )
      put(words.slice(0, 2).join(' '), i.symbol)
    if (words.length > 1 && words[0].length >= 6 && !GENERIC.has(words[0]) && !COMMON.has(words[0])) put(words[0], i.symbol)
    if (i.symbol.length >= 3 && /^[A-Z&-]+$/.test(i.symbol) && !TICKER_STOP.has(i.symbol)) tickers.set(i.symbol, i.symbol)
  }
  const mk = (a: string, s: string, flags = '') => ({
    re: new RegExp(`(^|[^A-Za-z0-9&])${esc(a)}('s)?(?=$|[^A-Za-z0-9&])`, flags),
    symbol: s,
    len: a.length,
  })
  matchers = [...names.entries()].map(([a, s]) => mk(a, s)).sort((a, b) => b.len - a.len)
  tickerMatchers = [...tickers.entries()].map(([a, s]) => mk(a, s))
  builtFor = list.length
}

function findSymbols(lower: string, original: string, max = 6) {
  buildMatchers()
  const found: string[] = []
  let scan = ` ${lower} `
  for (const m of matchers) {
    if (found.length >= max) break
    if (m.re.test(scan)) {
      if (!found.includes(m.symbol)) found.push(m.symbol)
      scan = scan.replace(m.re, '$1 ')
    }
  }
  // Tickers count only when written in capitals, so "idea" or "sail" in prose don't match.
  for (const m of tickerMatchers) {
    if (found.length >= max) break
    if (!found.includes(m.symbol) && m.re.test(original)) found.push(m.symbol)
  }
  return found
}

/** Headline mentions win; the summary is only used when the headline names nobody. */
const prep = (s: string) => s.replace(/reserve bank of india/gi, 'RBI').replace(/\b(us|federal|japan|china|european) central bank/gi, 'a central bank')

function symbolsFor(raw: RawNews) {
  const h = prep(raw.headline)
  const head = findSymbols(h.toLowerCase(), h)
  if (head.length) return { found: head, direct: new Set(head) }
  const b = prep(raw.summary)
  const body = findSymbols(b.toLowerCase(), b, 2)
  return { found: body, direct: new Set<string>() }
}

function sectorLeaders(sector: string, n = 3): Instrument[] {
  return allInstruments()
    .filter((i) => i.kind === 'E' && i.industry === sector && i.tier > 0)
    .sort((a, b) => a.tier - b.tier)
    .slice(0, n)
}

export function analyzeNews(raw: RawNews): NewsItem {
  const head = raw.headline.toLowerCase()
  const text = `${head} ${raw.summary.toLowerCase()}`

  const reasons: { text: string; weight: number }[] = []
  let score = 0
  for (const c of CUES) {
    const inHead = c.re.exec(head)
    const m = inHead ?? c.re.exec(text)
    if (!m) continue
    const src = inHead ? head : text
    const before = src.slice(Math.max(0, m.index - 30), m.index)
    const after = src.slice(m.index + m[0].length, m.index + m[0].length + 30)
    const flipped = NEGATION.test(before) || EASING.test(after)
    // Summaries often quote today's tick ("down 0.3%"), so they count for less than the headline.
    const w = (flipped ? -c.w : c.w) * (inHead ? 1.5 : 0.6)
    score += w
    if (!reasons.some((r) => r.text === c.text)) reasons.push({ text: flipped ? `${c.text} (easing)` : c.text, weight: Math.round(w * 10) / 10 })
  }
  // Moves in gold, the rupee or bond yields are only indirectly relevant to stocks.
  if (MACRO_SUBJECT.test(head)) score *= 0.35
  score = Math.max(-10, Math.min(10, Math.round(score * 10) / 10))

  const topic = TOPICS.find((t) => t.re.test(text))
  const category = topic?.category ?? 'General'
  const horizon = topic?.horizon ?? 'Intraday'

  const { found, direct } = symbolsFor(raw)

  const sectors = [...new Set([...found.map((s) => bySymbol(s)?.industry).filter(Boolean), ...(topic?.sectors ?? [])])] as string[]

  const pos = reasons.filter((r) => r.weight > 0).length
  const neg = reasons.filter((r) => r.weight < 0).length
  const impact: NewsItem['impact'] = score >= 1 ? 'Bullish' : score <= -1 ? 'Bearish' : pos && neg ? 'Mixed' : 'Noise'
  const bias: NewsBias = impact === 'Bullish' ? 'Up' : impact === 'Bearish' ? 'Down' : 'Neutral'

  const related: NewsItem['related'] = found.map((s) => ({ symbol: s, bias, direct: direct.has(s) }))
  if (!found.some((s) => bySymbol(s)?.kind === 'E') && topic?.sectors.length && impact !== 'Noise') {
    for (const sec of topic.sectors.slice(0, 2))
      for (const i of sectorLeaders(sec, 2)) if (!related.some((r) => r.symbol === i.symbol)) related.push({ symbol: i.symbol, bias, direct: false })
  }

  const confidence = Math.round(
    Math.min(92, (impact === 'Noise' ? 25 : 38) + Math.abs(score) * 7 + (found.length ? 10 : 0) + (topic ? 5 : 0)),
  )

  const names = found.slice(0, 2).map((s) => bySymbol(s)?.symbol ?? s)
  const target = names.length ? names.join(' and ') : sectors.length ? sectors.slice(0, 2).join(' and ') + ' stocks' : 'the broader market'
  const strength = Math.abs(score) >= 5 ? 'a strong' : Math.abs(score) >= 2.5 ? 'a moderate' : 'a mild'
  const prediction =
    impact === 'Bullish'
      ? `Likely ${strength} positive reaction in ${target} (${horizon.toLowerCase()}).`
      : impact === 'Bearish'
        ? `Likely ${strength} negative reaction in ${target} (${horizon.toLowerCase()}).`
        : impact === 'Mixed'
          ? `Mixed signals for ${target}; expect choppy moves until the market picks a side.`
          : `No clear price impact expected for ${target}.`

  return {
    ...raw,
    impact,
    score,
    confidence,
    category,
    horizon,
    entities: found,
    sectors,
    helped: bias === 'Up' ? [...found, ...sectors].slice(0, 4) : [],
    hurt: bias === 'Down' ? [...found, ...sectors].slice(0, 4) : [],
    related: related.slice(0, 6),
    reasons: reasons.sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight)).slice(0, 5),
    prediction,
  }
}

export type SymbolNewsView = { score: number; count: number; bias: NewsBias; latest?: NewsItem }

/** Aggregate sentiment for one symbol across recent stories, newer stories weigh more. */
export function newsFor(symbol: string, news: NewsItem[]): SymbolNewsView {
  const items = news.filter((n) => n.related.some((r) => r.symbol === symbol))
  let score = 0
  for (const n of items) {
    const ageH = Math.max(0, (Date.now() - new Date(n.time).getTime()) / 3600000)
    const direct = n.related.find((r) => r.symbol === symbol)?.direct ? 1 : 0.4
    score += n.score * direct * Math.max(0.25, 1 - ageH / 36)
  }
  score = Math.round(score * 10) / 10
  return { score, count: items.length, bias: score >= 1.5 ? 'Up' : score <= -1.5 ? 'Down' : 'Neutral', latest: items[0] }
}

export type SectorMood = { sector: string; score: number; count: number; up: number; down: number }

export function sectorMood(news: NewsItem[]): SectorMood[] {
  const map = new Map<string, SectorMood>()
  for (const n of news) {
    for (const s of n.sectors) {
      const m = map.get(s) ?? { sector: s, score: 0, count: 0, up: 0, down: 0 }
      m.score += n.score
      m.count += 1
      if (n.impact === 'Bullish') m.up += 1
      if (n.impact === 'Bearish') m.down += 1
      map.set(s, m)
    }
  }
  return [...map.values()].map((m) => ({ ...m, score: Math.round(m.score * 10) / 10 })).sort((a, b) => b.count - a.count)
}

export function marketMood(news: NewsItem[]) {
  const scored = news.filter((n) => n.impact !== 'Noise')
  const up = news.filter((n) => n.impact === 'Bullish').length
  const down = news.filter((n) => n.impact === 'Bearish').length
  const total = scored.reduce((s, n) => s + n.score, 0)
  const avg = scored.length ? total / scored.length : 0
  const label = avg >= 1 ? 'Optimistic' : avg <= -1 ? 'Cautious' : 'Balanced'
  return { up, down, neutral: news.length - up - down, avg: Math.round(avg * 10) / 10, label }
}
