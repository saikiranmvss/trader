import { decodeYahooTick, type YahooTick } from '../yahoo'
import type { StreamStatus } from './angelStream'

/** Yahoo Finance public price streamer (no login, NSE/BSE + world markets). */
export class YahooStream {
  private ws: WebSocket | null = null
  private want = new Set<string>()
  private sent = new Set<string>()
  private retry = 0
  private closedByUser = false
  private timer: ReturnType<typeof setTimeout> | null = null

  constructor(
    private onTick: (t: YahooTick) => void,
    private onStatus: (s: StreamStatus) => void,
  ) {}

  connect() {
    this.closedByUser = false
    this.onStatus(this.retry ? 'reconnecting' : 'connecting')
    const ws = new WebSocket('wss://streamer.finance.yahoo.com/?version=2')
    this.ws = ws
    ws.onopen = () => {
      this.retry = 0
      this.sent.clear()
      this.onStatus('live')
      this.flush()
    }
    ws.onmessage = (e) => {
      if (typeof e.data !== 'string') return
      let msg = e.data
      try {
        const j = JSON.parse(e.data)
        if (j?.type !== 'pricing' || typeof j.message !== 'string') return
        msg = j.message
      } catch {
        /* version 1 sends the raw base64 string */
      }
      const t = decodeYahooTick(msg)
      if (t) this.onTick(t)
    }
    ws.onclose = () => {
      this.ws = null
      if (this.closedByUser) return
      this.retry++
      this.onStatus('reconnecting')
      this.timer = setTimeout(() => this.connect(), Math.min(20000, 1000 * 2 ** this.retry))
    }
    ws.onerror = () => ws.close()
  }

  close() {
    this.closedByUser = true
    if (this.timer) clearTimeout(this.timer)
    this.ws?.close()
    this.ws = null
    this.onStatus('idle')
  }

  setSymbols(symbols: string[]) {
    this.want = new Set(symbols)
    this.flush()
  }

  get size() {
    return this.want.size
  }

  private flush() {
    const ws = this.ws
    if (!ws || ws.readyState !== 1) return
    const add = [...this.want].filter((s) => !this.sent.has(s))
    const drop = [...this.sent].filter((s) => !this.want.has(s))
    for (let i = 0; i < drop.length; i += 100) ws.send(JSON.stringify({ unsubscribe: drop.slice(i, i + 100) }))
    for (let i = 0; i < add.length; i += 100) ws.send(JSON.stringify({ subscribe: add.slice(i, i + 100) }))
    drop.forEach((s) => this.sent.delete(s))
    add.forEach((s) => this.sent.add(s))
  }
}
