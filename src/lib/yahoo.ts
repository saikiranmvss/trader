import { bySymbol } from './instruments'

const INDEX_MAP: Record<string, string> = {
  NIFTY: '^NSEI',
  BANKNIFTY: '^NSEBANK',
  FINNIFTY: 'NIFTY_FIN_SERVICE.NS',
  MIDCPNIFTY: 'NIFTY_MID_SELECT.NS',
  SENSEX: '^BSESN',
  'INDIA VIX': '^INDIAVIX',
  'NIFTY IT': '^CNXIT',
  'NIFTY AUTO': '^CNXAUTO',
  'NIFTY PHARMA': '^CNXPHARMA',
  'NIFTY FMCG': '^CNXFMCG',
  'NIFTY METAL': '^CNXMETAL',
  'NIFTY ENERGY': '^CNXENERGY',
  'NIFTY REALTY': '^CNXREALTY',
  'NIFTY PVT BANK': 'NIFTY_PVT_BANK.NS',
  'NIFTY PSU BANK': '^CNXPSUBANK',
  'NIFTY MEDIA': '^CNXMEDIA',
  'NIFTY INFRA': '^CNXINFRA',
  'NIFTY CONSUMPTION': '^CNXCONSUM',
  'NIFTY COMMODITIES': '^CNXCMDT',
  'NIFTY PSE': '^CNXPSE',
  'NIFTY CPSE': 'NIFTY_CPSE.NS',
  'NIFTY MNC': '^CNXMNC',
  'NIFTY SERV SECTOR': '^CNXSERVICE',
  NIFTYNXT50: '^NSMIDCP',
  'NIFTY 100': '^CNX100',
  'NIFTY 200': '^CNX200',
  'NIFTY 500': '^CRSLDX',
  'NIFTY MIDCAP 100': 'NIFTY_MIDCAP_100.NS',
  'NIFTY MIDCAP 50': '^NSEMDCP50',
  'NIFTY SMLCAP 100': '^CNXSC',
  BSE500: 'BSE-500.BO',
}

export type GlobalMarket = { y: string; name: string; short: string; group: 'US' | 'Asia' | 'Europe' | 'Macro' }

/** World markets and macro cues that move Indian stocks overnight. */
export const GLOBAL_MARKETS: GlobalMarket[] = [
  { y: '^GSPC', name: 'S&P 500', short: 'S&P 500', group: 'US' },
  { y: '^IXIC', name: 'Nasdaq Composite', short: 'Nasdaq', group: 'US' },
  { y: '^DJI', name: 'Dow Jones', short: 'Dow', group: 'US' },
  { y: '^N225', name: 'Nikkei 225', short: 'Nikkei', group: 'Asia' },
  { y: '^HSI', name: 'Hang Seng', short: 'Hang Seng', group: 'Asia' },
  { y: '^STI', name: 'Straits Times', short: 'STI', group: 'Asia' },
  { y: '^FTSE', name: 'FTSE 100', short: 'FTSE', group: 'Europe' },
  { y: 'BZ=F', name: 'Brent crude', short: 'Brent', group: 'Macro' },
  { y: 'GC=F', name: 'Gold', short: 'Gold', group: 'Macro' },
  { y: 'INR=X', name: 'US dollar / rupee', short: 'USD/INR', group: 'Macro' },
  { y: '^TNX', name: 'US 10-year yield', short: 'US 10Y', group: 'Macro' },
  { y: 'DX-Y.NYB', name: 'Dollar index', short: 'DXY', group: 'Macro' },
  { y: 'BTC-USD', name: 'Bitcoin', short: 'Bitcoin', group: 'Macro' },
]

const GLOBAL_SET = new Set(GLOBAL_MARKETS.map((g) => g.y))
const reverse = new Map<string, string>()

export function isGlobal(symbol: string) {
  return GLOBAL_SET.has(symbol)
}

/** App symbol → Yahoo ticker, or '' when Yahoo has no equivalent. */
export function toYahoo(symbol: string): string {
  if (GLOBAL_SET.has(symbol)) return symbol
  let y = INDEX_MAP[symbol]
  if (!y) {
    const ins = bySymbol(symbol)
    if (!ins || ins.kind === 'I') return ''
    y = `${symbol}.${ins.exchange === 'BSE' ? 'BO' : 'NS'}`
  }
  reverse.set(y, symbol)
  return y
}

