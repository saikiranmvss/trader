import { create } from 'zustand'
import {
  apiHoldings,
  apiNews,
  apiOrders,
  apiPositions,
  apiQuotesBatched,
  apiRefreshSession,
  apiRms,
  apiTrades,
} from '@/lib/api'
import { jwtFromSession, readAngelSession, saveAngelSession } from '@/lib/angel'
import { bySymbol } from '@/lib/instruments'
import { analyzeNews } from '@/lib/newsIntel'
import type { NewsItem, RawNews } from '@/types/market'
import { useAlertStore } from './alertStore'
import { useAppStore } from './appStore'
import { isPaperOrderLive, paperPositions, usePaperStore } from './paperStore'
import { toast } from './toastStore'
import { useWatchStore } from './watchStore'

export type DepthLevel = { price: number; quantity: number; orders: number }

export type LiveQuote = {
  symbol: string
  token: string
  exchange: string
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
  avgPrice: number
  high52: number
  low52: number
  upperCircuit: number
  lowerCircuit: number
  totBuy: number
  totSell: number
  lastQty: number
  depth: { buy: DepthLevel[]; sell: DepthLevel[] }
  updatedAt: number
}

type LiveState = {
  loading: boolean
  lastError: string
  connected: boolean
  lastQuoteAt: number
  quoteMap: Record<string, LiveQuote>
  quotes: LiveQuote[]
  indices: LiveQuote[]
  ticks: Record<string, [number, number][]>
  positions: any[]
  holdings: any[]
  orders: any[]
  trades: any[]
  rms: any | null
  news: NewsItem[]
  rawNews: RawNews[]
  newsAt: number
  reanalyzeNews: () => void
  fetchQuotes: (symbols: string[]) => Promise<LiveQuote[]>
  refreshAll: () => Promise<void>
  refreshQuotes: () => Promise<void>
  refreshPortfolio: () => Promise<void>
  refreshNews: () => Promise<void>
}

const n = (v: unknown) => {
  const x = Number(v)
  return Number.isFinite(x) ? x : 0
}

export function stripSeries(tradingsymbol: unknown) {
  return String(tradingsymbol ?? '').replace(/-(EQ|BE)$/, '')
}

function mapQuote(symbol: string, row: any): LiveQuote {
  const ltp = n(row?.ltp)
  const prevClose = n(row?.close) || ltp
  const change = row?.netChange !== undefined ? n(row.netChange) : ltp - prevClose
  const changePct =
    row?.percentChange !== undefined ? n(row.percentChange) : prevClose ? ((ltp - prevClose) / prevClose) * 100 : 0
  const level = (l: any): DepthLevel => ({ price: n(l?.price), quantity: n(l?.quantity), orders: n(l?.orders) })
  const buy = Array.isArray(row?.depth?.buy) ? row.depth.buy.map(level) : []
  const sell = Array.isArray(row?.depth?.sell) ? row.depth.sell.map(level) : []
  return {
    symbol,
    token: String(row?.symbolToken ?? ''),
    exchange: String(row?.exchange ?? ''),
    ltp,
    change,
    changePct,
    bid: buy[0]?.price ?? 0,
    ask: sell[0]?.price ?? 0,
    volume: n(row?.tradeVolume),
    open: n(row?.open),
    high: n(row?.high),
    low: n(row?.low),
    prevClose,
    avgPrice: n(row?.avgPrice),
    high52: n(row?.['52WeekHigh']),
    low52: n(row?.['52WeekLow']),
    upperCircuit: n(row?.upperCircuit),
    lowerCircuit: n(row?.lowerCircuit),
    totBuy: n(row?.totBuyQuan),
    totSell: n(row?.totSellQuan),
    lastQty: n(row?.lastTradeQty),
    depth: { buy, sell },
    updatedAt: Date.now(),
  }
}

const KEY_INDICES = ['NIFTY', 'BANKNIFTY', 'FINNIFTY', 'MIDCPNIFTY', 'SENSEX', 'INDIA VIX']

function watchSet(state: LiveState) {
  const set = new Set<string>(KEY_INDICES)
  for (const s of useWatchStore.getState().allSymbols()) set.add(s)
  set.add(useAppStore.getState().selectedSymbol)
  for (const p of state.positions) set.add(stripSeries(p.tradingsymbol))
  for (const h of state.holdings) set.add(stripSeries(h.tradingsymbol))
  for (const p of paperPositions(usePaperStore.getState().fills)) if (p.netQty) set.add(p.symbol)
  for (const o of usePaperStore.getState().orders) if (isPaperOrderLive(o)) set.add(o.symbol)
  for (const a of useAlertStore.getState().alerts) if (a.active) set.add(a.symbol)
  return [...set]
}

let refreshing: Promise<boolean> | null = null

async function tryRefreshSession(): Promise<boolean> {
  if (refreshing) return refreshing
  refreshing = (async () => {
    const s = readAngelSession()
    if (!s?.refreshToken) return false
    const res = await apiRefreshSession(s.jwtToken, s.refreshToken)
    const d = (res.data as any)?.data
    if (!d?.jwtToken) return false
    saveAngelSession({ ...s, jwtToken: d.jwtToken, refreshToken: d.refreshToken || s.refreshToken, feedToken: d.feedToken || s.feedToken })
    return true
  })().finally(() => {
    setTimeout(() => (refreshing = null), 30000)
  })
  return refreshing
}

