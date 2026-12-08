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
import { clearAngelSession, jwtFromSession, readAngelSession, saveAngelSession } from '@/lib/angel'
import { bySymbol, stocksByTier } from '@/lib/instruments'
import { analyzeNews } from '@/lib/newsIntel'
import { isGlobal, yahooSpark, type YahooSnap } from '@/lib/yahoo'
import type { StreamStatus } from '@/lib/stream/angelStream'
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
  /** Exchange time of the last trade, epoch ms. */
  tradeTime: number
  updatedAt: number
  source: 'angel' | 'yahoo'
}

export type TradePrint = { t: number; price: number; qty: number; side: 1 | -1 | 0 }

export type FeedState = {
  source: 'angel' | 'yahoo' | 'none'
  status: StreamStatus
  detail: string
  symbols: number
  ticks: number
  lastTickAt: number
  yahooStatus: StreamStatus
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
  prints: Record<string, TradePrint[]>
  feed: FeedState
  positions: any[]
  holdings: any[]
  orders: any[]
  trades: any[]
  rms: any | null
  portfolioAt: number
  news: NewsItem[]
  rawNews: RawNews[]
  newsAt: number
  reanalyzeNews: () => void
  fetchQuotes: (symbols: string[]) => Promise<LiveQuote[]>
  applyTicks: (updates: Map<string, Partial<LiveQuote>>) => void
  setFeed: (patch: Partial<FeedState>) => void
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

function emptyQuote(symbol: string): LiveQuote {
  const ins = bySymbol(symbol)
  return {
    symbol,
    token: ins?.token ?? '',
    exchange: ins?.exchange ?? '',
    ltp: 0,
    change: 0,
    changePct: 0,
    bid: 0,
    ask: 0,
    volume: 0,
    open: 0,
    high: 0,
    low: 0,
    prevClose: 0,
    avgPrice: 0,
    high52: 0,
    low52: 0,
    upperCircuit: 0,
    lowerCircuit: 0,
    totBuy: 0,
    totSell: 0,
    lastQty: 0,
    depth: { buy: [], sell: [] },
    tradeTime: 0,
    updatedAt: 0,
    source: 'yahoo',
  }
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
  const tt = Date.parse(String(row?.exchTradeTime ?? '').replace(/(\d{2})-(\w{3})-(\d{4})/, '$2 $1 $3'))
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
    tradeTime: Number.isFinite(tt) ? tt : Date.now(),
    updatedAt: Date.now(),
    source: 'angel',
  }
}

function mapSnap(symbol: string, s: YahooSnap, prev?: LiveQuote): LiveQuote {
  const base = prev ?? emptyQuote(symbol)
  const ltp = s.p
  const prevClose = s.pc || ltp
  const change = ltp - prevClose
  return {
    ...base,
    ltp,
    prevClose,
    change,
    changePct: prevClose ? (change / prevClose) * 100 : 0,
    high: s.h || base.high,
    low: s.l || base.low,
    open: base.open || s.c[0] || 0,
    volume: s.v || base.volume,
    high52: s.h52 || base.high52,
    low52: s.l52 || base.low52,
    tradeTime: s.t ? s.t * 1000 : base.tradeTime,
    updatedAt: Date.now(),
    source: base.source === 'angel' && base.updatedAt ? 'angel' : 'yahoo',
  }
}

export const KEY_INDICES = ['NIFTY', 'BANKNIFTY', 'FINNIFTY', 'MIDCPNIFTY', 'SENSEX', 'INDIA VIX']

/** Symbols the app always keeps streaming, regardless of the page. */
export function coreSymbols(state: LiveState) {
  const set = new Set<string>(KEY_INDICES)
  // Always stream the Nifty 50 so Overview, Movers and Status stay live without opening every page.
  for (const i of stocksByTier(1)) set.add(i.symbol)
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
    saveAngelSession({
      ...s,
      jwtToken: d.jwtToken,
      refreshToken: d.refreshToken || s.refreshToken,
      feedToken: d.feedToken || s.feedToken,
      connectedAt: new Date().toISOString(),
    })
    markAngelConnected(true)
    return true
  })().finally(() => {
    setTimeout(() => (refreshing = null), 30000)
  })
  return refreshing
}

/** Proactive same-day renew (device-local tokens only). Call on app start / visibility. */
export async function ensureAngelSessionFresh(): Promise<boolean> {
  const s = readAngelSession()
  if (!s?.jwtToken) {
    markAngelConnected(false)
    return false
  }
  if (!s.refreshToken) {
    markAngelConnected(true)
    return true
  }
  const ok = await tryRefreshSession()
  if (ok) return true
  // Refresh failed (often after midnight). Keep tokens until a real API call proves expiry —
  // do not wipe on a soft failure so a brief network blip doesn't force TOTP again.
  markAngelConnected(Boolean(readAngelSession()?.jwtToken))
  return Boolean(readAngelSession()?.jwtToken)
}

