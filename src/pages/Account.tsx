import { useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button, Card, Field, Notice, PageHeader } from '@/components/ui'
import { supabase, supabaseConfigured } from '@/lib/supabase'
import { readAngelSession } from '@/lib/angel'
import { useAuthStore } from '@/store/authStore'
import { toast } from '@/store/toastStore'

export function AccountPage() {
  const navigate = useNavigate()
  const { user, profile, isAdmin, refreshProfile, signOut } = useAuthStore()
  const angel = readAngelSession()
  const [displayName, setDisplayName] = useState(profile?.display_name || '')
  const [password, setPassword] = useState('')
  const [password2, setPassword2] = useState('')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    if (!supabase || !user) return
    setBusy(true)
    setErr('')
    setMsg('')
    const name = displayName.trim() || user.email?.split('@')[0] || 'Trader'
    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      display_name: name,
      updated_at: new Date().toISOString(),
    })
    if (!error) await supabase.auth.updateUser({ data: { display_name: name } })
    setBusy(false)
    if (error) {
      setErr(error.message)
      return
    }
    await refreshProfile()
    setMsg('Profile saved.')
    toast({ title: 'Profile updated', tone: 'ok' })
  }

  async function changePassword(e: FormEvent) {
    e.preventDefault()
    if (!supabase) return
    setBusy(true)
    setErr('')
    setMsg('')
    if (password.length < 6) {
      setBusy(false)
      setErr('Password must be at least 6 characters.')
      return
    }
    if (password !== password2) {
      setBusy(false)
      setErr('Passwords do not match.')
      return
    }
    const { error } = await supabase.auth.updateUser({ password })
    setBusy(false)
    if (error) {
      setErr(error.message)
      return
    }
    setPassword('')
    setPassword2('')
    setMsg('Password updated on this account.')
    toast({ title: 'Password changed', tone: 'ok' })
  }

  async function logOut() {
    await signOut()
    navigate('/auth')
  }

  if (!supabaseConfigured) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Account" subtitle="Cloud accounts are not configured on this deploy." />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <PageHeader
        title="Account"
        subtitle="Your TRADER login — separate from Angel One."
        actions={
          isAdmin ? (
            <Button size="sm" variant="primary" onClick={() => navigate('/admin')}>
              Admin console
            </Button>
          ) : null
        }
      />

      <Card title="Profile">
        <form className="space-y-4" onSubmit={saveProfile}>
          <Field label="Email">
            <input className="field" value={user?.email || ''} disabled readOnly />
          </Field>
          <Field label="Display name">
            <input className="field" value={displayName} onChange={(e) => setDisplayName(e.target.value)} />
          </Field>
          <div className="flex flex-wrap gap-2 text-[13px]" style={{ color: 'var(--text-muted)' }}>
            <span>Role: {isAdmin ? 'Admin' : 'User'}</span>
            <span>·</span>
            <span>Status: {profile?.status || 'active'}</span>
          </div>
          <Button type="submit" size="sm" variant="primary" disabled={busy}>
            Save profile
          </Button>
        </form>
      </Card>

      <Card title="Password" subtitle="Change the password for this TRADER account.">
        <form className="space-y-4" onSubmit={changePassword}>
          <Field label="New password">
            <input
              className="field"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={6}
              required
            />
          </Field>
          <Field label="Confirm password">
            <input
              className="field"
              type="password"
              autoComplete="new-password"
              value={password2}
              onChange={(e) => setPassword2(e.target.value)}
              minLength={6}
              required
            />
          </Field>
          <Button type="submit" size="sm" variant="primary" disabled={busy}>
            Update password
          </Button>
        </form>
      </Card>

      <Card title="Angel One on this device" subtitle="Broker session stays on this browser only — never synced to the cloud.">
        <p className="ty-subhead" style={{ color: 'var(--text-muted)' }}>
          {angel
            ? `Linked client ${angel.clientCode}${angel.profileName ? ` (${angel.profileName})` : ''}`
            : 'Not connected on this device. Connect from Settings or Get started.'}
        </p>
        <Button size="sm" className="mt-3" onClick={() => navigate('/onboarding')}>
          {angel ? 'Reconnect Angel One' : 'Connect Angel One'}
        </Button>
      </Card>

      {(err || msg) && (
        <Notice tone={err ? 'danger' : 'ok'} title={err ? 'Couldn’t save' : 'Done'}>
          {err || msg}
        </Notice>
      )}

      <Card title="Session">
        <Button size="sm" variant="danger" onClick={logOut}>
          Log out of TRADER
        </Button>
      </Card>
    </div>
  )
}
