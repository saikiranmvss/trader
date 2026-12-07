import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type JournalEntry = {
  id: string
  date: string
  symbol: string
  side: 'BUY' | 'SELL'
  qty: number
  entry: number
  stop: number
  target: number
  exit?: number
  exitDate?: string
  thesis: string
  tags: string[]
  mode: 'paper' | 'live'
  followedPlan?: boolean
  lesson?: string
}

type JournalState = {
  entries: JournalEntry[]
  add: (e: Omit<JournalEntry, 'id' | 'date'> & { date?: string }) => string
  update: (id: string, patch: Partial<JournalEntry>) => void
  remove: (id: string) => void
  replaceAll: (entries: JournalEntry[]) => void
}

export const useJournalStore = create<JournalState>()(
  persist(
    (set, get) => ({
      entries: [],
      add: (e) => {
        const id = Math.random().toString(36).slice(2, 10)
        set({ entries: [{ ...e, id, date: e.date ?? new Date().toISOString() }, ...get().entries] })
        return id
      },
      update: (id, patch) => set({ entries: get().entries.map((e) => (e.id === id ? { ...e, ...patch } : e)) }),
      remove: (id) => set({ entries: get().entries.filter((e) => e.id !== id) }),
      replaceAll: (entries) => set({ entries }),
    }),
    { name: 'trader-journal' },
  ),
)

export function entryPnl(e: JournalEntry) {
  if (e.exit === undefined) return null
  const dir = e.side === 'BUY' ? 1 : -1
  return (e.exit - e.entry) * e.qty * dir
}

export function entryR(e: JournalEntry) {
  const pnl = entryPnl(e)
  const risk = Math.abs(e.entry - e.stop) * e.qty
  if (pnl === null || !risk) return null
  return pnl / risk
}
