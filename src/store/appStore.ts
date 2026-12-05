import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { quotes, type Quote } from '@/data/mock'

export type Density = 'beginner' | 'pro' | 'pit'
export type Theme = 'light' | 'dark'
export type TradeMode = 'paper' | 'live'

type RiskLimits = {
  maxDailyLoss: number
  maxRiskPct: number
  maxPositions: number
  strictStopLoss: boolean
  killSwitch: boolean
}

type AppState = {
  theme: Theme
  density: Density
  tradeMode: TradeMode
  onboarded: boolean
  selectedSymbol: string
  selectedNewsId: string
  commandOpen: boolean
  risk: RiskLimits
  angelConnected: boolean
  quotes: Quote[]
  setTheme: (t: Theme) => void
  toggleTheme: () => void
  setDensity: (d: Density) => void
  setTradeMode: (m: TradeMode) => void
  setOnboarded: (v: boolean) => void
  setSelectedSymbol: (s: string) => void
  setSelectedNewsId: (id: string) => void
  setCommandOpen: (v: boolean) => void
  setRisk: (partial: Partial<RiskLimits>) => void
  setAngelConnected: (v: boolean) => void
  bumpQuotes: () => void
}

function applyTheme(theme: Theme) {
  const root = document.documentElement
  root.classList.toggle('dark', theme === 'dark')
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      density: 'pit',
      tradeMode: 'paper',
      onboarded: false,
      selectedSymbol: 'RELIANCE',
      selectedNewsId: 'n1',
      commandOpen: false,
      risk: {
        maxDailyLoss: 10000,
        maxRiskPct: 1,
        maxPositions: 6,
        strictStopLoss: true,
        killSwitch: false,
      },
      angelConnected: false,
      quotes: quotes,
      setTheme: (theme) => {
        applyTheme(theme)
        set({ theme })
      },
      toggleTheme: () => {
        const theme = get().theme === 'dark' ? 'light' : 'dark'
        applyTheme(theme)
        set({ theme })
      },
      setDensity: (density) => set({ density }),
      setTradeMode: (tradeMode) => set({ tradeMode }),
      setOnboarded: (onboarded) => set({ onboarded }),
      setSelectedSymbol: (selectedSymbol) => set({ selectedSymbol }),
      setSelectedNewsId: (selectedNewsId) => set({ selectedNewsId }),
      setCommandOpen: (commandOpen) => set({ commandOpen }),
      setRisk: (partial) => set({ risk: { ...get().risk, ...partial } }),
      setAngelConnected: (angelConnected) => set({ angelConnected }),
      bumpQuotes: () =>
        set({
          quotes: get().quotes.map((q) => {
            const delta = (Math.random() - 0.48) * (q.ltp * 0.0008)
            const ltp = Math.max(1, q.ltp + delta)
            const change = ltp - q.prevClose
            const changePct = (change / q.prevClose) * 100
            return {
              ...q,
              ltp: Number(ltp.toFixed(2)),
              change: Number(change.toFixed(2)),
              changePct: Number(changePct.toFixed(2)),
              bid: Number((ltp - 0.25).toFixed(2)),
              ask: Number((ltp + 0.25).toFixed(2)),
            }
          }),
        }),
    }),
    {
      name: 'trader-app',
      partialize: (s) => ({
        theme: s.theme,
        density: s.density,
        tradeMode: s.tradeMode,
        onboarded: s.onboarded,
        risk: s.risk,
        angelConnected: s.angelConnected,
        selectedSymbol: s.selectedSymbol,
      }),
      onRehydrateStorage: () => (state) => {
        if (state?.theme) applyTheme(state.theme)
      },
    },
  ),
)
