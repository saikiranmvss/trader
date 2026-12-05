import { Card, Segmented, Button, Chip } from '@/components/ui'
import { useAppStore } from '@/store/appStore'
import { supabaseConfigured } from '@/lib/supabase'
import { Link } from 'react-router-dom'

export function Settings() {
  const { theme, setTheme, density, setDensity, tradeMode, setTradeMode, risk, setRisk, setOnboarded } = useAppStore()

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
            {supabaseConfigured ? 'Configured' : 'Add VITE_SUPABASE_* to .env'}
          </Chip>
        </div>
        <div className="mt-3 flex items-center justify-between text-sm">
          <span>Angel One</span>
          <Link to="/onboarding"><Button variant="ghost">Reconnect</Button></Link>
        </div>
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
