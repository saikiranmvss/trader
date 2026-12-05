export type Quote = {
  symbol: string
  exchange: 'NSE' | 'BSE'
  ltp: number
  change: number
  changePct: number
  bid: number
  ask: number
  volume: number
  open: number
  high: number
  low: number
  prevClose: number
}

export type DepthLevel = { price: number; qty: number; orders: number }

export type NewsItem = {
  id: string
  time: string
  source: string
  headline: string
  summary: string
  impact: 'Bullish' | 'Bearish' | 'Mixed' | 'Noise'
  confidence: number
  entities: string[]
  sectors: string[]
  helped: string[]
  hurt: string[]
  related: { symbol: string; bias: 'Up' | 'Down' | 'Neutral' }[]
}

export const indices = [
  { symbol: 'NIFTY', ltp: 24741.85, change: 128.4, changePct: 0.52 },
  { symbol: 'SENSEX', ltp: 81768.32, change: 312.1, changePct: 0.38 },
  { symbol: 'BANKNIFTY', ltp: 52104.55, change: -86.2, changePct: -0.17 },
  { symbol: 'FINNIFTY', ltp: 23890.1, change: 42.8, changePct: 0.18 },
  { symbol: 'MIDCPNIFTY', ltp: 13122.4, change: 95.6, changePct: 0.73 },
]

export const sectors = [
  { name: 'Banking', changePct: 0.89 },
  { name: 'IT', changePct: -0.24 },
  { name: 'Auto', changePct: 0.41 },
  { name: 'FMCG', changePct: 0.12 },
  { name: 'Pharma', changePct: -0.33 },
  { name: 'Metal', changePct: 1.05 },
  { name: 'Energy', changePct: 0.67 },
  { name: 'Realty', changePct: -0.18 },
]

export const quotes: Quote[] = [
  {
    symbol: 'RELIANCE',
    exchange: 'NSE',
    ltp: 2976.8,
    change: 18.45,
    changePct: 0.62,
    bid: 2976.5,
    ask: 2977.0,
    volume: 4285012,
    open: 2960,
    high: 2988,
    low: 2954,
    prevClose: 2958.35,
  },
  {
    symbol: 'HDFCBANK',
    exchange: 'NSE',
    ltp: 1627.85,
    change: 12.3,
    changePct: 0.76,
    bid: 1627.5,
    ask: 1628.0,
    volume: 6120040,
    open: 1618,
    high: 1634,
    low: 1615,
    prevClose: 1615.55,
  },
  {
    symbol: 'ICICIBANK',
    exchange: 'NSE',
    ltp: 1284.4,
    change: 8.1,
    changePct: 0.63,
    bid: 1284.1,
    ask: 1284.6,
    volume: 5012201,
    open: 1278,
    high: 1290,
    low: 1275,
    prevClose: 1276.3,
  },
  {
    symbol: 'SBIN',
    exchange: 'NSE',
    ltp: 842.15,
    change: -3.4,
    changePct: -0.4,
    bid: 842.0,
    ask: 842.25,
    volume: 8901120,
    open: 846,
    high: 848,
    low: 840,
    prevClose: 845.55,
  },
  {
    symbol: 'TCS',
    exchange: 'NSE',
    ltp: 4128.5,
    change: -21.2,
    changePct: -0.51,
    bid: 4128.0,
    ask: 4129.0,
    volume: 1890044,
    open: 4145,
    high: 4152,
    low: 4118,
    prevClose: 4149.7,
  },
  {
    symbol: 'INFY',
    exchange: 'NSE',
    ltp: 1884.2,
    change: -9.8,
    changePct: -0.52,
    bid: 1883.9,
    ask: 1884.4,
    volume: 3201880,
    open: 1895,
    high: 1898,
    low: 1880,
    prevClose: 1894.0,
  },
]