function isSessionError(msg: string) {
  return /invalid token|token expired|AG8001|AG8002|AB1010|unauthor/i.test(msg)
}

/** Keep header, Overview banner, Settings and onboarding in sync. */
export function markAngelConnected(on: boolean, detail = '') {
  useAppStore.getState().setAngelConnected(on)
  useLiveStore.setState({
    connected: on,
    lastError: on ? '' : detail || useLiveStore.getState().lastError,
  })
}

function expireAngelSession(message: string) {
  clearAngelSession()
  markAngelConnected(false, message)
}

function deriveLists(quoteMap: Record<string, LiveQuote>) {
  const w = useWatchStore.getState()
  const list = w.lists.find((l) => l.id === w.activeId) ?? w.lists[0]
  return {
    quotes: (list?.symbols ?? []).map((s) => quoteMap[s]).filter(Boolean),
    indices: KEY_INDICES.map((s) => quoteMap[s]).filter(Boolean),
  }
}

function runMatching(prices: Record<string, number>) {
  if (!Object.keys(prices).length) return
  for (const o of usePaperStore.getState().match(prices)) {
    const what = o.role === 'STOP' ? 'Stop-loss hit' : o.role === 'TARGET' ? 'Target reached' : 'Paper order filled'
    toast({
      title: `${what}: ${o.symbol}`,
      body: `${o.side === 'BUY' ? 'Bought' : 'Sold'} ${o.qty} at ₹${o.fillPrice?.toLocaleString('en-IN')}`,
      tone: o.role === 'STOP' ? 'warn' : 'ok',
      href: '/orders',
    })
  }
}

let seenNews = new Set<string>()