export function fromYahoo(y: string): string {
  return reverse.get(y) ?? (GLOBAL_SET.has(y) ? y : y.replace(/\.(NS|BO)$/, ''))
}

export type YahooSnap = {
  p: number
  pc: number
  h: number
  l: number
  v: number
  h52: number
  l52: number
  t: number
  name: string
  ts: number[]
  c: number[]
}

export async function yahooSpark(symbols: string[], range = '1d', interval = '5m'): Promise<Record<string, YahooSnap>> {
  const out: Record<string, YahooSnap> = {}
  const ys = [...new Set(symbols.map(toYahoo).filter(Boolean))]
  const calls: Promise<void>[] = []
  for (let i = 0; i < ys.length; i += 200) {
    const chunk = ys.slice(i, i + 200)
    calls.push(
      fetch(`/api/market/spark?symbols=${chunk.map(encodeURIComponent).join(',')}&range=${range}&interval=${interval}`)
        .then((r) => r.json())
        .then((body) => {
          for (const [y, snap] of Object.entries((body?.data ?? {}) as Record<string, YahooSnap>)) out[fromYahoo(y)] = snap
        })
        .catch(() => undefined),
    )
  }
  await Promise.all(calls)
  return out
}

export type YahooChart = { t: number[]; o: number[]; h: number[]; l: number[]; c: number[]; v: number[] }

export async function yahooChart(symbol: string, range: string, interval: string): Promise<{ data?: YahooChart; error: string }> {
  const y = toYahoo(symbol)
  if (!y) return { error: 'No chart source for this instrument.' }
  try {
    const body = await (
      await fetch(`/api/market/chart?symbol=${encodeURIComponent(y)}&range=${range}&interval=${interval}`)
    ).json()
    if (!body?.status) return { error: body?.message || 'Chart data is unavailable.' }
    return { data: body, error: '' }
  } catch {
    return { error: 'Chart data is unavailable.' }
  }
}

/** Minimal decoder for Yahoo's streaming PricingData protobuf. */
export type YahooTick = {
  id: string
  price: number
  time: number
  changePct: number
  dayVolume: number
  dayHigh: number
  dayLow: number
  change: number
  open: number
}

export function decodeYahooTick(b64: string): YahooTick | null {
  let bin: string
  try {
    bin = atob(b64)
  } catch {
    return null
  }
  const buf = new Uint8Array(bin.length)
  for (let k = 0; k < bin.length; k++) buf[k] = bin.charCodeAt(k)
  const dv = new DataView(buf.buffer)
  const t: YahooTick = { id: '', price: 0, time: 0, changePct: 0, dayVolume: 0, dayHigh: 0, dayLow: 0, change: 0, open: 0 }
  let i = 0
  const varint = () => {
    let lo = 0
    let hi = 0
    let shift = 0
    for (;;) {
      const b = buf[i++]
      if (shift < 28) lo |= (b & 0x7f) << shift
      else if (shift === 28) {
        lo |= (b & 0x0f) << 28
        hi |= (b & 0x7f) >> 4
      } else hi |= (b & 0x7f) << (shift - 32)
      shift += 7
      if (!(b & 0x80) || i >= buf.length) break
    }
    return (hi >>> 0) * 4294967296 + (lo >>> 0)
  }
  const zigzag = (v: number) => (v % 2 === 0 ? v / 2 : -(v + 1) / 2)
  try {
    while (i < buf.length) {
      const key = varint()
      const field = Math.floor(key / 8)
      const wire = key & 7
      if (wire === 0) {
        const v = varint()
        if (field === 3) t.time = zigzag(v)
        else if (field === 9) t.dayVolume = zigzag(v)
      } else if (wire === 5) {
        const f = dv.getFloat32(i, true)
        i += 4
        if (field === 2) t.price = f
        else if (field === 8) t.changePct = f
        else if (field === 10) t.dayHigh = f
        else if (field === 11) t.dayLow = f
        else if (field === 12) t.change = f
        else if (field === 15) t.open = f
      } else if (wire === 1) i += 8
      else if (wire === 2) {
        const len = varint()
        if (field === 1) t.id = bin.slice(i, i + len)
        i += len
      } else break
    }
  } catch {
    return null
  }
  return t.id && t.price ? t : null
}
