import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Chip, Segmented } from '@/components/ui'
import { useAppStore, type Density } from '@/store/appStore'

export function Onboarding() {
  const navigate = useNavigate()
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
  const [totp, setTotp] = useState('')
  const [connected, setConnected] = useState(false)

  const canEnter =
    connected &&
    risk.maxDailyLoss > 0 &&
    risk.maxRiskPct > 0 &&
    risk.maxPositions > 0

  return (
    <div className="mx-auto max-w-5xl space-y-4">
      <div className="card p-5">
        <Chip tone="accent">Setup & Onboarding</Chip>
        <h1 className="mt-3 text-2xl font-bold">Welcome to TRADER</h1>
        <p className="mt-1 max-w-2xl text-sm" style={{ color: 'var(--text-muted)' }}>
          Connect Angel One, set risk limits, pick a workspace density, then enter the terminal.
          Live trading stays blocked until risk limits are set.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="1. Connect Angel One" action={<Chip tone={connected ? 'ok' : 'default'}>{connected ? 'Connected' : 'Required'}</Chip>}>
          <div className="space-y-3">
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>API Key</label>
            <input className="field" type="password" value={apiKey} onChange={(e) => setApiKey(e.target.value)} placeholder="SmartAPI key" />
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Client Code</label>
            <input className="field" value={clientCode} onChange={(e) => setClientCode(e.target.value)} placeholder="Client code" />
            <label className="block text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>TOTP</label>
            <input className="field" value={totp} onChange={(e) => setTotp(e.target.value)} placeholder="6-digit TOTP" maxLength={6} />
            <Button
              variant="primary"
              onClick={() => {
                if (!apiKey || !clientCode || totp.length < 6) return
                setConnected(true)
                setAngelConnected(true)
              }}
            >
              Connect (local session)
            </Button>
            <p className="text-xs" style={{ color: 'var(--text-soft)' }}>
              Keys stay in your browser/env for now. Wire Supabase + Worker proxy next for production secrets.
            </p>
          </div>
        </Card>

        <Card title="2. Workspace density">
          <div className="grid gap-2">
            {([
              ['beginner', 'Beginner', 'Simple cards, fewer panels'],
              ['pro', 'Pro Density', 'Balanced terminal'],
              ['pit', 'Trading Pit', 'High-density pro layout'],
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

        <Card title="3. Trading defaults">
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

        <Card title="4. Risk limits (required)" action={<Chip tone="danger">Hard gate</Chip>}>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Max daily loss (₹)</label>
              <input
                className="field mt-1"
                type="number"
                value={risk.maxDailyLoss}
                onChange={(e) => setRisk({ maxDailyLoss: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Max risk / trade (%)</label>
              <input
                className="field mt-1"
                type="number"
                value={risk.maxRiskPct}
                onChange={(e) => setRisk({ maxRiskPct: Number(e.target.value) })}
              />
            </div>
            <div>
              <label className="text-xs font-semibold" style={{ color: 'var(--text-soft)' }}>Max open positions</label>
              <input
                className="field mt-1"
                type="number"
                value={risk.maxPositions}
                onChange={(e) => setRisk({ maxPositions: Number(e.target.value) })}
              />
            </div>
            <div className="flex items-end">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={risk.strictStopLoss}
                  onChange={(e) => setRisk({ strictStopLoss: e.target.checked })}
                />
                Stop-loss strict mode
              </label>
            </div>
          </div>
        </Card>
      </div>

      <div className="card flex flex-wrap items-center justify-between gap-3 p-4">
        <div className="text-sm" style={{ color: 'var(--text-muted)' }}>
          {canEnter ? 'Readiness complete — enter the platform.' : 'Complete Angel connect + risk limits to continue.'}
        </div>
        <Button
          variant="primary"
          disabled={!canEnter}
          onClick={() => {
            setOnboarded(true)
            navigate('/markets')
          }}
        >
          Enter Platform →
        </Button>
      </div>
    </div>
  )
}
