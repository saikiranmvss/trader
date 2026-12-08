import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { confirmModeSwitch } from '@/components/Header'
import { Button, Card, Chip, Field, Notice, Segmented, Switch } from '@/components/ui'
import { getAngelApiKey, readAngelSession, saveAngelSession } from '@/lib/angel'
import { restartFeed } from '@/lib/stream/feed'
import { apiLoginAngel, apiProfile } from '@/lib/api'
import { syncWorkspaceToSupabase } from '@/lib/supabaseSync'
import { markAngelConnected, useLiveStore } from '@/store/liveStore'
import { useAppStore } from '@/store/appStore'

export function Onboarding() {
  const navigate = useNavigate()
  const refreshAll = useLiveStore((s) => s.refreshAll)
  const { density, tradeMode, setTradeMode, risk, setRisk, setOnboarded, onboarded, theme, setTheme } = useAppStore()

  const existing = readAngelSession()
  const liveConnected = useLiveStore((s) => s.connected)
  const envKey = getAngelApiKey()
  const [apiKey, setApiKey] = useState(envKey)
  const [clientCode, setClientCode] = useState(existing?.clientCode ?? '')
  const [password, setPassword] = useState('')
  const [totp, setTotp] = useState('')
  // Only treat as connected after a successful sign-in in this visit (or a liveStore session that still works).
  const [connectedAs, setConnectedAs] = useState(() =>
    liveConnected && existing ? existing.profileName || existing.clientCode : '',
  )
  const lastAccount = existing?.profileName || existing?.clientCode || ''
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (envKey) setApiKey(envKey)
  }, [envKey])

  const canConnect = apiKey && clientCode && password && totp.length === 6
  const limitsValid = risk.maxDailyLoss > 0 && risk.maxRiskPct > 0 && risk.maxPositions > 0
  const canContinue = Boolean(connectedAs) && limitsValid

  async function connectAngel() {
    setBusy(true)
    setError('')
    const res = await apiLoginAngel({ apiKey, clientCode: clientCode.trim().toUpperCase(), password, totp })
    const payload = res.data as any
    if (!payload?.status || !payload?.data?.jwtToken) {
      setBusy(false)
      setError(payload?.message || 'Sign-in failed. Check your client ID, PIN and the 6-digit code, then try again.')
      return
    }

    const jwt = payload.data.jwtToken
    let name = clientCode
    try {
      const profile = await apiProfile(jwt)
      name = (profile.data as any)?.data?.name || clientCode
    } catch {
      /* profile is optional */
    }

    saveAngelSession({
      jwtToken: jwt,
      refreshToken: payload.data.refreshToken,
      feedToken: payload.data.feedToken,
      clientCode: clientCode.trim().toUpperCase(),
      connectedAt: new Date().toISOString(),
      profileName: name,
    })
    setPassword('')
    setTotp('')
    setConnectedAs(name)
    markAngelConnected(true)
    setBusy(false)
    restartFeed()
    await refreshAll()
    // refreshAll can clear connected if Angel rejects the token; force the UI to match this login.
    if (readAngelSession()?.jwtToken) markAngelConnected(true)
  }

  async function finish() {
    setBusy(true)
    setOnboarded(true)
    await syncWorkspaceToSupabase()
    setBusy(false)
    navigate('/')
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6 pb-6">
      <div className="pt-4 text-center md:pt-8">
        <span className="brand-mark inline-flex h-12 w-12 items-center justify-center rounded-2xl text-[15px] font-semibold">
          Tr
        </span>
        <h1 className="display-title mt-5">{onboarded ? 'Reconnect' : 'Welcome to TRADER'}</h1>
        <p className="section-copy mx-auto mt-3">
          {onboarded
            ? 'Angel One sessions expire daily. Sign in again to continue.'
            : 'Connect your Angel One account and set your risk limits. It takes about a minute.'}
        </p>
      </div>

      <Card
        title="Connect Angel One"
        subtitle="Your PIN and code are sent to Angel One only and are never stored."
        action={connectedAs ? <Chip tone="ok">Connected</Chip> : null}
      >
        {connectedAs ? (
          <div className="space-y-4">
            <Notice tone="ok" title={`Signed in as ${connectedAs}`}>
              Angel One is connected. Overview and the header should show “Angel One”. You can continue.
            </Notice>
            <Button size="sm" onClick={() => setConnectedAs('')}>
              Sign in with a different account
            </Button>
          </div>
        ) : (
          <form
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault()
              if (canConnect && !busy) void connectAngel()
            }}
          >
            {lastAccount && !connectedAs ? (
              <Notice tone="warn" title={`Last account: ${lastAccount}`}>
                Angel One sessions expire daily. Enter your PIN and authenticator code again.
              </Notice>
            ) : null}
            {!envKey ? (
              <Field label="SmartAPI key" hint="Find it under My Apps at smartapi.angelone.in">
                <input
                  className="field"
                  type="password"
                  autoComplete="off"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                />
              </Field>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-3">
              <Field label="Client ID" hint="For example, A123456">
                <input
                  className="field uppercase"
                  autoComplete="username"
                  autoCapitalize="characters"
                  value={clientCode}
                  onChange={(e) => setClientCode(e.target.value)}
                />
              </Field>
              <Field label="PIN" hint="Your Angel One login PIN">
                <input
                  className="field"
                  type="password"
                  inputMode="numeric"
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </Field>
              <Field label="Authenticator code" hint="6 digits from your TOTP app">
                <input
                  className="field mono tracking-[0.2em]"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={totp}
                  onChange={(e) => setTotp(e.target.value.replace(/\D/g, ''))}
                />
              </Field>
            </div>
            {error ? <Notice tone="danger">{error}</Notice> : null}
            <Button type="submit" variant="primary" disabled={!canConnect || busy}>
              {busy ? 'Connecting…' : 'Connect'}
            </Button>
          </form>
        )}
      </Card>

      <Card title="Risk limits" subtitle="TRADER blocks orders that break these rules. You can change them later in Settings.">
        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Daily loss limit (₹)" hint="Stop trading for the day after this loss">
            <input
              className="field mono"
              type="number"
              inputMode="numeric"
              min={0}
              value={risk.maxDailyLoss}
              onChange={(e) => setRisk({ maxDailyLoss: Number(e.target.value) })}
            />
          </Field>
          <Field label="Risk per trade (%)" hint="Share of the daily limit one trade may risk">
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
          <Field label="Max open positions" hint="Positions allowed at the same time">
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
        <div className="list-row mt-3">
          <div>
            <div className="list-row-label">Require stop-loss</div>
            <div className="list-row-desc">Every order must include a stop-loss price</div>
          </div>
          <Switch label="Require stop-loss" checked={risk.strictStopLoss} onChange={(v) => setRisk({ strictStopLoss: v })} />
        </div>
        {!limitsValid ? (
          <div className="mt-3">
            <Notice tone="warn">All limits must be greater than zero.</Notice>
          </div>
        ) : null}
      </Card>

      <Card title="Preferences" bodyClassName="!py-1">
        <div className="list-row">
          <div>
            <div className="list-row-label">Order mode</div>
            <div className="list-row-desc">Start with paper trading to practise without real money</div>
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
        <div className="list-row">
          <div className="list-row-label">Appearance</div>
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

      <div className="flex flex-col items-center gap-3 pt-2">
        <Button variant="primary" size="lg" className="w-full sm:w-auto sm:min-w-[280px]" disabled={!canContinue || busy} onClick={finish}>
          {onboarded ? 'Done' : 'Continue to TRADER'}
        </Button>
        {limitsValid && !connectedAs ? (
          <Button
            size="sm"
            disabled={busy}
            onClick={async () => {
              setBusy(true)
              setOnboarded(true)
              await syncWorkspaceToSupabase()
              setBusy(false)
              navigate('/')
            }}
          >
            Continue without Angel (paper / admin)
          </Button>
        ) : null}
        {!canContinue ? (
          <p className="ty-footnote" style={{ color: 'var(--text-soft)' }}>
            {connectedAs
              ? 'Set valid risk limits to continue.'
              : 'Connect Angel One for live portfolio, or continue without it for paper trading and admin.'}
          </p>
        ) : null}
      </div>
    </div>
  )
}
