import { supabase, supabaseConfigured } from './supabase'
import type { Density, Theme, TradeMode } from '@/store/appStore'
import { useAppStore } from '@/store/appStore'
import { useWatchStore, type Watchlist } from '@/store/watchStore'
import { useAlertStore, type PriceAlert } from '@/store/alertStore'
import { useJournalStore, type JournalEntry } from '@/store/journalStore'
import { usePaperStore, type PaperFill, type PaperOrder } from '@/store/paperStore'
import { readAngelSession } from './angel'

export type RiskPayload = {
  maxDailyLoss: number
  maxRiskPct: number
  maxPositions: number
  strictStopLoss: boolean
  killSwitch: boolean
}

type PaperPayload = {
  startingCash: number
  fills: PaperFill[]
  orders: PaperOrder[]
}

let hydrating = false
let syncTimer: ReturnType<typeof setTimeout> | null = null
let unsubs: Array<() => void> = []

export function isCloudHydrating() {
  return hydrating
}

/** Logged-in TRADER user only — no anonymous auth, no Angel tokens. */
export async function getAuthedUserId() {
  if (!supabaseConfigured || !supabase) return null
  const { data } = await supabase.auth.getSession()
  return data.session?.user?.id ?? null
}

export async function syncSettingsToSupabase(input: {
  theme: Theme
  density: Density
  tradeMode: TradeMode
  risk: RiskPayload
  angelConnected: boolean
  clientCode?: string
}) {
  if (!supabaseConfigured || !supabase) return { ok: false as const, reason: 'not_configured' }
  const userId = await getAuthedUserId()
  if (!userId) return { ok: false as const, reason: 'no_session' }

  const [{ error: settingsError }, { error: riskError }] = await Promise.all([
    supabase.from('user_settings').upsert({
      user_id: userId,
      theme: input.theme,
      density: input.density,
      trade_mode: input.tradeMode,
      updated_at: new Date().toISOString(),
    }),
    supabase.from('risk_limits').upsert({
      user_id: userId,
      max_daily_loss: input.risk.maxDailyLoss,
      max_risk_pct: input.risk.maxRiskPct,
      max_positions: input.risk.maxPositions,
      strict_stop_loss: input.risk.strictStopLoss,
      kill_switch: input.risk.killSwitch,
      updated_at: new Date().toISOString(),
    }),
  ])

  // Non-secret link only — never jwt / refresh / feed / PIN / TOTP.
  const code = input.clientCode || readAngelSession()?.clientCode || null
  await supabase.from('broker_sessions').upsert({
    user_id: userId,
    broker: 'angelone',
    client_code: code,
    session_meta: {
      linked: Boolean(input.angelConnected || code),
      mode: input.tradeMode,
      // Explicitly document that tokens are device-local only.
      tokens: 'device_local_only',
    },
    updated_at: new Date().toISOString(),
  })

  if (settingsError || riskError) {
    return {
      ok: false as const,
      reason: settingsError?.message || riskError?.message || 'upsert_failed',
    }
  }
  return { ok: true as const, userId }
}

export async function syncWorkspaceToSupabase() {
  if (!supabaseConfigured || !supabase || hydrating) return { ok: false as const, reason: 'skip' }
  const userId = await getAuthedUserId()
  if (!userId) return { ok: false as const, reason: 'no_session' }

  const app = useAppStore.getState()
  const watch = useWatchStore.getState()
  const paper = usePaperStore.getState()

  const settingsRes = await syncSettingsToSupabase({
    theme: app.theme,
    density: app.density,
    tradeMode: app.tradeMode,
    risk: app.risk,
    angelConnected: app.angelConnected,
  })
  if (!settingsRes.ok) return settingsRes

  const { error } = await supabase.from('user_data').upsert({
    user_id: userId,
    onboarded: app.onboarded,
    watchlists: watch.lists,
    active_watchlist_id: watch.activeId,
    alerts: useAlertStore.getState().alerts,
    journal: useJournalStore.getState().entries,
    paper: {
      startingCash: paper.startingCash,
      fills: paper.fills,
      orders: paper.orders,
    } satisfies PaperPayload,
    updated_at: new Date().toISOString(),
  })

  if (error) return { ok: false as const, reason: error.message }
  return { ok: true as const, userId }
}

