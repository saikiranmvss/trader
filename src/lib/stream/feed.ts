import { getAngelApiKey, readAngelSession } from '../angel'
import { bySymbol } from '../instruments'
import { marketSession } from '../format'
import { fromYahoo, isGlobal, toYahoo } from '../yahoo'
import { coreSymbols, useLiveStore, type LiveQuote } from '@/store/liveStore'
import { useAlertStore } from '@/store/alertStore'
import { useAppStore } from '@/store/appStore'
import { usePaperStore } from '@/store/paperStore'
import { useWatchStore } from '@/store/watchStore'
import { AngelStream, EXCHANGE_TYPE, type AngelTick, type StreamStatus } from './angelStream'
import { YahooStream } from './yahooStream'

const MAX_ANGEL = 1000
const FLUSH_MS = 250

const interest = new Map<string, number>()
let angel: AngelStream | null = null
let angelFailed = false
let yahoo: YahooStream | null = null
let tokenToSymbol = new Map<string, string>()
let pending = new Map<string, Partial<LiveQuote>>()
let flushTimer: ReturnType<typeof setTimeout> | null = null
let syncTimer: ReturnType<typeof setTimeout> | null = null
let started = false

function queue(sym: string, patch: Partial<LiveQuote>) {
  pending.set(sym, { ...pending.get(sym), ...patch })
  if (!flushTimer) {
    flushTimer = setTimeout(() => {
      flushTimer = null
      const batch = pending
      pending = new Map()
      useLiveStore.getState().applyTicks(batch)
    }, FLUSH_MS)
  }
}

function onAngelTick(t: AngelTick) {
  const sym = tokenToSymbol.get(`${t.exchangeType}:${t.token}`)
  if (!sym) return
  const p: Partial<LiveQuote> = { ltp: t.ltp, tradeTime: t.exchangeTime || Date.now(), source: 'angel' }
  if (t.mode >= 2) {
    if (t.open) p.open = t.open
    if (t.high) p.high = t.high
    if (t.low) p.low = t.low
    if (t.close) p.prevClose = t.close
    if (t.volume) p.volume = t.volume
    if (t.avgPrice) p.avgPrice = t.avgPrice
    if (t.totBuy !== undefined) p.totBuy = t.totBuy
    if (t.totSell !== undefined) p.totSell = t.totSell
    if (t.lastQty) p.lastQty = t.lastQty
  }
  if (t.depth) {
    const buy = t.depth.buy.filter((l) => l.price > 0)
    const sell = t.depth.sell.filter((l) => l.price > 0)
    p.depth = { buy, sell }
    p.bid = buy[0]?.price ?? 0
    p.ask = sell[0]?.price ?? 0
  }
  if (t.upperCircuit) p.upperCircuit = t.upperCircuit
  if (t.lowerCircuit) p.lowerCircuit = t.lowerCircuit
  if (t.high52) p.high52 = t.high52
  if (t.low52) p.low52 = t.low52
  queue(sym, p)
}

function onYahooTick(t: { id: string; price: number; time: number; change: number; dayHigh: number; dayLow: number; dayVolume: number; open: number }) {
  const sym = fromYahoo(t.id)
  const q = useLiveStore.getState().quoteMap[sym]
  if (q?.source === 'angel' && angelLive()) return
  const r = (x: number) => Math.round(x * 100) / 100
  const p: Partial<LiveQuote> = { ltp: r(t.price), tradeTime: t.time || Date.now(), source: 'yahoo' }
  if (t.change) p.prevClose = r(t.price - t.change)
  if (t.dayHigh) p.high = r(t.dayHigh)
  if (t.dayLow) p.low = r(t.dayLow)
  if (t.dayVolume) p.volume = t.dayVolume
  if (t.open) p.open = r(t.open)
  queue(sym, p)
}

function angelLive() {
  return Boolean(angel) && !angelFailed
}

function setStatus(which: 'angel' | 'yahoo', status: StreamStatus, detail = '') {
  const live = useLiveStore.getState()
  if (which === 'yahoo') {
    live.setFeed({ yahooStatus: status, ...(angelLive() ? {} : { source: 'yahoo', status, detail }) })
    return
  }
  if (status === 'failed') {
    angelFailed = true
    angel?.close()
    angel = null
    live.setFeed({ source: 'yahoo', status: live.feed.yahooStatus, detail })
    scheduleSync()
    return
  }
  live.setFeed({ source: 'angel', status, detail })
}

