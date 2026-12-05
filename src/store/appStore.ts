import { create } from 'zustand'
import { persist } from 'zustand/middleware'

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
  mobileMenuOpen: boolean
  risk: RiskLimits
  angelConnected: boolean
  setTheme: (t: Theme) => void
  toggleTheme: () => void
  setDensity: (d: Density) => void
  setTradeMode: (m: TradeMode) => void
  setOnboarded: (v: boolean) => void
  setSelectedSymbol: (s: string) => void
  setSelectedNewsId: (id: string) => void
  setCommandOpen: (v: boolean) => void
  setMobileMenuOpen: (v: boolean) => void
  toggleMobileMenu: () => void
  setRisk: (partial: Partial<RiskLimits>) => void
  setAngelConnected: (v: boolean) => void
}


function applyTheme(theme: Theme) {
  document.documentElement.classList.toggle('dark', theme === 'dark')
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      theme: 'dark',
      density: 'pit',
      tradeMode: 'paper',
      onboarded: false,
      selectedSymbol: 'RELIANCE',
      selectedNewsId: '',
      commandOpen: false,
      mobileMenuOpen: false,
      risk: {
        maxDailyLoss: 10000,
        maxRiskPct: 1,
        maxPositions: 6,
        strictStopLoss: true,
        killSwitch: false,
      },
      angelConnected: false,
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
      setMobileMenuOpen: (mobileMenuOpen) => set({ mobileMenuOpen }),
      toggleMobileMenu: () => set({ mobileMenuOpen: !get().mobileMenuOpen }),
      setRisk: (partial) => set({ risk: { ...get().risk, ...partial } }),
      setAngelConnected: (angelConnected) => set({ angelConnected }),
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