function applyRemoteWorkspace(remote: {
  onboarded?: boolean
  watchlists?: Watchlist[]
  active_watchlist_id?: string | null
  alerts?: PriceAlert[]
  journal?: JournalEntry[]
  paper?: PaperPayload
}) {
  hydrating = true
  try {
    if (typeof remote.onboarded === 'boolean') useAppStore.getState().setOnboarded(remote.onboarded)

    if (Array.isArray(remote.watchlists) && remote.watchlists.length) {
      const activeId =
        remote.active_watchlist_id && remote.watchlists.some((l) => l.id === remote.active_watchlist_id)
          ? remote.active_watchlist_id
          : remote.watchlists[0].id
      useWatchStore.setState({ lists: remote.watchlists, activeId })
    }

    if (Array.isArray(remote.alerts)) useAlertStore.setState({ alerts: remote.alerts })

    if (Array.isArray(remote.journal)) useJournalStore.getState().replaceAll(remote.journal)

    if (remote.paper && typeof remote.paper === 'object') {
      usePaperStore.setState({
        startingCash: Number(remote.paper.startingCash) || 1_000_000,
        fills: Array.isArray(remote.paper.fills) ? remote.paper.fills : [],
        orders: Array.isArray(remote.paper.orders) ? remote.paper.orders : [],
      })
    }
  } finally {
    // Allow subscriptions to settle before pushes.
    setTimeout(() => {
      hydrating = false
    }, 400)
  }
}

export async function loadSettingsFromSupabase() {
  if (!supabaseConfigured || !supabase) return null
  const userId = await getAuthedUserId()
  if (!userId) return null

  const [{ data: settings }, { data: risk }, { data: workspace }] = await Promise.all([
    supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('risk_limits').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('user_data').select('*').eq('user_id', userId).maybeSingle(),
  ])

  return { settings, risk, workspace, userId }
}

/** Pull cloud → local. If cloud empty and this device has data, push once. */
export async function hydrateFromCloud() {
  if (!supabaseConfigured || !supabase) return { ok: false as const, reason: 'not_configured' }
  const remote = await loadSettingsFromSupabase()
  if (!remote?.userId) return { ok: false as const, reason: 'no_session' }

  hydrating = true
  try {
    if (remote.settings?.theme === 'light' || remote.settings?.theme === 'dark') {
      useAppStore.getState().setTheme(remote.settings.theme)
    }
    if (
      remote.settings?.density === 'beginner' ||
      remote.settings?.density === 'pro' ||
      remote.settings?.density === 'pit'
    ) {
      useAppStore.getState().setDensity(remote.settings.density)
    }
    if (remote.settings?.trade_mode === 'paper' || remote.settings?.trade_mode === 'live') {
      useAppStore.getState().setTradeMode(remote.settings.trade_mode)
    }
    if (remote.risk) {
      useAppStore.getState().setRisk({
        maxDailyLoss: Number(remote.risk.max_daily_loss),
        maxRiskPct: Number(remote.risk.max_risk_pct),
        maxPositions: Number(remote.risk.max_positions),
        strictStopLoss: Boolean(remote.risk.strict_stop_loss),
        killSwitch: Boolean(remote.risk.kill_switch),
      })
    }
  } finally {
    hydrating = false
  }

  const ws = remote.workspace
  const cloudHasWorkspace =
    ws &&
    ((Array.isArray(ws.watchlists) && ws.watchlists.length > 0) ||
      (Array.isArray(ws.alerts) && ws.alerts.length > 0) ||
      (Array.isArray(ws.journal) && ws.journal.length > 0) ||
      (ws.paper && Array.isArray(ws.paper.fills) && ws.paper.fills.length > 0) ||
      ws.onboarded === true)

  if (cloudHasWorkspace && ws) {
    applyRemoteWorkspace(ws)
    return { ok: true as const, userId: remote.userId, action: 'loaded' as const }
  }

  // First device / empty cloud — upload local workspace (still no Angel tokens).
  const pushed = await syncWorkspaceToSupabase()
  return {
    ok: pushed.ok,
    userId: remote.userId,
    action: 'seeded' as const,
    reason: 'reason' in pushed ? pushed.reason : undefined,
  }
}

export function scheduleWorkspaceSync(delayMs = 1200) {
  if (hydrating || !supabaseConfigured) return
  if (syncTimer) clearTimeout(syncTimer)
  syncTimer = setTimeout(() => {
    void syncWorkspaceToSupabase()
  }, delayMs)
}

export function startWorkspaceAutoSync() {
  stopWorkspaceAutoSync()
  if (!supabaseConfigured) return
  const kick = () => scheduleWorkspaceSync()
  unsubs = [
    useAppStore.subscribe(kick),
    useWatchStore.subscribe(kick),
    useAlertStore.subscribe(kick),
    useJournalStore.subscribe(kick),
    usePaperStore.subscribe(kick),
  ]
}

export function stopWorkspaceAutoSync() {
  if (syncTimer) clearTimeout(syncTimer)
  syncTimer = null
  for (const u of unsubs) u()
  unsubs = []
}

export async function pingSupabase() {
  if (!supabaseConfigured || !supabase) return { ok: false, detail: 'not configured' }
  try {
    const userId = await getAuthedUserId()
    if (!userId) return { ok: false, detail: 'sign in required' }
    const { error } = await supabase.from('user_settings').select('user_id').eq('user_id', userId).limit(1)
    if (error) return { ok: false, detail: error.message }
    return { ok: true, detail: 'reachable' }
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : 'failed' }
  }
}
