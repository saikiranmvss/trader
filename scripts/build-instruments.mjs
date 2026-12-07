/**
 * Builds public/data/instruments.json from Angel One's public scrip master,
 * enriched with company names (NSE EQUITY_L) and industry + index membership
 * (NSE Nifty 50/100/200/500 constituent lists).
 *
 * Row format: [symbol, token, exchange, name, tradingsymbol, kind, industry, tier]
 *   kind: "E" equity, "I" index
 *   tier: 1 Nifty 50, 2 Nifty 100, 3 Nifty 200, 4 Nifty 500, 0 other
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const out = path.join(root, 'public', 'data', 'instruments.json')
const SCRIP_URL = 'https://margincalculator.angelbroking.com/OpenAPI_File/files/OpenAPIScripMaster.json'
const UA = { 'user-agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/120 Safari/537.36' }

async function csv(url) {
  try {
    const res = await fetch(url, { headers: UA })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const lines = (await res.text()).trim().split(/\r?\n/)
    const head = lines[0].split(',').map((h) => h.trim())
    return lines.slice(1).map((l) => {
      const cells = l.match(/("([^"]|"")*"|[^,]*)(,|$)/g).map((c) => c.replace(/,$/, '').replace(/^"|"$/g, '').trim())
      return Object.fromEntries(head.map((h, i) => [h, cells[i] ?? '']))
    })
  } catch (e) {
    console.warn(`Skipping ${url}: ${e.message}`)
    return []
  }
}

function tidyName(n) {
  return n
    .replace(/\s+Limited$/i, '')
    .replace(/\s+Ltd\.?$/i, '')
    .replace(/\s+/g, ' ')
    .trim()
}

console.log('Downloading Angel One scrip master…')
const res = await fetch(SCRIP_URL)
if (!res.ok) {
  console.error(`Download failed: HTTP ${res.status}`)
  process.exit(fs.existsSync(out) ? 0 : 1)
}
const all = await res.json()
console.log(`Scrip master rows: ${all.length}`)

const names = new Map()
for (const r of await csv('https://archives.nseindia.com/content/equities/EQUITY_L.csv')) {
  if (r.SYMBOL) names.set(r.SYMBOL, tidyName(r['NAME OF COMPANY']))
}

const industry = new Map()
const tier = new Map()
const lists = [
  [4, 'ind_nifty500list'],
  [3, 'ind_nifty200list'],
  [2, 'ind_nifty100list'],
  [1, 'ind_nifty50list'],
]
for (const [t, file] of lists) {
  for (const r of await csv(`https://archives.nseindia.com/content/indices/${file}.csv`)) {
    if (!r.Symbol) continue
    tier.set(r.Symbol, t)
    if (r.Industry) industry.set(r.Symbol, r.Industry)
    if (!names.has(r.Symbol) && r['Company Name']) names.set(r.Symbol, tidyName(r['Company Name']))
  }
}
console.log(`Names: ${names.size}, classified: ${industry.size}`)

const rows = []
const seen = new Set()
const nseSymbols = new Set()

for (const r of all) {
  if (r.exch_seg === 'NSE' && /-(EQ|BE)$/.test(r.symbol)) {
    const symbol = r.symbol.replace(/-(EQ|BE)$/, '')
    if (seen.has(`NSE:${symbol}`)) continue
    seen.add(`NSE:${symbol}`)
    nseSymbols.add(symbol)
    rows.push([symbol, r.token, 'NSE', names.get(symbol) || symbol, r.symbol, 'E', industry.get(symbol) || '', tier.get(symbol) || 0])
  }
}

for (const r of all) {
  if ((r.exch_seg === 'NSE' || r.exch_seg === 'BSE') && r.instrumenttype === 'AMXIDX') {
    // NSE rows carry the display name in `symbol` and the short code in `name`; BSE is the reverse.
    const code = r.exch_seg === 'NSE' ? r.name || r.symbol : r.symbol
    const display = (r.exch_seg === 'NSE' ? r.symbol : r.name || r.symbol).replace(/^S&P /, '')
    const key = `${r.exch_seg}:${code}`
    if (seen.has(key)) continue
    seen.add(key)
    rows.push([code, r.token, r.exch_seg, display, r.symbol, 'I', '', 0])
  }
}

for (const r of all) {
  const tok = Number(r.token)
  if (
    r.exch_seg === 'BSE' &&
    !r.instrumenttype &&
    tok >= 500000 &&
    tok < 600000 &&
    r.symbol &&
    !nseSymbols.has(r.symbol) &&
    /^[A-Z][A-Z0-9&-]*$/.test(r.symbol)
  ) {
    const key = `BSE:${r.symbol}`
    if (seen.has(key)) continue
    seen.add(key)
    rows.push([r.symbol, r.token, 'BSE', r.name || r.symbol, r.symbol, 'E', '', 0])
  }
}

fs.mkdirSync(path.dirname(out), { recursive: true })
fs.writeFileSync(out, JSON.stringify({ updatedAt: new Date().toISOString(), rows }))
const counts = rows.reduce((m, r) => ((m[`${r[2]}-${r[5]}`] = (m[`${r[2]}-${r[5]}`] || 0) + 1), m), {})
console.log('Wrote', out, counts, `${(fs.statSync(out).size / 1024).toFixed(0)} KB`)
