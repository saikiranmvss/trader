import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { confirmModeSwitch } from '@/components/Header'
import { Button, Card, Chip, Field, ListRow, PageHeader, Segmented, Switch } from '@/components/ui'
import { useAppStore } from '@/store/appStore'
import { useAuthStore } from '@/store/authStore'
import { useLiveStore } from '@/store/liveStore'
import { supabaseConfigured } from '@/lib/supabase'
import { clearAngelSession, readAngelSession } from '@/lib/angel'
import { restartFeed } from '@/lib/stream/feed'
import { markAngelConnected } from '@/store/liveStore'
import { pingSupabase, syncWorkspaceToSupabase, stopWorkspaceAutoSync } from '@/lib/supabaseSync'
import { downloadFile } from '@/lib/hooks'
import { useAlertStore } from '@/store/alertStore'
import { useJournalStore } from '@/store/journalStore'
import { usePaperStore } from '@/store/paperStore'
import { toast } from '@/store/toastStore'
import { useWatchStore } from '@/store/watchStore'

function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string
  description: string
  checked: boolean
  onChange: (v: boolean) => void
}) {
  return (
    <div className="list-row">
      <div>
        <div className="list-row-label">{label}</div>
        <div className="list-row-desc">{description}</div>
      </div>
      <Switch label={label} checked={checked} onChange={onChange} />
    </div>
  )
}

