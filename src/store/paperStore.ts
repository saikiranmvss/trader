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
}

export type PaperPosition = {
  symbol: string
  netQty: number
  avgPrice: number
  realized: number
  buyQty: number
  sellQty: number
}

type PaperState = {
  startingCash: number
  fills: PaperFill[]
  addFill: (f: Omit<PaperFill, 'id' | 'time'>) => void
  reset: (cash?: number) => void
}

export const usePaperStore = create<PaperState>()(
  persist(
    (set, get) => ({
      startingCash: 1000000,
      fills: [],
      addFill: (f) =>
        set({
          fills: [...get().fills, { ...f, id: Math.random().toString(36).slice(2, 10), time: new Date().toISOString() }],
        }),
      reset: (cash) => set({ fills: [], startingCash: cash ?? get().startingCash }),
    }),
    { name: 'trader-paper' },
  ),
)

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
