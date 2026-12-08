import { useCallback, useEffect, useState } from 'react'
import { Navigate } from 'react-router-dom'
import { Button, Card, Chip, Field, Notice, PageHeader } from '@/components/ui'
import { adminAction, adminListUsers, type AdminUser } from '@/lib/adminApi'
import { useAuthStore } from '@/store/authStore'
import { toast } from '@/store/toastStore'

export function AdminPage() {
  const { isAdmin, user, ready } = useAuthStore()
  const [users, setUsers] = useState<AdminUser[]>([])
  const [stats, setStats] = useState({ shown: 0, admins: 0, disabled: 0 })
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [createEmail, setCreateEmail] = useState('')
  const [createPassword, setCreatePassword] = useState('')
  const [createAdmin, setCreateAdmin] = useState(false)
  const [resetFor, setResetFor] = useState<AdminUser | null>(null)
  const [newPassword, setNewPassword] = useState('')

  const load = useCallback(async () => {
    setBusy(true)
    setError('')
    try {
      const data = await adminListUsers(q)
      setUsers(data.users)
      setStats(data.stats)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }, [q])

  useEffect(() => {
    if (isAdmin) void load()
  }, [isAdmin, load])

  if (ready && !isAdmin) return <Navigate to="/" replace />

  async function run(label: string, body: Record<string, unknown>) {
    setBusy(true)
    setError('')
    try {
      await adminAction(body)
      toast({ title: label, tone: 'ok' })
      await load()
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e)
      setError(msg)
      toast({ title: 'Action failed', body: msg, tone: 'danger' })
    } finally {
      setBusy(false)
    }
  }

  async function createUser() {
    await run('Account created', {
      action: 'create',
      email: createEmail.trim().toLowerCase(),
      password: createPassword,
      role: createAdmin ? 'admin' : 'user',
      displayName: createEmail.split('@')[0],
    })
    setCreateEmail('')
    setCreatePassword('')
    setCreateAdmin(false)
  }

  async function applyReset() {
    if (!resetFor) return
    await run('Password reset', {
      action: 'setPassword',
      userId: resetFor.id,
      password: newPassword,
    })
    setResetFor(null)
    setNewPassword('')
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Admin console"
        subtitle="Manage TRADER accounts — create, disable, reset passwords, promote admins. Angel broker tokens are never stored here."
        actions={
          <Button size="sm" onClick={() => void load()} disabled={busy}>
            Refresh
          </Button>
        }
      />

      {error ? (
        <Notice tone="danger" title="Admin API">
          {error}
        </Notice>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <div className="stat-label">Accounts shown</div>
          <div className="stat-value">{stats.shown}</div>
        </Card>
        <Card>
          <div className="stat-label">Admins</div>
          <div className="stat-value">{stats.admins}</div>
        </Card>
        <Card>
          <div className="stat-label">Disabled / banned</div>
          <div className="stat-value">{stats.disabled}</div>
        </Card>
      </div>

      <Card title="Create account" subtitle="Admin-created users are email-confirmed immediately.">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Email">
            <input className="field" type="email" value={createEmail} onChange={(e) => setCreateEmail(e.target.value)} />
          </Field>
          <Field label="Temporary password">
            <input
              className="field"
              type="text"
              value={createPassword}
              onChange={(e) => setCreatePassword(e.target.value)}
              placeholder="Min 6 characters"
            />
          </Field>
        </div>
        <label className="mt-3 flex items-center gap-2 text-[14px]" style={{ color: 'var(--text-muted)' }}>
          <input type="checkbox" checked={createAdmin} onChange={(e) => setCreateAdmin(e.target.checked)} />
          Make this user an admin
        </label>
        <Button
          size="sm"
          variant="primary"
          className="mt-3"
          disabled={busy || !createEmail || createPassword.length < 6}
          onClick={() => void createUser()}
        >
          Create account
        </Button>
      </Card>

      <Card title="Accounts" subtitle="Search by email, name or id.">
        <div className="mb-4 flex flex-wrap gap-2">
          <input
            className="field max-w-sm flex-1"
            placeholder="Search…"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void load()}
          />
          <Button size="sm" onClick={() => void load()} disabled={busy}>
            Search
          </Button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-[13px]">
            <thead style={{ color: 'var(--text-soft)' }}>
              <tr className="border-b" style={{ borderColor: 'var(--border)' }}>
                <th className="py-2 pr-3 font-medium">User</th>
                <th className="py-2 pr-3 font-medium">Role</th>
                <th className="py-2 pr-3 font-medium">Status</th>
                <th className="py-2 pr-3 font-medium">Last sign-in</th>
                <th className="py-2 font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => {
                const self = u.id === user?.id
                return (
                  <tr key={u.id} className="border-b align-top" style={{ borderColor: 'var(--border)' }}>
                    <td className="py-3 pr-3">
                      <div className="font-medium" style={{ color: 'var(--text)' }}>
                        {u.displayName || '—'}
                      </div>
                      <div style={{ color: 'var(--text-muted)' }}>{u.email}</div>
                      <div className="ty-caption mono" style={{ color: 'var(--text-soft)' }}>
                        {u.id.slice(0, 8)}…
                      </div>
                    </td>
                    <td className="py-3 pr-3">
                      <Chip tone={u.role === 'admin' ? 'accent' : 'default'}>{u.role}</Chip>
                    </td>
                    <td className="py-3 pr-3">
                      <Chip tone={u.status === 'disabled' || u.banned ? 'danger' : 'ok'}>
                        {u.banned || u.status === 'disabled' ? 'disabled' : 'active'}
                      </Chip>
                    </td>
                    <td className="py-3 pr-3" style={{ color: 'var(--text-muted)' }}>
                      {u.lastSignInAt ? new Date(u.lastSignInAt).toLocaleString('en-IN') : 'Never'}
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-1.5">
                        <Button size="sm" disabled={busy} onClick={() => { setResetFor(u); setNewPassword('') }}>
                          Reset password
                        </Button>
                        {u.role === 'admin' ? (
                          <Button
                            size="sm"
                            disabled={busy || self}
                            onClick={() => void run('Demoted to user', { action: 'setRole', userId: u.id, role: 'user' })}
                          >
                            Demote
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            disabled={busy}
                            onClick={() => void run('Promoted to admin', { action: 'setRole', userId: u.id, role: 'admin' })}
                          >
                            Make admin
                          </Button>
                        )}
                        {u.status === 'disabled' || u.banned ? (
                          <Button
                            size="sm"
                            disabled={busy}
                            onClick={() => void run('Account enabled', { action: 'setStatus', userId: u.id, status: 'active' })}
                          >
                            Enable
                          </Button>
                        ) : (
                          <Button
                            size="sm"
                            disabled={busy || self}
                            onClick={() => void run('Account disabled', { action: 'setStatus', userId: u.id, status: 'disabled' })}
                          >
                            Disable
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="danger"
                          disabled={busy || self}
                          onClick={() => {
                            if (!window.confirm(`Delete ${u.email}? This cannot be undone.`)) return
                            void run('Account deleted', { action: 'delete', userId: u.id })
                          }}
                        >
                          Delete
                        </Button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {!users.length && !busy ? (
                <tr>
                  <td colSpan={5} className="py-6" style={{ color: 'var(--text-muted)' }}>
                    No accounts found.
                  </td>
                </tr>
              ) : null}
            </tbody>
          </table>
        </div>
      </Card>

      {resetFor ? (
        <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
          <button type="button" className="absolute inset-0 bg-black/40" aria-label="Close" onClick={() => setResetFor(null)} />
          <div className="relative w-full max-w-md rounded-2xl p-5" style={{ background: 'var(--bg-elevated)', border: '1px solid var(--border)' }}>
            <h3 className="ty-headline">Reset password</h3>
            <p className="ty-subhead mt-1" style={{ color: 'var(--text-muted)' }}>
              Set a new password for {resetFor.email}
            </p>
            <div className="mt-4">
              <Field label="New password">
                <input
                  className="field"
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Min 6 characters"
                />
              </Field>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button size="sm" onClick={() => setResetFor(null)}>
                Cancel
              </Button>
              <Button size="sm" variant="primary" disabled={newPassword.length < 6 || busy} onClick={() => void applyReset()}>
                Save password
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  )
}