function isSessionError(msg: string) {
  return /invalid token|token expired|AG8001|AG8002|AB1010|unauthor/i.test(msg)
}

export const useLiveStore = create<LiveState>((set, get) => ({
  loading: false,
  lastError: '',
  connected: Boolean(readAngelSession()?.jwtToken),
  lastQuoteAt: 0,
  quoteMap: {},
  quotes: [],
  indices: [],
  ticks: {},
  positions: [],
  holdings: [],
  orders: [],
  trades: [],
  rms: null,
  news: [],
  rawNews: [],
  newsAt: 0,

  refreshNews: async () => {
    const res = await apiNews()
    const rows = (res.data as any)?.data
    if (Array.isArray(rows) && rows.length) set({ rawNews: rows, news: rows.map(analyzeNews), newsAt: Date.now() })
  },

  reanalyzeNews: () => set({ news: get().rawNews.map(analyzeNews) }),

  fetchQuotes: async (symbols) => {
    const jwt = jwtFromSession()
    if (!jwt) return []
    const items = symbols
      .map((s) => bySymbol(s))
      .filter(Boolean)
      .map((i) => ({ exchange: i!.exchange, token: i!.token, symbol: i!.symbol }))
    if (!items.length) return []
    let { rows, error } = await apiQuotesBatched(jwt, items)
    if (!rows.length && error && isSessionError(error) && (await tryRefreshSession())) {
      ;({ rows, error } = await apiQuotesBatched(jwtFromSession(), items))
    }
    if (!rows.length && error) {
      set({
        lastError: isSessionError(error) ? 'Your Angel One session has expired. Reconnect to continue.' : error,
        connected: !isSessionError(error),
      })
      return []
    }
    const byToken = new Map(items.map((i) => [`${i.exchange}:${i.token}`, i.symbol]))
    const mapped: LiveQuote[] = []
    for (const row of rows) {
      const sym = byToken.get(`${row.exchange}:${row.symbolToken}`)
      if (sym) mapped.push(mapQuote(sym, row))
    }
    const quoteMap = { ...get().quoteMap }
    const ticks = { ...get().ticks }
    const now = Date.now()
    for (const q of mapped) {
      quoteMap[q.symbol] = q
      const series = ticks[q.symbol] ? [...ticks[q.symbol]] : []
      const last = series[series.length - 1]
      if (!last || last[1] !== q.ltp || now - last[0] > 60000) series.push([now, q.ltp])
      ticks[q.symbol] = series.slice(-1500)
    }
    set({ quoteMap, ticks, connected: true, lastError: '', lastQuoteAt: now })
    const prices: Record<string, number> = {}
    for (const q of mapped) prices[q.symbol] = q.ltp
    for (const o of usePaperStore.getState().match(prices)) {
      const what = o.role === 'STOP' ? 'Stop-loss hit' : o.role === 'TARGET' ? 'Target reached' : 'Paper order filled'
      toast({
        title: `${what}: ${o.symbol}`,
        body: `${o.side === 'BUY' ? 'Bought' : 'Sold'} ${o.qty} at ₹${o.fillPrice?.toLocaleString('en-IN')}`,
        tone: o.role === 'STOP' ? 'warn' : 'ok',
        href: '/orders',
      })
    }
    return mapped
  },

  refreshQuotes: async () => {
    if (!jwtFromSession()) {
      set({ connected: false, lastError: 'Angel One is not connected.' })
      return
    }
    await get().fetchQuotes(watchSet(get()))
    const qm = get().quoteMap
    const active = useWatchStore.getState()
    const list = active.lists.find((l) => l.id === active.activeId) ?? active.lists[0]
    set({
      quotes: (list?.symbols ?? []).map((s) => qm[s]).filter(Boolean),
      indices: KEY_INDICES.map((s) => qm[s]).filter(Boolean),
    })
    useAlertStore.getState().check(qm)
  },

  refreshPortfolio: async () => {
    const jwt = jwtFromSession()
    if (!jwt) return
    const [holdings, positions, orders, trades, rms] = await Promise.all([
      apiHoldings(jwt),
      apiPositions(jwt),
      apiOrders(jwt),
      apiTrades(jwt),
      apiRms(jwt),
    ])
    const arr = (r: any) => (Array.isArray(r?.data?.data) ? r.data.data : [])
    set({
      holdings: arr(holdings),
      positions: arr(positions),
      orders: arr(orders),
      trades: arr(trades),
      rms: (rms.data as any)?.data || null,
    })
  },

  refreshAll: async () => {
    const jwt = jwtFromSession()
    set({ loading: true, connected: Boolean(jwt) })
    try {
      const news = get().refreshNews()
      if (!jwt) {
        await news
        set({ loading: false, lastError: 'Angel One is not connected.' })
        return
      }
      await get().refreshPortfolio()
      await Promise.all([get().refreshQuotes(), news])
      set({ loading: false })
    } catch (e) {
      set({ loading: false, lastError: e instanceof Error ? e.message : 'Could not refresh data. Try again.' })
    }
  },
}))

/** Re-derive the watchlist rows immediately when the active list changes. */
useWatchStore.subscribe((s) => {
  const qm = useLiveStore.getState().quoteMap
  const list = s.lists.find((l) => l.id === s.activeId) ?? s.lists[0]
  useLiveStore.setState({ quotes: (list?.symbols ?? []).map((x) => qm[x]).filter(Boolean) })
})
