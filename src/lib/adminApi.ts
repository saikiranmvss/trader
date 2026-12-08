import { useAuthStore } from '@/store/authStore'

async function adminFetch(path: string, init?: RequestInit) {
  const token = useAuthStore.getState().session?.access_token
  if (!token) throw new Error('Not signed in')
  const res = await fetch(path, {
    ...init,
    headers: {
      'content-type': 'application/json',
      authorization: `Bearer ${token}`,
      ...(init?.headers || {}),
    },
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok || data?.ok === false) {
    throw new Error(data?.message || `Request failed (${res.status})`)
  }
  return data
}

export type AdminUser = {
  id: string
  email?: string
  createdAt?: string
  lastSignInAt?: string
  emailConfirmedAt?: string
  banned: boolean
  bannedUntil?: string | null
  displayName: string
  role: 'user' | 'admin'
  status: 'active' | 'disabled'
  notes: string
}

export async function adminListUsers(q = '') {
  const qs = new URLSearchParams({ perPage: '100' })
  if (q) qs.set('q', q)
  return adminFetch(`/api/admin/users?${qs}`) as Promise<{
    ok: true
    users: AdminUser[]
    stats: { shown: number; admins: number; disabled: number }
    total: number
  }>
}

export async function adminAction(body: Record<string, unknown>) {
  return adminFetch('/api/admin/users', { method: 'POST', body: JSON.stringify(body) })
}
