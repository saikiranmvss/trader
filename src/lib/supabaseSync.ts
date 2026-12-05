import { supabase, supabaseConfigured } from './supabase'
import type { Density, Theme, TradeMode } from '@/store/appStore'

export type RiskPayload = {
  maxDailyLoss: number
  maxRiskPct: number
  maxPositions: number
  strictStopLoss: boolean
  killSwitch: boolean
}

export async function ensureSupabaseSession() {
  if (!supabaseConfigured || !supabase) return null
  const { data } = await supabase.auth.getSession()
  if (data.session) return data.session

  // Prefer anonymous if enabled; otherwise leave logged-out (local-only mode).
  const { data: anon, error } = await supabase.auth.signInAnonymously()
  if (error) {
    console.warn('Supabase anon auth unavailable:', error.message)
    return null
  }
  return anon.session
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
  const session = await ensureSupabaseSession()
  if (!session?.user) return { ok: false as const, reason: 'no_session' }

  const userId = session.user.id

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

  if (input.angelConnected) {
    await supabase.from('broker_sessions').upsert({
      user_id: userId,
      broker: 'angelone',
      client_code: input.clientCode ?? null,
      session_meta: { connected: true, mode: input.tradeMode },
      updated_at: new Date().toISOString(),
    })
  }

  if (settingsError || riskError) {
    return {
      ok: false as const,
      reason: settingsError?.message || riskError?.message || 'upsert_failed',
    }
  }
  return { ok: true as const, userId }
}

export async function loadSettingsFromSupabase() {
  if (!supabaseConfigured || !supabase) return null
  const session = await ensureSupabaseSession()
  if (!session?.user) return null
  const userId = session.user.id

  const [{ data: settings }, { data: risk }] = await Promise.all([
    supabase.from('user_settings').select('*').eq('user_id', userId).maybeSingle(),
    supabase.from('risk_limits').select('*').eq('user_id', userId).maybeSingle(),
  ])

  return { settings, risk, userId }
}

export async function pingSupabase() {
  if (!supabaseConfigured || !supabase) return { ok: false, detail: 'not configured' }
  try {
    const { error } = await supabase.from('macro_events').select('id').limit(1)
    // table may be empty; permission/config errors matter more
    if (error && !error.message.includes('0 rows')) {
      return { ok: false, detail: error.message }
    }
    return { ok: true, detail: 'reachable' }
  } catch (e) {
    return { ok: false, detail: e instanceof Error ? e.message : 'failed' }
  }
}