export const depthBids: DepthLevel[] = [
  { price: 2976.5, qty: 1240, orders: 18 },
  { price: 2976.0, qty: 2100, orders: 24 },
  { price: 2975.5, qty: 860, orders: 11 },
  { price: 2975.0, qty: 3400, orders: 32 },
  { price: 2974.5, qty: 1500, orders: 16 },
]

export const depthAsks: DepthLevel[] = [
  { price: 2977.0, qty: 980, orders: 14 },
  { price: 2977.5, qty: 1760, orders: 21 },
  { price: 2978.0, qty: 2400, orders: 28 },
  { price: 2978.5, qty: 1120, orders: 12 },
  { price: 2979.0, qty: 3050, orders: 35 },
]

export const positions = [
  { symbol: 'RELIANCE', product: 'MIS', qty: 250, avg: 2960, ltp: 2976.8, mtm: 4200 },
  { symbol: 'HDFCBANK', product: 'MIS', qty: 100, avg: 1615, ltp: 1627.85, mtm: 1285 },
  { symbol: 'SBIN', product: 'NRML', qty: 200, avg: 838, ltp: 842.15, mtm: 830 },
  { symbol: 'TCS', product: 'CNC', qty: 20, avg: 4100, ltp: 4128.5, mtm: 570 },
]

export const holdings = [
  { symbol: 'RELIANCE', qty: 50, avg: 2480, ltp: 2976.8, dayPnl: 922.5, overall: 24840 },
  { symbol: 'HDFCBANK', qty: 80, avg: 1420, ltp: 1627.85, dayPnl: 984, overall: 16628 },
  { symbol: 'INFY', qty: 40, avg: 1650, ltp: 1884.2, dayPnl: -392, overall: 9368 },
  { symbol: 'TCS', qty: 15, avg: 3600, ltp: 4128.5, dayPnl: -318, overall: 7927.5 },
  { symbol: 'ITC', qty: 200, avg: 420, ltp: 468.3, dayPnl: 260, overall: 9660 },
  { symbol: 'LT', qty: 25, avg: 3200, ltp: 3588, dayPnl: 475, overall: 9700 },
]

export const orders = [
  { time: '10:21:08', symbol: 'RELIANCE', side: 'B', qty: 250, price: 2970, status: 'Filled' },
  { time: '10:18:44', symbol: 'HDFCBANK', side: 'B', qty: 100, price: 1625, status: 'Filled' },
  { time: '10:12:02', symbol: 'INFY', side: 'S', qty: 40, price: 1890, status: 'Working' },
  { time: '09:58:19', symbol: 'TCS', side: 'B', qty: 10, price: 4110, status: 'Rejected' },
]

export const fills = [
  { time: '10:21:08', symbol: 'RELIANCE', side: 'B', qty: 250, price: 2970.15 },
  { time: '10:18:44', symbol: 'HDFCBANK', side: 'B', qty: 100, price: 1624.9 },
  { time: '10:05:11', symbol: 'SBIN', side: 'B', qty: 200, price: 838.4 },
  { time: '09:46:33', symbol: 'TCS', side: 'B', qty: 20, price: 4102.0 },
]

export const gainers = [
  { symbol: 'HINDALCO', ltp: 712.4, changePct: 3.21, vol: '4.2M' },
  { symbol: 'ONGC', ltp: 268.9, changePct: 2.84, vol: '8.1M' },
  { symbol: 'TATASTEEL', ltp: 158.2, changePct: 2.11, vol: '12M' },
]

export const losers = [
  { symbol: 'WIPRO', ltp: 268.1, changePct: -1.84, vol: '3.1M' },
  { symbol: 'TECHM', ltp: 1588, changePct: -1.42, vol: '1.4M' },
  { symbol: 'HCLTECH', ltp: 1782, changePct: -1.08, vol: '1.9M' },
]

