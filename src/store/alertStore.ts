import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { toast } from './toastStore'

export type AlertCondition = 'above' | 'below' | 'pct_up' | 'pct_down'

export type PriceAlert = {
  id: string
  symbol: string
  condition: AlertCondition
  value: number
  note: string
  createdAt: string
  triggeredAt?: string
  triggeredPrice?: number
  /** Set when the user opens the alert inbox / alerts page for this trigger. */
  seenAt?: string
  active: boolean
}

export const conditionLabels: Record<AlertCondition, string> = {
  above: 'Price rises above',
  below: 'Price falls below',
  pct_up: 'Day change above +%',
  pct_down: 'Day change below −%',
}

type AlertState = {
  alerts: PriceAlert[]
  inboxOpen: boolean
  setInboxOpen: (v: boolean) => void
  add: (a: Omit<PriceAlert, 'id' | 'createdAt' | 'active'>) => void
  remove: (id: string) => void
  toggle: (id: string) => void
  clearTriggered: () => void
  markSeen: (id: string) => void
  markAllSeen: () => void
  check: (quotes: Record<string, { ltp: number; changePct: number }>) => void
}

function notify(title: string, body: string) {
  try {
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(title, { body, icon: '/favicon.svg' })
    }
  } catch {
    /* notifications unsupported */
  }
}

export const useAlertStore = create<AlertState>()(
  persist(
    (set, get) => ({
      alerts: [],
      inboxOpen: false,
      setInboxOpen: (inboxOpen) => set({ inboxOpen }),
      add: (a) =>
        set({
          alerts: [
            { ...a, id: Math.random().toString(36).slice(2, 10), createdAt: new Date().toISOString(), active: true },
            ...get().alerts,
          ],
        }),
      remove: (id) => set({ alerts: get().alerts.filter((a) => a.id !== id) }),
      toggle: (id) =>
        set({
          alerts: get().alerts.map((a) =>
            a.id === id ? { ...a, active: !a.active, triggeredAt: a.active ? a.triggeredAt : undefined } : a,
          ),
        }),
      clearTriggered: () => set({ alerts: get().alerts.filter((a) => !a.triggeredAt) }),
      markSeen: (id) =>
        set({
          alerts: get().alerts.map((a) => (a.id === id && a.triggeredAt && !a.seenAt ? { ...a, seenAt: new Date().toISOString() } : a)),
        }),
      markAllSeen: () => {
        const now = new Date().toISOString()
        set({
          alerts: get().alerts.map((a) => (a.triggeredAt && !a.seenAt ? { ...a, seenAt: now } : a)),
        })
      },
      check: (quotes) => {
        let changed = false
        const next = get().alerts.map((a) => {
          if (!a.active) return a
          const q = quotes[a.symbol]
          if (!q || !q.ltp) return a
          const hit =
            (a.condition === 'above' && q.ltp >= a.value) ||
            (a.condition === 'below' && q.ltp <= a.value) ||
            (a.condition === 'pct_up' && q.changePct >= a.value) ||
            (a.condition === 'pct_down' && q.changePct <= -Math.abs(a.value))
          if (!hit) return a
          changed = true
          const title = `${a.symbol} alert`
          const body = `${conditionLabels[a.condition]} ${a.condition.startsWith('pct') ? `${a.value}%` : `₹${a.value}`}. Now ₹${q.ltp.toFixed(2)}.`
          toast({ title, body, tone: 'warn', href: `/stock/${encodeURIComponent(a.symbol)}` })
          notify(title, body)
          return { ...a, active: false, triggeredAt: new Date().toISOString(), triggeredPrice: q.ltp }
        })
        if (changed) set({ alerts: next })
      },
    }),
    {
      name: 'trader-alerts',
      partialize: (s) => ({ alerts: s.alerts }),
    },
  ),
)

export function unreadAlertCount(alerts: PriceAlert[]) {
  return alerts.filter((a) => a.triggeredAt && !a.seenAt).length
}
