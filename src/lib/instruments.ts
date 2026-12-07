import { useEffect, useState } from 'react'

export type Instrument = {
  symbol: string
  token: string
  exchange: 'NSE' | 'BSE'
  name: string
  tradingsymbol: string
  kind: 'E' | 'I'
  industry: string
  tier: number
}

type Row = [string, string, 'NSE' | 'BSE', string, string, 'E' | 'I', string, number]

function fromRow(r: Row): Instrument {
  return {
    symbol: r[0],
    token: r[1],
    exchange: r[2],
    name: r[3],
    tradingsymbol: r[4],
    kind: r[5],
    industry: r[6] || '',
    tier: r[7] || 0,
  }
}

/** Shipped with the bundle so core screens work before the full list loads. */
const BOOTSTRAP: Row[] = [
  ['NIFTY', '99926000', 'NSE', 'Nifty 50', 'Nifty 50', 'I', '', 0],
  ['BANKNIFTY', '99926009', 'NSE', 'Nifty Bank', 'Nifty Bank', 'I', '', 0],
  ['FINNIFTY', '99926037', 'NSE', 'Nifty Fin Service', 'Nifty Fin Service', 'I', '', 0],
  ['MIDCPNIFTY', '99926074', 'NSE', 'Nifty Midcap Select', 'NIFTY MID SELECT', 'I', '', 0],
  ['INDIA VIX', '99926017', 'NSE', 'India VIX', 'India VIX', 'I', '', 0],
  ['SENSEX', '99919000', 'BSE', 'Sensex', 'SENSEX', 'I', '', 0],
  ['RELIANCE', '2885', 'NSE', 'Reliance Industries', 'RELIANCE-EQ', 'E', 'Oil Gas & Consumable Fuels', 1],
  ['HDFCBANK', '1333', 'NSE', 'HDFC Bank', 'HDFCBANK-EQ', 'E', 'Financial Services', 1],
  ['ICICIBANK', '4963', 'NSE', 'ICICI Bank', 'ICICIBANK-EQ', 'E', 'Financial Services', 1],
  ['SBIN', '3045', 'NSE', 'State Bank of India', 'SBIN-EQ', 'E', 'Financial Services', 1],
  ['TCS', '11536', 'NSE', 'Tata Consultancy Services', 'TCS-EQ', 'E', 'Information Technology', 1],
  ['INFY', '1594', 'NSE', 'Infosys', 'INFY-EQ', 'E', 'Information Technology', 1],
  ['ITC', '1660', 'NSE', 'ITC', 'ITC-EQ', 'E', 'Fast Moving Consumer Goods', 1],
  ['LT', '11483', 'NSE', 'Larsen & Toubro', 'LT-EQ', 'E', 'Construction', 1],
  ['BHARTIARTL', '10604', 'NSE', 'Bharti Airtel', 'BHARTIARTL-EQ', 'E', 'Telecommunication', 1],
  ['AXISBANK', '5900', 'NSE', 'Axis Bank', 'AXISBANK-EQ', 'E', 'Financial Services', 1],
  ['KOTAKBANK', '1922', 'NSE', 'Kotak Mahindra Bank', 'KOTAKBANK-EQ', 'E', 'Financial Services', 1],
  ['TATASTEEL', '3499', 'NSE', 'Tata Steel', 'TATASTEEL-EQ', 'E', 'Metals & Mining', 1],
  ['ONGC', '2475', 'NSE', 'Oil & Natural Gas Corporation', 'ONGC-EQ', 'E', 'Oil Gas & Consumable Fuels', 1],
  ['WIPRO', '3787', 'NSE', 'Wipro', 'WIPRO-EQ', 'E', 'Information Technology', 1],
]

export const INSTRUMENTS: Instrument[] = BOOTSTRAP.map(fromRow)

let all: Instrument[] = INSTRUMENTS
let bySym = new Map(all.map((i) => [i.symbol, i]))
let loaded = false
let loading: Promise<Instrument[]> | null = null
const listeners = new Set<() => void>()

export function loadInstruments(): Promise<Instrument[]> {
  if (loaded) return Promise.resolve(all)
  if (loading) return loading
  loading = fetch('/data/instruments.json')
    .then((r) => r.json())
    .then((data: { rows: Row[] }) => {
      all = data.rows.map(fromRow)
      bySym = new Map()
      // Prefer NSE equity, then BSE equity, then index when symbols collide.
      for (const i of [...all].reverse()) bySym.set(i.symbol, i)
      for (const i of all.filter((x) => x.kind === 'E' && x.exchange === 'NSE')) bySym.set(i.symbol, i)
      loaded = true
      listeners.forEach((fn) => fn())
      return all
    })
    .catch(() => {
      loading = null
      return all
    })
  return loading
}

export function useInstrumentsReady() {
  const [ready, setReady] = useState(loaded)
  useEffect(() => {
    if (loaded) return
    const fn = () => setReady(true)
    listeners.add(fn)
    void loadInstruments()
    return () => {
      listeners.delete(fn)
    }
  }, [])
  return ready
}

export function allInstruments() {
  return all
}

export function bySymbol(symbol: string): Instrument | undefined {
  return bySym.get(symbol)
}

export function displayName(symbol: string) {
  return bySym.get(symbol)?.name ?? symbol
}

export function equityUniverse() {
  return all.filter((i) => i.kind === 'E')
}

export function indexUniverse() {
  return INSTRUMENTS.filter((i) => i.kind === 'I')
}

export function stocksByTier(maxTier: number) {
  return all.filter((i) => i.kind === 'E' && i.tier > 0 && i.tier <= maxTier)
}

export function industries() {
  return [...new Set(all.map((i) => i.industry).filter(Boolean))].sort()
}

export function searchInstruments(query: string, limit = 20, kind?: 'E' | 'I'): Instrument[] {
  const q = query.trim().toUpperCase()
  if (!q) return []
  const scored: [number, Instrument][] = []
  for (const i of all) {
    if (kind && i.kind !== kind) continue
    const s = i.symbol.toUpperCase()
    const n = i.name.toUpperCase()
    let score = 0
    if (s === q) score = 100
    else if (s.startsWith(q)) score = 80 - Math.min(s.length - q.length, 20)
    else if (n.startsWith(q)) score = 60
    else if (n.includes(` ${q}`)) score = 45
    else if (s.includes(q)) score = 35
    else if (n.includes(q)) score = 25
    if (!score) continue
    if (i.exchange === 'NSE') score += 4
    if (i.tier) score += 6 - i.tier
    if (i.kind === 'I') score += 3
    scored.push([score, i])
  }
  return scored
    .sort((a, b) => b[0] - a[0])
    .slice(0, limit)
    .map((x) => x[1])
}
