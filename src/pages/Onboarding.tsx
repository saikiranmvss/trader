import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Chip, Segmented } from '@/components/ui'
import { getAngelApiKey, saveAngelSession } from '@/lib/angel'
import { apiLoginAngel, apiProfile } from '@/lib/api'
import { syncSettingsToSupabase } from '@/lib/supabaseSync'
import { useLiveStore } from '@/store/liveStore'
import { useAppStore, type Density } from '@/store/appStore'

export function Onboarding() {
  const navigate = useNavigate()
  const refreshAll = useLiveStore((s) => s.refreshAll)
  const {
    density,
    setDensity,
    tradeMode,
    setTradeMode,
    risk,
    setRisk,
    setAngelConnected,
    setOnboarded,
    theme,
    setTheme,
  } = useAppStore()

  const [apiKey, setApiKey] = useState('')
  const [clientCode, setClientCode] = useState('')
  const [password, setPassword] = useState('')
  const [totp, setTotp] = useState('')
  const [connected, setConnected] = useState(false)
  const [busy, setBusy] = useState(false)
  const [status, setStatus] = useState('')

  useEffect(() => {
    const fromEnv = getAngelApiKey()
    if (fromEnv) setApiKey(fromEnv)
  }, [])

  const canEnter =
    connected &&
    risk.maxDailyLoss > 0 &&
    risk.maxRiskPct > 0 &&
    risk.maxPositions > 0

  async function connectAngel() {
    setBusy(true)
    setStatus('Logging into Angel One…')
    const res = await apiLoginAngel({
      apiKey,
      clientCode,
      password,
      totp,
    })
    const payload = res.data as any
    if (!payload?.status || !payload?.data?.jwtToken) {
      setBusy(false)
      setStatus(payload?.message || payload?.errorcode || 'Login failed — check client code, PIN, TOTP, API key, IP whitelist')
      return
    }

    const jwt = payload.data.jwtToken
    let name = clientCode
    try {
      const profile = await apiProfile(jwt)
      name = (profile.data as any)?.data?.name || clientCode
    } catch {
      /* profile optional */
    }

    saveAngelSession({
      jwtToken: jwt,
      refreshToken: payload.data.refreshToken,
      feedToken: payload.data.feedToken,
      clientCode,
      connectedAt: new Date().toISOString(),
      profileName: name,
    })
    setConnected(true)
    setAngelConnected(true)
    setBusy(false)
    setStatus(`Live session OK · ${name}`)
    await refreshAll()

  }

  async function enterPlatform() {
    setBusy(true)
    const sync = await syncSettingsToSupabase({
      theme,
      density,
      tradeMode,
      risk,
      angelConnected: true,
      clientCode,
    })
    setBusy(false)
    setStatus(sync.ok ? 'Synced to Supabase' : `Local session ready (${sync.reason})`)
    setOnboarded(true)
    navigate('/markets')
  }

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="card overflow-hidden p-5 sm:p-7">
        <div className="flex flex-wrap items-center gap-2">
          <span className="brand-mark inline-flex h-10 w-10 items-center justify-center rounded-2xl text-xs font-bold text-white">
            TR
          </span>
          <Chip tone="accent">Live setup</Chip>
        </div>
        <h1 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">TRADER</h1>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          Connect Angel One with client code, PIN and TOTP. Markets, portfolio and news load live after login.
        </p>
      </div>


      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="1. Angel One login" action={<Chip tone={connected ? 'ok' : 'default'}>{connected ? 'Live' : 'Required'}</Chip>}>
          <div className="space-y-3">
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>API Key</label>
            <input className="field" type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Client Code</label>
            <input className="field" value={clientCode} onChange={(e) => setClientCode(e.target.value)} />
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>PIN / Password</label>
            <input className="field" type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>TOTP</label>
            <input className="field" value={totp} onChange={(e) => setTotp(e.target.value)} maxLength={6} placeholder="Authenticator 6-digit" />
            <Button variant="primary" disabled={busy} onClick={connectAngel}>Live Connect</Button>
            {status && <p className="text-xs" style={{ color: 'var(--text-muted)' }}>{status}</p>}
          </div>
        </Card>

        <Card title="2. Workspace density">
          <div className="grid gap-2">
            {([
              ['beginner', 'Beginner', 'Simple cards'],
              ['pro', 'Pro Density', 'Balanced'],
              ['pit', 'Trading Pit', 'High density'],
            ] as [Density, string, string][]).map(([id, label, desc]) => (
              <button
                key={id}
                type="button"
                onClick={() => setDensity(id)}
                className="rounded-xl border p-3 text-left"
                style={{
                  borderColor: density === id ? 'var(--accent)' : 'var(--border)',
                  background: density === id ? 'var(--accent-bg)' : 'var(--surface-2)',
                }}
              >
                <div className="font-semibold text-sm">{label}</div>
                <div className="text-xs" style={{ color: 'var(--text-muted)' }}>{desc}</div>
              </button>
            ))}
          </div>
        </Card>

        <Card title="3. Defaults">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">Mode</span>
              <Segmented
                value={tradeMode}
                options={[
                  { id: 'paper', label: 'Paper' },
                  { id: 'live', label: 'Live' },
                ]}
                onChange={setTradeMode}
              />
            </div>
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm">Theme</span>
              <Segmented
                value={theme}
                options={[
                  { id: 'light', label: 'Light' },
                  { id: 'dark', label: 'Dark' },
                ]}
                onChange={setTheme}
              />
            </div>
          </div>
        </Card>

        <Card title="4. Risk limits" action={<Chip tone="danger">Required</Chip>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Max daily loss (₹)</label>
              <input className="field mt-1" type="number" value={risk.maxDailyLoss} onChange={(e) => setRisk({ maxDailyLoss: Number(e.target.value) })} />
            </div>
            <div>
              <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Max risk / trade (%)</label>
              <input className="field mt-1" type="number" value={risk.maxRiskPct} onChange={(e) => setRisk({ maxRiskPct: Number(e.target.value) })} />
            </div>
            <div>
              <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Max open positions</label>
              <input className="field mt-1" type="number" value={risk.maxPositions} onChange={(e) => setRisk({ maxPositions: Number(e.target.value) })} />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" checked={risk.strictStopLoss} onChange={(e) => setRisk({ strictStopLoss: e.target.checked })} />
                Stop-loss strict mode
              </label>
            </div>
          </div>
        </Card>
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
          {canEnter ? 'Live session ready.' : 'Connect Angel + set risk limits.'}
        </div>
        <Button variant="primary" disabled={!canEnter || busy} onClick={enterPlatform}>
          Enter Platform →
        </Button>
      </div>
    </div>
  )
}