function desired() {
  const set = new Set(coreSymbols(useLiveStore.getState()))
  for (const s of interest.keys()) set.add(s)
  return [...set]
}

async function sync() {
  const all = desired()
  const live = useLiveStore.getState()
  const missing = all.filter((s) => !live.quoteMap[s]?.ltp)
  if (missing.length) void live.fetchQuotes(missing)

  const session = readAngelSession()
  const apiKey = getAngelApiKey()
  const useAngel = Boolean(session?.feedToken && session.clientCode && apiKey) && !angelFailed
  if (useAngel && !angel) {
    angel = new AngelStream(
      { clientCode: session!.clientCode, feedToken: session!.feedToken!, apiKey },
      onAngelTick,
      (s, d) => setStatus('angel', s, d),
    )
    angel.connect()
  } else if (!useAngel && angel) {
    angel.close()
    angel = null
  }

  const ySyms = new Set<string>()
  if (angel) {
    const subs: { exchangeType: number; token: string; mode: number }[] = []
    tokenToSymbol = new Map()
    // Full depth (SnapQuote) only for what the user is focused on; everything else streams in Quote mode.
    const focus = new Set<string>([useAppStore.getState().selectedSymbol])
    for (const p of live.positions) focus.add(String(p.tradingsymbol ?? '').replace(/-(EQ|BE)$/, ''))
    for (const o of usePaperStore.getState().orders) focus.add(o.symbol)
    let snapCount = 0
    for (const s of all) {
      if (isGlobal(s)) {
        ySyms.add(s)
        continue
      }
      const ins = bySymbol(s)
      const ex = ins ? EXCHANGE_TYPE[ins.exchange] : 0
      if (!ins || !ex) continue
      if (subs.length >= MAX_ANGEL) {
        const y = toYahoo(s)
        if (y) ySyms.add(y)
        continue
      }
      const snap = ins.kind === 'E' && focus.has(s) && snapCount < 50
      if (snap) snapCount++
      subs.push({ exchangeType: ex, token: ins.token, mode: snap ? 3 : 2 })
      tokenToSymbol.set(`${ex}:${ins.token}`, s)
    }
    angel.setSubscriptions(subs)
  } else {
    for (const s of all) {
      const y = toYahoo(s)
      if (y) ySyms.add(y)
    }
  }

  if (!yahoo && ySyms.size) {
    yahoo = new YahooStream(onYahooTick, (s) => setStatus('yahoo', s))
    yahoo.connect()
  }
  yahoo?.setSymbols([...ySyms])
  useLiveStore.getState().setFeed({
    symbols: (angel?.size ?? 0) + ySyms.size,
    ...(angel ? {} : { source: 'yahoo' as const }),
  })
}

export function scheduleSync(delay = 200) {
  if (syncTimer) clearTimeout(syncTimer)
  syncTimer = setTimeout(() => {
    syncTimer = null
    void sync()
  }, delay)
}

/** Ask the feed to stream these symbols while the caller is mounted. */
export function watchSymbols(symbols: string[]) {
  for (const s of symbols) interest.set(s, (interest.get(s) ?? 0) + 1)
  scheduleSync()
  return () => {
    for (const s of symbols) {
      const c = (interest.get(s) ?? 1) - 1
      if (c <= 0) interest.delete(s)
      else interest.set(s, c)
    }
    scheduleSync(1500)
  }
}

/** Reconnect after login/logout so the right source is used. */
export function restartFeed() {
  angel?.close()
  angel = null
  angelFailed = false
  scheduleSync(0)
}

export function startFeed() {
  if (started) return
  started = true
  scheduleSync(0)
  useWatchStore.subscribe(() => scheduleSync())
  useAlertStore.subscribe(() => scheduleSync())
  usePaperStore.subscribe(() => scheduleSync(600))
  useAppStore.subscribe((s, p) => s.selectedSymbol !== p.selectedSymbol && scheduleSync())
  useLiveStore.subscribe((s, p) => (s.positions !== p.positions || s.holdings !== p.holdings) && scheduleSync())
  // Safety net: if the market is open but nothing has streamed for a while, take a snapshot.
  setInterval(() => {
    if (document.visibilityState !== 'visible') return
    const { feed } = useLiveStore.getState()
    const quiet = Date.now() - feed.lastTickAt > 20000
    if (marketSession().open && quiet) void useLiveStore.getState().fetchQuotes(desired())
  }, 15000)
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') void useLiveStore.getState().fetchQuotes(desired())
  })
}
