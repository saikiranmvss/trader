import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type PaperFill = {
  id: string
  time: string
  symbol: string
  side: 'BUY' | 'SELL'
  qty: number
  price: number
  product: string
  orderId?: string
}

export type PaperOrderType = 'MARKET' | 'LIMIT' | 'STOPLOSS_LIMIT' | 'STOPLOSS_MARKET'
export type PaperOrderStatus = 'OPEN' | 'TRIGGER_PENDING' | 'COMPLETE' | 'CANCELLED' | 'REJECTED'
export type PaperRole = 'ENTRY' | 'STOP' | 'TARGET' | 'EXIT'

export type PaperOrder = {
  id: string
  time: string
  symbol: string
  side: 'BUY' | 'SELL'
  qty: number
  type: PaperOrderType
  price: number
  trigger: number
  product: string
  status: PaperOrderStatus
  role: PaperRole
  /** Bracket levels applied once an entry fills. */
  stop?: number
  target?: number
  parentId?: string
  fillPrice?: number
  fillTime?: string
  note?: string
}

export type PaperPosition = {
  symbol: string
  netQty: number
  avgPrice: number
  realized: number
  buyQty: number
  sellQty: number
}

export type NewPaperOrder = Pick<PaperOrder, 'symbol' | 'side' | 'qty' | 'type' | 'price' | 'trigger' | 'product'> &
  Partial<Pick<PaperOrder, 'stop' | 'target' | 'role' | 'parentId' | 'note'>>

type PaperState = {
  startingCash: number
  fills: PaperFill[]
  orders: PaperOrder[]
  /** Places an order; fills immediately when marketable at `ltp`. Returns the stored order. */
  place: (o: NewPaperOrder, ltp: number) => PaperOrder
  cancel: (id: string) => void
  modify: (id: string, patch: Partial<Pick<PaperOrder, 'qty' | 'price' | 'trigger'>>) => void
  /** Checks open orders against live prices. Returns orders that filled. */
  match: (prices: Record<string, number>) => PaperOrder[]
  exitPosition: (symbol: string, ltp: number) => PaperOrder | null
  addFill: (f: Omit<PaperFill, 'id' | 'time'>) => void
  reset: (cash?: number) => void
}

const uid = () => Math.random().toString(36).slice(2, 10)
const isLive = (o: PaperOrder) => o.status === 'OPEN' || o.status === 'TRIGGER_PENDING'

/** Price at which an order fills now, or null if it shouldn't fill yet. */
function fillPriceFor(o: PaperOrder, ltp: number): number | null {
  if (!ltp) return null
  const buy = o.side === 'BUY'
  switch (o.type) {
    case 'MARKET':
      return ltp
    case 'LIMIT':
      return buy ? (ltp <= o.price ? ltp : null) : ltp >= o.price ? ltp : null
    case 'STOPLOSS_MARKET':
      return buy ? (ltp >= o.trigger ? ltp : null) : ltp <= o.trigger ? ltp : null
    case 'STOPLOSS_LIMIT': {
      const triggered = buy ? ltp >= o.trigger : ltp <= o.trigger
      if (!triggered) return null
      return buy ? (ltp <= o.price ? ltp : null) : ltp >= o.price ? ltp : null
    }
  }
}