export function Settings() {
  const navigate = useNavigate()
  const { theme, setTheme, tradeMode, setTradeMode, risk, setRisk, setOnboarded } = useAppStore()
  const { user, signOut: signOutTrader } = useAuthStore()
  const connected = useLiveStore((s) => s.connected)
  const session = readAngelSession()
  const [cloud, setCloud] = useState<'checking' | 'ok' | 'error' | 'off'>(supabaseConfigured ? 'checking' : 'off')
  const [syncMsg, setSyncMsg] = useState('')
  const [syncing, setSyncing] = useState(false)

  useEffect(() => {
    if (!supabaseConfigured) return
    pingSupabase().then((r) => setCloud(r.ok ? 'ok' : 'error'))
  }, [user?.id])

  async function syncNow() {
    setSyncing(true)
    const res = await syncWorkspaceToSupabase()
    setSyncing(false)
    setSyncMsg(
      res.ok
        ? 'Watchlists, alerts, journal, paper trades and settings saved to your account.'
        : res.reason === 'no_session'
          ? 'Log in to your TRADER account first.'
          : `Couldn’t sync${res.reason ? `: ${res.reason}` : ''}.`,
    )
  }

  async function signOutAccount() {
    if (!window.confirm('Log out of your TRADER account on this device? Angel One on this device stays until you disconnect it.'))
      return
    stopWorkspaceAutoSync()
    await signOutTrader()
    navigate('/auth')
  }

  function signOut() {
    if (!window.confirm('Sign out of Angel One on this device?')) return
    clearAngelSession()
    markAngelConnected(false)
    restartFeed()
    useLiveStore.setState({
      quotes: [],
      indices: [],
      positions: [],
      holdings: [],
      orders: [],
      trades: [],
      rms: null,
    })
  }

  function backup() {
    const data = {
      app: 'trader',
      version: 1,
      exportedAt: new Date().toISOString(),
      watchlists: useWatchStore.getState().lists,
      alerts: useAlertStore.getState().alerts,
      journal: useJournalStore.getState().entries,
      paper: { startingCash: usePaperStore.getState().startingCash, fills: usePaperStore.getState().fills },
      settings: { theme, risk },
    }
    downloadFile(`trader-backup-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify(data, null, 2), 'application/json')
  }

  async function restore(file: File) {
    try {
      const data = JSON.parse(await file.text())
      if (data?.app !== 'trader') throw new Error('Not a TRADER backup file.')
      if (!window.confirm('Replace your watchlists, alerts, journal and paper trades with this backup?')) return
      if (Array.isArray(data.watchlists) && data.watchlists.length)
        useWatchStore.setState({ lists: data.watchlists, activeId: data.watchlists[0].id })
      if (Array.isArray(data.alerts)) useAlertStore.setState({ alerts: data.alerts })
      if (Array.isArray(data.journal)) useJournalStore.getState().replaceAll(data.journal)
      if (data.paper?.fills) usePaperStore.setState({ fills: data.paper.fills, startingCash: Number(data.paper.startingCash) || 1_000_000 })
      if (data.settings?.risk) setRisk(data.settings.risk)
      toast({ title: 'Backup restored', tone: 'ok' })
    } catch (e) {
      toast({ title: 'Couldn’t restore backup', body: e instanceof Error ? e.message : String(e), tone: 'danger' })
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader title="Settings" />

      <Card
        title="TRADER account"
        subtitle="Create/login once — watchlists, alerts, journal, paper and settings sync across devices. Angel tokens are never uploaded."
        bodyClassName="!py-1"
      >
        <ListRow
          label={user?.email || (supabaseConfigured ? 'Not logged in' : 'Cloud not configured')}
          description={
            user
              ? 'Signed in. Changes sync to this account automatically.'
              : supabaseConfigured
                ? 'Log in so another phone or laptop can load the same desk.'
                : 'Add Supabase URL and anon key to enable accounts.'
          }
        >
          <div className="flex flex-wrap gap-2">
              {user ? (
                <>
                  <Button size="sm" onClick={() => navigate('/account')}>
                    Account
                  </Button>
                  <Button size="sm" variant="danger" onClick={signOutAccount}>
                    Log out
                  </Button>
                </>
              ) : (
                <Button size="sm" variant="primary" onClick={() => navigate('/auth')}>
                  Log in
                </Button>
              )}
          </div>
        </ListRow>
      </Card>

      <Card title="Angel One account" bodyClassName="!py-1">
        <ListRow
          label={connected && session ? session.profileName || session.clientCode : 'Not connected'}
          description={
            connected && session
              ? `Client ID ${session.clientCode} · signed in ${new Date(session.connectedAt).toLocaleString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  hour: '2-digit',
                  minute: '2-digit',
                })}`
              : 'Sign in to see live prices, portfolio and place orders'
          }
        >
          <div className="flex gap-2">
            {connected ? (
              <>
                <Button size="sm" onClick={() => navigate('/onboarding')}>
                  Reconnect
                </Button>
                <Button size="sm" variant="danger" onClick={signOut}>
                  Sign out
                </Button>
              </>
            ) : (
              <Button size="sm" variant="primary" onClick={() => navigate('/onboarding')}>
                Connect
              </Button>
            )}
          </div>
        </ListRow>
      </Card>

      <Card title="Trading" bodyClassName="!pb-2">
        <div className="list-row !pt-0">
          <div>
            <div className="list-row-label">Order mode</div>
            <div className="list-row-desc">
              {tradeMode === 'paper' ? 'Orders are simulated' : 'Orders use real money'}
            </div>
          </div>
          <Segmented
            value={tradeMode}
            options={[
              { id: 'paper', label: 'Paper' },
              { id: 'live', label: 'Live' },
            ]}
            onChange={(v) => confirmModeSwitch(v) && setTradeMode(v)}
          />
        </div>
        <div className="grid gap-4 py-4 sm:grid-cols-3" style={{ borderTop: '1px solid var(--border)' }}>
          <Field label="Daily loss limit (₹)">
            <input
              className="field mono"
              type="number"
              inputMode="numeric"
              min={0}
              value={risk.maxDailyLoss}
              onChange={(e) => setRisk({ maxDailyLoss: Number(e.target.value) })}
            />
          </Field>
          <Field label="Risk per trade (%)">
            <input
              className="field mono"
              type="number"
              inputMode="decimal"
              min={0}
              step={0.5}
              value={risk.maxRiskPct}
              onChange={(e) => setRisk({ maxRiskPct: Number(e.target.value) })}
            />
          </Field>
          <Field label="Max open positions">
            <input
              className="field mono"
              type="number"
              inputMode="numeric"
              min={1}
              value={risk.maxPositions}
              onChange={(e) => setRisk({ maxPositions: Number(e.target.value) })}
            />
          </Field>
        </div>
        <Toggle
          label="Require stop-loss"
          description="Every order must include a stop-loss price"
          checked={risk.strictStopLoss}
          onChange={(v) => setRisk({ strictStopLoss: v })}
        />
        <Toggle
          label="Pause new orders"
          description="Blocks every new order until turned off"
          checked={risk.killSwitch}
          onChange={(v) => setRisk({ killSwitch: v })}
        />
      </Card>

      <Card title="Appearance" bodyClassName="!py-1">
        <div className="list-row">
          <div className="list-row-label">Theme</div>
          <Segmented
            value={theme}
            options={[
              { id: 'light', label: 'Light' },
              { id: 'dark', label: 'Dark' },
            ]}
            onChange={setTheme}
          />
        </div>
      </Card>

      <Card title="Cloud sync" subtitle="Pushes app data to your TRADER account. Never includes Angel PIN, TOTP or broker tokens.">
        <ListRow label="Status">
          <Chip tone={cloud === 'ok' ? 'ok' : cloud === 'error' ? 'warn' : 'default'}>
            {cloud === 'ok' ? 'Connected' : cloud === 'error' ? 'Needs setup' : cloud === 'checking' ? 'Checking…' : 'Not set up'}
          </Chip>
        </ListRow>
        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Button size="sm" variant="primary" disabled={!supabaseConfigured || !user || syncing} onClick={syncNow}>
            {syncing ? 'Syncing…' : 'Sync now'}
          </Button>
          {syncMsg ? (
            <span className="ty-footnote" style={{ color: 'var(--text-muted)' }}>
              {syncMsg}
            </span>
          ) : null}
        </div>
      </Card>

      <Card title="Backup" subtitle="Optional file backup on top of cloud sync.">
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="primary" onClick={backup}>
            Download backup
          </Button>
          <label className="btn btn-sm cursor-pointer">
            Restore from file
            <input
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) restore(f)
                e.target.value = ''
              }}
            />
          </label>
        </div>
      </Card>

      <Card title="Reset">
        <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
          Clear all paper trades and start again with ₹10,00,000 of virtual cash.
        </p>
        <Button
          size="sm"
          className="mb-5 mt-3"
          onClick={() => window.confirm('Reset your paper account?') && usePaperStore.getState().reset()}
        >
          Reset paper account
        </Button>
        <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
          Run the setup steps again. Your risk limits are kept.
        </p>
        <Button
          size="sm"
          variant="danger"
          className="mt-3"
          onClick={() => {
            if (!window.confirm('Run setup again?')) return
            setOnboarded(false)
            navigate('/onboarding')
          }}
        >
          Run setup again
        </Button>
      </Card>
    </div>
  )
}
