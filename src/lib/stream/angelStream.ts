/**
 * Angel One SmartStream (WebSocket 2.0) client.
 * Binary little-endian packets; prices arrive in paise.
 */
export type AngelTick = {
  mode: number
  exchangeType: number
  token: string
  exchangeTime: number
  ltp: number
  lastQty?: number
  avgPrice?: number
  volume?: number
  totBuy?: number
  totSell?: number
  open?: number
  high?: number
  low?: number
  close?: number
  lastTradeTime?: number
  oi?: number
  depth?: { buy: Level[]; sell: Level[] }
  upperCircuit?: number
  lowerCircuit?: number
  high52?: number
  low52?: number
}
type Level = { price: number; quantity: number; orders: number }

export const EXCHANGE_TYPE: Record<string, number> = { NSE: 1, NFO: 2, BSE: 3, BFO: 4, MCX: 5, NCDEX: 7, CDS: 13 }

const URL_BASE = 'wss://smartapisocket.angelone.in/smart-stream'

function i64(dv: DataView, o: number) {
  return Number(dv.getBigInt64(o, true))
}

export function parseAngelPacket(buf: ArrayBuffer): AngelTick | null {
  if (buf.byteLength < 51) return null
  const dv = new DataView(buf)
  const mode = dv.getUint8(0)
  const exchangeType = dv.getUint8(1)
  let token = ''
  for (let k = 2; k < 27; k++) {
    const c = dv.getUint8(k)
    if (!c) break
    token += String.fromCharCode(c)
  }
  const div = exchangeType === 13 ? 1e7 : 100
  const tick: AngelTick = { mode, exchangeType, token, exchangeTime: i64(dv, 35), ltp: i64(dv, 43) / div }
  if (mode >= 2 && buf.byteLength >= 123) {
    tick.lastQty = i64(dv, 51)
    tick.avgPrice = i64(dv, 59) / div
    tick.volume = i64(dv, 67)
    tick.totBuy = dv.getFloat64(75, true)
    tick.totSell = dv.getFloat64(83, true)
    tick.open = i64(dv, 91) / div
    tick.high = i64(dv, 99) / div
    tick.low = i64(dv, 107) / div
    tick.close = i64(dv, 115) / div
  }
  if (mode === 3 && buf.byteLength >= 379) {
    tick.lastTradeTime = i64(dv, 123)
    tick.oi = i64(dv, 131)
    const buy: Level[] = []
    const sell: Level[] = []
    for (let k = 0; k < 10; k++) {
      const o = 147 + k * 20
      const lvl = { quantity: i64(dv, o + 2), price: i64(dv, o + 10) / div, orders: dv.getInt16(o + 18, true) }
      ;(dv.getInt16(o, true) === 1 ? buy : sell).push(lvl)
    }
    tick.depth = { buy, sell }
    tick.upperCircuit = i64(dv, 347) / div
    tick.lowerCircuit = i64(dv, 355) / div
    tick.high52 = i64(dv, 363) / div
    tick.low52 = i64(dv, 371) / div
  }
  return tick
}

export type StreamStatus = 'idle' | 'connecting' | 'live' | 'reconnecting' | 'failed'

type Sub = { exchangeType: number; token: string; mode: number }

export class AngelStream {
  private ws: WebSocket | null = null
  private subs = new Map<string, Sub>()
  private sent = new Map<string, number>()
  private heartbeat: ReturnType<typeof setInterval> | null = null
  private retry = 0
  private closedByUser = false
  private timer: ReturnType<typeof setTimeout> | null = null
  failures = 0

  constructor(
    private auth: { clientCode: string; feedToken: string; apiKey: string },
    private onTick: (t: AngelTick) => void,
    private onStatus: (s: StreamStatus, detail?: string) => void,
  ) {}

  connect() {
    this.closedByUser = false
    this.onStatus(this.retry ? 'reconnecting' : 'connecting')
    const q = new URLSearchParams({
      clientCode: this.auth.clientCode,
      feedToken: this.auth.feedToken,
      apiKey: this.auth.apiKey,
    })
    const ws = new WebSocket(`${URL_BASE}?${q}`)
    ws.binaryType = 'arraybuffer'
    this.ws = ws
    let opened = false
    ws.onopen = () => {
      opened = true
      this.retry = 0
      this.failures = 0
      this.sent.clear()
      this.onStatus('live')
      this.flush()
      this.heartbeat = setInterval(() => ws.readyState === 1 && ws.send('ping'), 25000)
    }
    ws.onmessage = (e) => {
      if (typeof e.data === 'string') {
        if (e.data !== 'pong' && /error/i.test(e.data)) this.onStatus('live', e.data.slice(0, 160))
        return
      }
      const t = parseAngelPacket(e.data as ArrayBuffer)
      if (t && t.ltp > 0) this.onTick(t)
    }
    ws.onclose = () => {
      if (this.heartbeat) clearInterval(this.heartbeat)
      this.heartbeat = null
      this.ws = null
      if (this.closedByUser) return
      if (!opened) this.failures++
      if (this.failures >= 3) {
        this.onStatus('failed', 'Angel One live feed refused the connection.')
        return
      }
      this.retry++
      this.onStatus('reconnecting')
      this.timer = setTimeout(() => this.connect(), Math.min(15000, 800 * 2 ** this.retry))
    }
    ws.onerror = () => ws.close()
  }

  close() {
    this.closedByUser = true
    if (this.timer) clearTimeout(this.timer)
    if (this.heartbeat) clearInterval(this.heartbeat)
    this.ws?.close()
    this.ws = null
    this.onStatus('idle')
  }

  /** Replace the full subscription set; only the difference is sent. */
  setSubscriptions(next: Sub[]) {
    this.subs = new Map(next.map((s) => [`${s.exchangeType}:${s.token}`, s]))
    this.flush()
  }

  get size() {
    return this.subs.size
  }

  private send(action: 0 | 1, mode: number, items: Sub[]) {
    if (!items.length || !this.ws || this.ws.readyState !== 1) return
    for (let i = 0; i < items.length; i += 500) {
      const byEx = new Map<number, string[]>()
      for (const s of items.slice(i, i + 500)) byEx.set(s.exchangeType, [...(byEx.get(s.exchangeType) ?? []), s.token])
      this.ws.send(
        JSON.stringify({
          correlationID: `trader${Date.now() % 1e10}`.slice(0, 10),
          action,
          params: {
            mode,
            tokenList: [...byEx.entries()].map(([exchangeType, tokens]) => ({ exchangeType, tokens })),
          },
        }),
      )
    }
  }

  private flush() {
    if (!this.ws || this.ws.readyState !== 1) return
    const add = new Map<number, Sub[]>()
    const drop = new Map<number, Sub[]>()
    for (const [k, s] of this.subs) {
      const was = this.sent.get(k)
      if (was === s.mode) continue
      if (was) drop.set(was, [...(drop.get(was) ?? []), { ...s, mode: was }])
      add.set(s.mode, [...(add.get(s.mode) ?? []), s])
    }
    for (const [k, mode] of this.sent) {
      if (!this.subs.has(k)) {
        const [ex, token] = k.split(':')
        drop.set(mode, [...(drop.get(mode) ?? []), { exchangeType: Number(ex), token, mode }])
      }
    }
    for (const [mode, items] of drop) {
      this.send(0, mode, items)
      for (const s of items) this.sent.delete(`${s.exchangeType}:${s.token}`)
    }
    for (const [mode, items] of add) {
      this.send(1, mode, items)
      for (const s of items) this.sent.set(`${s.exchangeType}:${s.token}`, mode)
    }
  }
}
