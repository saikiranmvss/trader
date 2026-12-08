import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Button, Card, Field, Notice, Segmented } from '@/components/ui'
import { supabase, supabaseConfigured } from '@/lib/supabase'
import { hydrateFromCloud, startWorkspaceAutoSync } from '@/lib/supabaseSync'
import { useAuthStore } from '@/store/authStore'
import { useAppStore } from '@/store/appStore'

type Mode = 'login' | 'signup'

export function Auth() {
  const navigate = useNavigate()
  const { user, ready } = useAuthStore()
  const onboarded = useAppStore((s) => s.onboarded)
  const [mode, setMode] = useState<Mode>('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [info, setInfo] = useState('')

  if (!supabaseConfigured) {
    return (
      <div className="mx-auto max-w-md space-y-4 pt-10">
        <Notice tone="warn" title="Cloud login is not configured">
          Set <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>, then enable Email auth in
          Supabase. Until then the app can still run on this device only.
        </Notice>
        <Button variant="primary" onClick={() => navigate(onboarded ? '/' : '/onboarding')}>
          Continue without account
        </Button>
      </div>
    )
  }

  if (ready && user) {
    return <Navigate to={onboarded ? '/' : '/onboarding'} replace />
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    setError('')
    setInfo('')
    const trimmed = email.trim().toLowerCase()
    if (!trimmed || password.length < 6) {
      setBusy(false)
      setError('Use a valid email and a password of at least 6 characters.')
      return
    }

    if (mode === 'signup') {
      const { data, error: err } = await supabase.auth.signUp({ email: trimmed, password })
      if (err) {
        setBusy(false)
        setError(err.message)
        return
      }
      if (!data.session) {
        setBusy(false)
        setInfo('Account created. Check your email to confirm, then log in.')
        setMode('login')
        return
      }
    } else {
      const { error: err } = await supabase.auth.signInWithPassword({ email: trimmed, password })
      if (err) {
        setBusy(false)
        setError(err.message)
        return
      }
    }

    await hydrateFromCloud()
    startWorkspaceAutoSync()
    setBusy(false)
    const done = useAppStore.getState().onboarded
    navigate(done ? '/' : '/onboarding')
  }

  return (
    <div className="mx-auto max-w-md space-y-6 pb-6 pt-4 md:pt-10">
      <div className="text-center">
        <span className="brand-mark inline-flex h-12 w-12 items-center justify-center rounded-2xl text-[15px] font-semibold">
          Tr
        </span>
        <h1 className="display-title mt-5">{mode === 'login' ? 'Log in to TRADER' : 'Create your account'}</h1>
        <p className="section-copy mx-auto mt-3">
          One account keeps watchlists, alerts, journal, paper trades and settings on every device. Angel One login
          stays separate and still needs a daily reconnect.
        </p>
      </div>

      <Card title="Your TRADER account">
        <div className="mb-4">
          <Segmented
            value={mode}
            options={[
              { id: 'login', label: 'Log in' },
              { id: 'signup', label: 'Create account' },
            ]}
            onChange={(v) => {
              setMode(v)
              setError('')
              setInfo('')
            }}
          />
        </div>

        <form className="space-y-4" onSubmit={submit}>
          <Field label="Email">
            <input
              className="field"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              required
            />
          </Field>
          <Field label="Password">
            <input
              className="field"
              type="password"
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 6 characters"
              minLength={6}
              required
            />
          </Field>

          {error ? (
            <Notice tone="danger" title="Couldn’t continue">
              {error}
            </Notice>
          ) : null}
          {info ? (
            <Notice tone="ok" title="Check your email">
              {info}
            </Notice>
          ) : null}

          <Button type="submit" variant="primary" className="w-full" disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
          </Button>
        </form>
      </Card>

      <p className="ty-footnote text-center" style={{ color: 'var(--text-muted)' }}>
        Angel PIN, TOTP and broker tokens are never saved in the cloud — only on this device after you connect Angel
        One.
      </p>
    </div>
  )
}
