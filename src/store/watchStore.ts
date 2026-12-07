import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Watchlist = { id: string; name: string; symbols: string[] }

type WatchState = {
  lists: Watchlist[]
  activeId: string
  setActive: (id: string) => void
  createList: (name: string) => string
  renameList: (id: string, name: string) => void
  deleteList: (id: string) => void
  add: (symbol: string, listId?: string) => void
  remove: (symbol: string, listId?: string) => void
  move: (symbol: string, dir: -1 | 1, listId?: string) => void
  has: (symbol: string) => boolean
  allSymbols: () => string[]
}

const uid = () => Math.random().toString(36).slice(2, 10)

const DEFAULT: Watchlist[] = [
  {
    id: 'core',
    name: 'My watchlist',
    symbols: ['RELIANCE', 'HDFCBANK', 'ICICIBANK', 'INFY', 'TCS', 'SBIN', 'BHARTIARTL', 'ITC', 'LT', 'AXISBANK'],
  },
  { id: 'banks', name: 'Banks', symbols: ['HDFCBANK', 'ICICIBANK', 'SBIN', 'AXISBANK', 'KOTAKBANK'] },
]

export const useWatchStore = create<WatchState>()(
  persist(
    (set, get) => ({
      lists: DEFAULT,
      activeId: 'core',
      setActive: (activeId) => set({ activeId }),
      createList: (name) => {
        const id = uid()
        set({ lists: [...get().lists, { id, name: name.trim() || 'New list', symbols: [] }], activeId: id })
        return id
      },
      renameList: (id, name) =>
        set({ lists: get().lists.map((l) => (l.id === id ? { ...l, name: name.trim() || l.name } : l)) }),
      deleteList: (id) => {
        const lists = get().lists.filter((l) => l.id !== id)
        const safe = lists.length ? lists : [{ id: uid(), name: 'My watchlist', symbols: [] }]
        set({ lists: safe, activeId: safe[0].id })
      },
      add: (symbol, listId) => {
        const id = listId ?? get().activeId
        set({
          lists: get().lists.map((l) =>
            l.id === id && !l.symbols.includes(symbol) ? { ...l, symbols: [...l.symbols, symbol] } : l,
          ),
        })
      },
      remove: (symbol, listId) => {
        const id = listId ?? get().activeId
        set({ lists: get().lists.map((l) => (l.id === id ? { ...l, symbols: l.symbols.filter((s) => s !== symbol) } : l)) })
      },
      move: (symbol, dir, listId) => {
        const id = listId ?? get().activeId
        set({
          lists: get().lists.map((l) => {
            if (l.id !== id) return l
            const i = l.symbols.indexOf(symbol)
            const j = i + dir
            if (i < 0 || j < 0 || j >= l.symbols.length) return l
            const symbols = [...l.symbols]
            ;[symbols[i], symbols[j]] = [symbols[j], symbols[i]]
            return { ...l, symbols }
          }),
        })
      },
      has: (symbol) => get().lists.some((l) => l.symbols.includes(symbol)),
      allSymbols: () => [...new Set(get().lists.flatMap((l) => l.symbols))],
    }),
    { name: 'trader-watchlists' },
  ),
)
