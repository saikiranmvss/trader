import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Card, Segmented, Button, Chip } from '@/components/ui'
import { useAppStore } from '@/store/appStore'
import { supabaseConfigured } from '@/lib/supabase'
import { getAngelApiKey } from '@/lib/angel'
import { pingSupabase, syncSettingsToSupabase } from '@/lib/supabaseSync'

export function Settings() {
  const {
    theme,
    setTheme,
    density,
    setDensity,
    tradeMode,
    setTradeMode,
    risk,
    setRisk,
    setOnboarded,
    angelConnected,
  } = useAppStore()
  const [supabaseStatus, setSupabaseStatus] = useState('checking…')
  const [syncMsg, setSyncMsg] = useState('')

  useEffect(() => {
    pingSupabase().then((r) => setSupabaseStatus(r.ok ? `OK · ${r.detail}` : `Issue · ${r.detail}`))
  }, [])

  async function syncNow() {
    const res = await syncSettingsToSupabase({
      theme,
      density,
      tradeMode,
      risk,
      angelConnected,
    })
    setSyncMsg(res.ok ? `Synced (${res.userId.slice(0, 8)}…)` : `Sync skipped: ${res.reason}`)
  }

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <Card title="Appearance">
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
        <div className="mt-4 flex items-center justify-between gap-3">
          <span className="text-sm">Density</span>
          <Segmented
            value={density}
            options={[
              { id: 'beginner', label: 'Beginner' },
              { id: 'pro', label: 'Pro' },
              { id: 'pit', label: 'Pit' },
            ]}
            onChange={setDensity}
          />
        </div>
      </Card>

      <Card title="Trading">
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
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div>
            <label className="text-xs" style={{ color: 'var(--text-soft)' }}>Max daily loss</label>
            <input className="field mt-1" type="number" value={risk.maxDailyLoss} onChange={(e) => setRisk({ maxDailyLoss: Number(e.target.value) })} />
          </div>
          <div>
            <label className="text-xs" style={{ color: 'var(--text-soft)' }}>Max risk %</label>
            <input className="field mt-1" type="number" value={risk.maxRiskPct} onChange={(e) => setRisk({ maxRiskPct: Number(e.target.value) })} />
          </div>
          <div>
            <label className="text-xs" style={{ color: 'var(--text-soft)' }}>Max positions</label>
            <input className="field mt-1" type="number" value={risk.maxPositions} onChange={(e) => setRisk({ maxPositions: Number(e.target.value) })} />
          </div>
        </div>
      </Card>

      <Card title="Integrations">
        <div className="flex items-center justify-between text-sm">
          <span>Supabase</span>
          <Chip tone={supabaseConfigured ? 'ok' : 'default'}>
            {supabaseConfigured ? supabaseStatus : 'Not configured'}
          </Chip>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span>Angel API key in build</span>
          <Chip tone={getAngelApiKey() ? 'ok' : 'default'}>{getAngelApiKey() ? 'Present' : 'Missing'}</Chip>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span>Angel session</span>
          <Link to="/onboarding"><Button variant="ghost">Reconnect</Button></Link>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button variant="primary" onClick={syncNow}>Sync settings to Supabase</Button>
          {syncMsg && <span className="text-xs" style={{ color: 'var(--text-muted)' }}>{syncMsg}</span>}
        </div>
        <p className="mt-2 text-xs" style={{ color: 'var(--text-soft)' }}>
          For cloud sync: Supabase → Authentication → Providers → enable <strong>Anonymous</strong>.
        </p>
      </Card>

      <Card title="Danger zone">
        <Button
          variant="sell"
          onClick={() => {
            setOnboarded(false)
          }}
        >
          Reset onboarding
        </Button>
      </Card>
    </div>
  )
}
