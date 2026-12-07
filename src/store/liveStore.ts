import { create } from 'zustand'
import {
  apiCandles,
  apiGainersLosers,
  apiHoldings,
  apiNews,
  apiOrders,
  apiPositions,
  apiQuotes,
  apiRms,
  apiTrades,
} from '@/lib/api'
import { jwtFromSession, readAngelSession } from '@/lib/angel'
import { INSTRUMENTS, bySymbol, equityUniverse, indexUniverse } from '@/lib/instruments'
import type { NewsItem } from '@/types/market'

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
}

type LiveState = {
  loading: boolean
  lastError: string
  connected: boolean
  quotes: LiveQuote[]
  indices: LiveQuote[]
  positions: any[]
  holdings: any[]
  orders: any[]
  trades: any[]
  rms: any | null
  news: NewsItem[]
  gainers: any[]
  losers: any[]
  candles: number[][]
  candleSymbol: string
  refreshCandles: (symbol: string) => Promise<void>
  refreshAll: () => Promise<void>
  refreshQuotes: () => Promise<void>
  refreshNews: () => Promise<void>
}

function mapQuote(symbol: string, token: string, exchange: string, row: any): LiveQuote {
  const ltp = Number(row?.ltp ?? row?.lastPrice ?? 0)
  const prevClose = Number(row?.close ?? row?.previousClose ?? row?.prevClose ?? ltp)
  const change = ltp - prevClose
  const changePct = prevClose ? (change / prevClose) * 100 : 0
  return {
    symbol,
    token,
    exchange,
    ltp,
    change,
    changePct,
    bid: Number(row?.bidPrice ?? row?.bid ?? 0),
    ask: Number(row?.askPrice ?? row?.ask ?? 0),
    volume: Number(row?.tradeVolume ?? row?.volume ?? 0),
    open: Number(row?.open ?? 0),
    high: Number(row?.high ?? 0),
    low: Number(row?.low ?? 0),
    prevClose,
  }
}

export const useLiveStore = create<LiveState>((set, get) => ({
  loading: false,
  lastError: '',
  connected: Boolean(readAngelSession()?.jwtToken),
  quotes: [],
  indices: [],
  positions: [],
  holdings: [],
  orders: [],
  trades: [],
  rms: null,
  news: [],
  gainers: [],
  losers: [],
  candles: [],
  candleSymbol: 'RELIANCE',

  refreshCandles: async (symbol: string) => {
    set({ candleSymbol: symbol })
    const jwt = jwtFromSession()
    const ins = bySymbol(symbol)
    if (!jwt || !ins) {
      set({ candles: [] })
      return
    }
    const to = new Date()
    const from = new Date(to.getTime() - 6 * 60 * 60 * 1000)
    const fmt = (d: Date) =>
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`
    const c = await apiCandles(jwt, {
      exchange: ins.exchange,
      symboltoken: ins.token,
      interval: 'FIVE_MINUTE',
      fromdate: fmt(from),
      todate: fmt(to),
    })
    if (get().candleSymbol !== symbol) return
    set({ candles: Array.isArray((c.data as any)?.data) ? (c.data as any).data : [] })
  },

  refreshNews: async () => {
    const res = await apiNews()
    const rows = (res.data as any)?.data
    if (Array.isArray(rows)) set({ news: rows })
  },

  refreshQuotes: async () => {
    const jwt = jwtFromSession()
    if (!jwt) {
      set({ connected: false, lastError: 'Angel One is not connected.' })
      return
    }
    const nseTokens = INSTRUMENTS.filter((i) => i.exchange === 'NSE').map((i) => i.token)
    const bseTokens = INSTRUMENTS.filter((i) => i.exchange === 'BSE').map((i) => i.token)
    const res = await apiQuotes(jwt, {
      NSE: nseTokens,
      ...(bseTokens.length ? { BSE: bseTokens } : {}),
    })
    const raw = (res.data as any)?.data
    const fetched = Array.isArray(raw?.fetched)
      ? raw.fetched
      : Array.isArray(raw)
        ? raw
        : Array.isArray((res.data as any)?.fetched)
          ? (res.data as any).fetched
          : []
    if (!Array.isArray(fetched) || !fetched.length) {
      const message =
        (res.data as any)?.message ||
        (res.data as any)?.errorcode ||
        'No prices returned. Your Angel One session may have expired.'
      set({
        lastError: String(message),
        connected: !String(message).toLowerCase().includes('token'),
      })
      return
    }

    const byToken = new Map<string, any>()
    for (const row of fetched) {
      const token = String(row.symbolToken || row.symboltoken || row.token || '')
      if (token) byToken.set(token, row)
    }


    const quotes = equityUniverse()
      .map((ins) => {
        const row = byToken.get(ins.token)
        return row ? mapQuote(ins.symbol, ins.token, ins.exchange, row) : null
      })
      .filter(Boolean) as LiveQuote[]

    const indices = indexUniverse()
      .map((ins) => {
        const row = byToken.get(ins.token)
        return row ? mapQuote(ins.symbol, ins.token, ins.exchange, row) : null
      })
      .filter(Boolean) as LiveQuote[]

    set({ quotes, indices, connected: true, lastError: '' })
  },

  refreshAll: async () => {
    const jwt = jwtFromSession()
    set({ loading: true, connected: Boolean(jwt) })
    try {
      await get().refreshNews()
      if (!jwt) {
        set({ loading: false, lastError: 'Angel One is not connected.' })
        return
      }

      await get().refreshQuotes()

      const [holdings, positions, orders, trades, rms, gainers, losers] = await Promise.all([
        apiHoldings(jwt),
        apiPositions(jwt),
        apiOrders(jwt),
        apiTrades(jwt),
        apiRms(jwt),
        apiGainersLosers(jwt, 'PercPriceGainers'),
        apiGainersLosers(jwt, 'PercPriceLosers'),
      ])

      await get().refreshCandles(get().candleSymbol)

      set({
        holdings: Array.isArray((holdings.data as any)?.data) ? (holdings.data as any).data : [],
        positions: Array.isArray((positions.data as any)?.data) ? (positions.data as any).data : [],
        orders: Array.isArray((orders.data as any)?.data) ? (orders.data as any).data : [],
        trades: Array.isArray((trades.data as any)?.data) ? (trades.data as any).data : [],
        rms: (rms.data as any)?.data || null,
        gainers: Array.isArray((gainers.data as any)?.data) ? (gainers.data as any).data.slice(0, 5) : [],
        losers: Array.isArray((losers.data as any)?.data) ? (losers.data as any).data.slice(0, 5) : [],
        loading: false,
      })
    } catch (e) {
      set({
        loading: false,
        lastError: e instanceof Error ? e.message : 'Could not refresh data. Try again.',
      })
    }
  },
}))