export const usePaperStore = create<PaperState>()(
  persist(
    (set, get) => {
      /** Fills an order and wires up bracket children / OCO cancellation. */
      const complete = (orders: PaperOrder[], fills: PaperFill[], o: PaperOrder, price: number) => {
        const now = new Date().toISOString()
        o.status = 'COMPLETE'
        o.fillPrice = Math.round(price * 100) / 100
        o.fillTime = now
        fills.push({ id: uid(), time: now, symbol: o.symbol, side: o.side, qty: o.qty, price: o.fillPrice, product: o.product, orderId: o.id })
        const exitSide = o.side === 'BUY' ? 'SELL' : 'BUY'
        if (o.role === 'ENTRY') {
          if (o.stop)
            orders.push({
              id: uid(), time: now, symbol: o.symbol, side: exitSide, qty: o.qty, type: 'STOPLOSS_MARKET', price: 0,
              trigger: o.stop, product: o.product, status: 'TRIGGER_PENDING', role: 'STOP', parentId: o.id,
            })
          if (o.target)
            orders.push({
              id: uid(), time: now, symbol: o.symbol, side: exitSide, qty: o.qty, type: 'LIMIT', price: o.target,
              trigger: 0, product: o.product, status: 'OPEN', role: 'TARGET', parentId: o.id,
            })
        } else if ((o.role === 'STOP' || o.role === 'TARGET') && o.parentId) {
          for (const sib of orders) if (sib.parentId === o.parentId && sib.id !== o.id && isLive(sib)) sib.status = 'CANCELLED'
        }
      }

      return {
        startingCash: 1000000,
        fills: [],
        orders: [],

        place: (input, ltp) => {
          const orders = get().orders.map((x) => ({ ...x }))
          const fills = [...get().fills]
          const o: PaperOrder = {
            id: uid(),
            time: new Date().toISOString(),
            role: 'ENTRY',
            ...input,
            status: input.type.startsWith('STOPLOSS') ? 'TRIGGER_PENDING' : 'OPEN',
          }
          if (o.type === 'MARKET' && !ltp) o.status = 'REJECTED'
          orders.push(o)
          const px = o.status === 'REJECTED' ? null : fillPriceFor(o, ltp)
          if (px !== null) complete(orders, fills, o, px)
          set({ orders, fills })
          return o
        },

        cancel: (id) =>
          set({
            orders: get().orders.map((o) =>
              o.id === id && isLive(o) ? { ...o, status: 'CANCELLED' } : o.parentId === id && isLive(o) ? { ...o, status: 'CANCELLED' } : o,
            ),
          }),

        modify: (id, patch) => set({ orders: get().orders.map((o) => (o.id === id && isLive(o) ? { ...o, ...patch } : o)) }),

        match: (prices) => {
          const live = get().orders.filter(isLive)
          if (!live.length) return []
          const orders = get().orders.map((x) => ({ ...x }))
          const fills = [...get().fills]
          const done: PaperOrder[] = []
          for (const o of orders) {
            if (!isLive(o)) continue
            const px = fillPriceFor(o, prices[o.symbol] ?? 0)
            if (px === null) continue
            complete(orders, fills, o, px)
            done.push(o)
          }
          if (done.length) set({ orders, fills })
          return done
        },

        exitPosition: (symbol, ltp) => {
          const pos = paperPositions(get().fills).find((p) => p.symbol === symbol)
          if (!pos || !pos.netQty || !ltp) return null
          set({ orders: get().orders.map((o) => (o.symbol === symbol && isLive(o) ? { ...o, status: 'CANCELLED' } : o)) })
          return get().place(
            { symbol, side: pos.netQty > 0 ? 'SELL' : 'BUY', qty: Math.abs(pos.netQty), type: 'MARKET', price: 0, trigger: 0, product: 'INTRADAY', role: 'EXIT' },
            ltp,
          )
        },

        addFill: (f) => set({ fills: [...get().fills, { ...f, id: uid(), time: new Date().toISOString() }] }),
        reset: (cash) => set({ fills: [], orders: [], startingCash: cash ?? get().startingCash }),
      }
    },
    {
      name: 'trader-paper',
      version: 1,
      migrate: (state: any) => ({ ...state, orders: state?.orders ?? [] }),
    },
  ),
)

export const paperRoleLabel: Record<PaperRole, string> = { ENTRY: 'Entry', STOP: 'Stop-loss', TARGET: 'Target', EXIT: 'Exit' }

export function isPaperOrderLive(o: PaperOrder) {
  return isLive(o)
}

/** Average-cost position accounting; realized P&L books when a position reduces. */
export function paperPositions(fills: PaperFill[]): PaperPosition[] {
  const map = new Map<string, PaperPosition>()
  for (const f of fills) {
    const p = map.get(f.symbol) ?? { symbol: f.symbol, netQty: 0, avgPrice: 0, realized: 0, buyQty: 0, sellQty: 0 }
    const signed = f.side === 'BUY' ? f.qty : -f.qty
    if (f.side === 'BUY') p.buyQty += f.qty
    else p.sellQty += f.qty
    if (p.netQty === 0 || Math.sign(p.netQty) === Math.sign(signed)) {
      const total = Math.abs(p.netQty) + f.qty
      p.avgPrice = (p.avgPrice * Math.abs(p.netQty) + f.price * f.qty) / total
      p.netQty += signed
    } else {
      const closing = Math.min(Math.abs(p.netQty), f.qty)
      const dir = Math.sign(p.netQty)
      p.realized += (f.price - p.avgPrice) * closing * dir
      p.netQty += signed
      if (Math.abs(signed) > closing) p.avgPrice = f.price
      if (p.netQty === 0) p.avgPrice = 0
    }
    map.set(f.symbol, p)
  }
  return [...map.values()]
}