export const useLiveStore = create<LiveState>((set, get) => ({
  loading: false,
  lastError: '',
  connected: Boolean(readAngelSession()?.jwtToken),
  lastQuoteAt: 0,
  quoteMap: {},
  quotes: [],
  indices: [],
  ticks: {},
  prints: {},
  feed: { source: 'none', status: 'idle', detail: '', symbols: 0, ticks: 0, lastTickAt: 0, yahooStatus: 'idle' },
  positions: [],
  holdings: [],
  orders: [],
  trades: [],
  rms: null,
  portfolioAt: 0,
  news: [],
  rawNews: [],
  newsAt: 0,

  setFeed: (patch) => set({ feed: { ...get().feed, ...patch } }),

  refreshNews: async () => {
    const res = await apiNews()
    const rows = (res.data as any)?.data as RawNews[] | undefined
    if (!Array.isArray(rows) || !rows.length) return
    const news = rows.map(analyzeNews)
    const first = seenNews.size === 0
    const fresh = news.filter((x) => !seenNews.has(x.id))
    seenNews = new Set(news.map((x) => x.id))
    set({ rawNews: rows, news, newsAt: Date.now() })
    if (!first) {
      const big = fresh.filter((x) => (x.impact === 'Bullish' || x.impact === 'Bearish') && x.related.length).slice(0, 2)
      for (const x of big) {
        toast({
          title: `${x.impact === 'Bullish' ? 'Positive' : 'Negative'} news: ${x.related.slice(0, 2).map((r) => r.symbol).join(', ')}`,
          body: x.headline,
          tone: x.impact === 'Bullish' ? 'ok' : 'warn',
          href: '/news',
        })
      }
    }
  },

  reanalyzeNews: () => set({ news: get().rawNews.map(analyzeNews) }),

  fetchQuotes: async (symbols) => {
    const uniq = [...new Set(symbols)]
    const jwt = jwtFromSession()
    const mapped: LiveQuote[] = []
    const angelItems = jwt
      ? uniq
          .filter((s) => !isGlobal(s))
          .map((s) => bySymbol(s))
          .filter(Boolean)
          .map((i) => ({ exchange: i!.exchange, token: i!.token, symbol: i!.symbol }))
      : []

    if (angelItems.length) {
      let { rows, error } = await apiQuotesBatched(jwt, angelItems)
      if (!rows.length && error && isSessionError(error) && (await tryRefreshSession())) {
        ;({ rows, error } = await apiQuotesBatched(jwtFromSession(), angelItems))
      }
      if (!rows.length && error) {
        if (isSessionError(error)) {
          expireAngelSession('Your Angel One session has expired. Reconnect to continue.')
        } else {
          // Quote failure must not flip the header to “Not connected” while the login is still valid.
          set({ lastError: error })
        }
      }
      const byToken = new Map(angelItems.map((i) => [`${i.exchange}:${i.token}`, i.symbol]))
      for (const row of rows) {
        const sym = byToken.get(`${row.exchange}:${row.symbolToken}`)
        if (sym) mapped.push(mapQuote(sym, row))
      }
      if (rows.length) markAngelConnected(true)
    }

    const have = new Set(mapped.map((q) => q.symbol))
    const rest = uniq.filter((s) => !have.has(s))
    const snaps = rest.length ? await yahooSpark(rest) : {}
    const prevMap = get().quoteMap
    for (const [sym, snap] of Object.entries(snaps)) if (snap.p) mapped.push(mapSnap(sym, snap, prevMap[sym]))

    if (!mapped.length) return []
    const quoteMap = { ...get().quoteMap }
    const ticks = { ...get().ticks }
    const now = Date.now()
    for (const q of mapped) {
      quoteMap[q.symbol] = q
      const snap = snaps[q.symbol]
      if (snap && (!ticks[q.symbol] || ticks[q.symbol].length < 3) && snap.ts.length > 2) {
        ticks[q.symbol] = snap.ts.map((t, i) => [t * 1000, snap.c[i]] as [number, number])
      }
      const series = ticks[q.symbol] ? [...ticks[q.symbol]] : []
      const last = series[series.length - 1]
      if (!last || last[1] !== q.ltp) series.push([now, q.ltp])
      ticks[q.symbol] = series.slice(-1500)
    }
    set({ quoteMap, ticks, lastQuoteAt: now, ...deriveLists(quoteMap) })
    const prices: Record<string, number> = {}
    for (const q of mapped) prices[q.symbol] = q.ltp
    runMatching(prices)
    useAlertStore.getState().check(quoteMap)
    return mapped
  },

  applyTicks: (updates) => {
    if (!updates.size) return
    const state = get()
    const quoteMap = { ...state.quoteMap }
    const ticks = { ...state.ticks }
    const prints = { ...state.prints }
    const now = Date.now()
    const prices: Record<string, number> = {}
    for (const [sym, patch] of updates) {
      const prev = quoteMap[sym] ?? emptyQuote(sym)
      const q: LiveQuote = { ...prev, ...patch, updatedAt: now }
      if (q.prevClose) {
        q.change = q.ltp - q.prevClose
        q.changePct = (q.change / q.prevClose) * 100
      }
      if (q.ltp && (!q.high || q.ltp > q.high)) q.high = q.ltp
      if (q.ltp && (!q.low || q.ltp < q.low)) q.low = q.ltp
      quoteMap[sym] = q
      prices[sym] = q.ltp

      const series = ticks[sym] ?? []
      const last = series[series.length - 1]
      if (!last || (last[1] !== q.ltp && now - last[0] > 900) || now - last[0] > 30000) {
        ticks[sym] = [...series.slice(-1499), [now, q.ltp]]
      }
      if (prev.ltp && (q.ltp !== prev.ltp || (patch.volume && patch.volume !== prev.volume))) {
        const qty = q.volume && prev.volume ? Math.max(0, q.volume - prev.volume) : q.lastQty
        const side: 1 | -1 | 0 = q.ltp > prev.ltp ? 1 : q.ltp < prev.ltp ? -1 : 0
        prints[sym] = [{ t: q.tradeTime || now, price: q.ltp, qty, side }, ...(prints[sym] ?? []).slice(0, 59)]
      }
    }
    set({
      quoteMap,
      ticks,
      prints,
      lastQuoteAt: now,
      feed: { ...state.feed, ticks: state.feed.ticks + updates.size, lastTickAt: now },
      ...deriveLists(quoteMap),
    })
    runMatching(prices)
    useAlertStore.getState().check(quoteMap)
  },

  refreshQuotes: async () => {
    await get().fetchQuotes(coreSymbols(get()))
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
    const prevOrders = new Map(get().orders.map((o: any) => [o.orderid, o.orderstatus]))
    const nextOrders = arr(orders)
    for (const o of nextOrders) {
      const was = prevOrders.get(o.orderid)
      if (was && was !== o.orderstatus && /complete|rejected|cancelled/i.test(o.orderstatus)) {
        toast({
          title: `Order ${String(o.orderstatus).toLowerCase()}: ${stripSeries(o.tradingsymbol)}`,
          body: `${o.transactiontype} ${o.quantity} @ ${o.averageprice || o.price || 'market'}${o.text ? ` · ${o.text}` : ''}`,
          tone: /complete/i.test(o.orderstatus) ? 'ok' : 'warn',
          href: '/orders',
        })
      }
    }
    set({
      holdings: arr(holdings),
      positions: arr(positions),
      orders: nextOrders,
      trades: arr(trades),
      rms: (rms.data as any)?.data || null,
      portfolioAt: Date.now(),
    })
  },

  refreshAll: async () => {
    const jwt = jwtFromSession()
    set({ loading: true })
    markAngelConnected(Boolean(jwt))
    try {
      const news = get().refreshNews()
      if (jwt) await get().refreshPortfolio()
      await Promise.all([get().refreshQuotes(), news])
      set({ loading: false })
    } catch (e) {
      set({ loading: false, lastError: e instanceof Error ? e.message : 'Could not load data. Try again.' })
    }
  },
}))

/** Re-derive the watchlist rows immediately when the active list changes. */
useWatchStore.subscribe(() => {
  useLiveStore.setState(deriveLists(useLiveStore.getState().quoteMap))
})