export const newsRiver: NewsItem[] = [
  {
    id: 'n1',
    time: '10:18',
    source: 'RBI Wire',
    headline: 'RBI keeps repo rate unchanged; stance remains data-dependent',
    summary:
      'Policy unchanged. Liquidity guidance steady. Banks likely to keep NIMs stable in near term.',
    impact: 'Bullish',
    confidence: 82,
    entities: ['HDFCBANK', 'ICICIBANK', 'SBIN', 'KOTAKBANK'],
    sectors: ['Banking', 'NBFC'],
    helped: ['Large private banks', 'Rate-sensitive lenders'],
    hurt: ['Aggressive cut-hope trades', 'Ultra-short duration bets'],
    related: [
      { symbol: 'HDFCBANK', bias: 'Up' },
      { symbol: 'ICICIBANK', bias: 'Up' },
      { symbol: 'SBIN', bias: 'Up' },
    ],
  },
  {
    id: 'n2',
    time: '10:05',
    source: 'Energy Desk',
    headline: 'Brent climbs on supply risk; refining margins firm',
    summary: 'Crude spike supports upstream names; airlines and paint may face cost pressure.',
    impact: 'Mixed',
    confidence: 74,
    entities: ['ONGC', 'RELIANCE', 'INDIGO', 'ASIANPAINT'],
    sectors: ['Energy', 'Auto', 'Paint'],
    helped: ['ONGC', 'Oil producers'],
    hurt: ['Airlines', 'Paint manufacturers'],
    related: [
      { symbol: 'ONGC', bias: 'Up' },
      { symbol: 'RELIANCE', bias: 'Neutral' },
      { symbol: 'INDIGO', bias: 'Down' },
    ],
  },
  {
    id: 'n3',
    time: '09:42',
    source: 'Markets',
    headline: 'FII flows turn mildly positive in early trade',
    summary: 'Domestic institutions continue support; IT remains soft on US demand caution.',
    impact: 'Bullish',
    confidence: 61,
    entities: ['NIFTY', 'TCS', 'INFY'],
    sectors: ['Index', 'IT'],
    helped: ['Banks', 'Metals'],
    hurt: ['IT exporters'],
    related: [
      { symbol: 'NIFTY', bias: 'Up' },
      { symbol: 'TCS', bias: 'Down' },
    ],
  },
]

export const alerts = [
  { id: 'a1', type: 'Price', symbol: 'RELIANCE', rule: 'Price ≥ 3000', status: 'Active' },
  { id: 'a2', type: '% Move', symbol: 'HDFCBANK', rule: '1D move > +2%', status: 'Active' },
  { id: 'a3', type: 'News', symbol: 'Banks', rule: 'Keyword: RBI', status: 'Active' },
  { id: 'a4', type: 'Volume', symbol: 'SBIN', rule: 'Vol > 2× avg', status: 'Paused' },
]

export const auditLog = [
  { time: '10:21:08', symbol: 'RELIANCE', action: 'BUY LIMIT', status: 'Success', detail: 'Filled 250 @ 2970.15' },
  { time: '10:12:02', symbol: 'INFY', action: 'SELL LIMIT', status: 'Working', detail: 'Waiting at 1890' },
  { time: '09:58:19', symbol: 'TCS', action: 'BUY MARKET', status: 'Rejected', detail: 'R-102 Margin shortfall' },
]

export const chartSeries = [
  { t: '09:15', reliance: 2960, hdfc: 1618, icici: 1278, sbin: 846 },
  { t: '09:30', reliance: 2968, hdfc: 1620, icici: 1280, sbin: 844 },
  { t: '09:45', reliance: 2972, hdfc: 1623, icici: 1281, sbin: 843 },
  { t: '10:00', reliance: 2969, hdfc: 1625, icici: 1283, sbin: 841 },
  { t: '10:15', reliance: 2975, hdfc: 1626, icici: 1284, sbin: 842 },
  { t: '10:30', reliance: 2976.8, hdfc: 1627.85, icici: 1284.4, sbin: 842.15 },
]
