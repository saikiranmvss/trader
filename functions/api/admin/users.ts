import { adminClient, json, preflight, requireAdmin, type AdminEnv, type ProfileRow } from '../../_lib/supabaseAdmin'

export const onRequestOptions = async () => preflight()

/** GET — list accounts (admin only). */
export const onRequestGet = async (context: { request: Request; env: AdminEnv }) => {
  const gate = await requireAdmin(context.request, context.env)
  if (!gate.ok) return gate.response

  const url = new URL(context.request.url)
  const page = Math.max(1, Number(url.searchParams.get('page') || 1))
  const perPage = Math.min(100, Math.max(1, Number(url.searchParams.get('perPage') || 50)))
  const q = (url.searchParams.get('q') || '').trim().toLowerCase()

  const { data: listed, error } = await gate.supabase.auth.admin.listUsers({ page, perPage })
  if (error) return json({ ok: false, message: error.message }, 400)

  const ids = listed.users.map((u) => u.id)
  const { data: profiles } = await gate.supabase.from('profiles').select('*').in('id', ids)
  const profileMap = new Map((profiles as ProfileRow[] | null)?.map((p) => [p.id, p]) || [])

  let users = listed.users.map((u) => {
    const p = profileMap.get(u.id)
    return {
      id: u.id,
      email: u.email,
      createdAt: u.created_at,
      lastSignInAt: u.last_sign_in_at,
      emailConfirmedAt: u.email_confirmed_at,
      banned: Boolean((u as { banned_until?: string }).banned_until),
      bannedUntil: (u as { banned_until?: string }).banned_until || null,
      displayName: p?.display_name || u.user_metadata?.display_name || '',
      role: (p?.role || (u.app_metadata?.role === 'admin' ? 'admin' : 'user')) as 'user' | 'admin',
      status: (p?.status || 'active') as 'active' | 'disabled',
      notes: p?.notes || '',
    }
  })

  if (q) {
    users = users.filter(
      (u) =>
        (u.email || '').toLowerCase().includes(q) ||
        (u.displayName || '').toLowerCase().includes(q) ||
        u.id.toLowerCase().includes(q),
    )
  }

  const admins = users.filter((u) => u.role === 'admin').length
  const disabled = users.filter((u) => u.status === 'disabled' || u.banned).length

  return json({
    ok: true,
    page,
    perPage,
    total: listed.total ?? users.length,
    stats: { shown: users.length, admins, disabled },
    users,
  })
}

type Body = {
  action?: string
  userId?: string
  email?: string
  password?: string
  displayName?: string
  role?: 'user' | 'admin'
  status?: 'active' | 'disabled'
  notes?: string
  banned?: boolean
}

/** POST — create user or run admin actions. */
export const onRequestPost = async (context: { request: Request; env: AdminEnv }) => {
  const gate = await requireAdmin(context.request, context.env)
  if (!gate.ok) return gate.response

  const body = (await context.request.json().catch(() => ({}))) as Body
  const action = body.action || 'create'

  if (action === 'create') {
    const email = (body.email || '').trim().toLowerCase()
    const password = body.password || ''
    if (!email || password.length < 6) {
      return json({ ok: false, message: 'Email and password (6+ chars) required' }, 400)
    }
    const { data, error } = await gate.supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { display_name: body.displayName || email.split('@')[0] },
    })
    if (error || !data.user) return json({ ok: false, message: error?.message || 'Create failed' }, 400)
    await gate.supabase.from('profiles').upsert({
      id: data.user.id,
      display_name: body.displayName || email.split('@')[0],
      role: body.role === 'admin' ? 'admin' : 'user',
      status: 'active',
      updated_at: new Date().toISOString(),
    })
    return json({ ok: true, user: { id: data.user.id, email: data.user.email } })
  }

  const userId = body.userId
  if (!userId) return json({ ok: false, message: 'userId required' }, 400)

  if (userId === gate.admin.id && (action === 'delete' || (action === 'setRole' && body.role !== 'admin'))) {
    return json({ ok: false, message: 'You cannot remove your own admin access this way' }, 400)
  }

  if (action === 'delete') {
    const { error } = await gate.supabase.auth.admin.deleteUser(userId)
    if (error) return json({ ok: false, message: error.message }, 400)
    return json({ ok: true })
  }

  if (action === 'setPassword') {
    const password = body.password || ''
    if (password.length < 6) return json({ ok: false, message: 'Password must be at least 6 characters' }, 400)
    const { error } = await gate.supabase.auth.admin.updateUserById(userId, { password })
    if (error) return json({ ok: false, message: error.message }, 400)
    return json({ ok: true, message: 'Password updated' })
  }

  if (action === 'setRole') {
    const role = body.role === 'admin' ? 'admin' : 'user'
    const { error: pErr } = await gate.supabase.from('profiles').upsert({
      id: userId,
      role,
      updated_at: new Date().toISOString(),
    })
    if (pErr) return json({ ok: false, message: pErr.message }, 400)
    await gate.supabase.auth.admin.updateUserById(userId, { app_metadata: { role } })
    return json({ ok: true, role })
  }

  if (action === 'setStatus') {
    const status = body.status === 'disabled' ? 'disabled' : 'active'
    const { error } = await gate.supabase.from('profiles').upsert({
      id: userId,
      status,
      updated_at: new Date().toISOString(),
    })
    if (error) return json({ ok: false, message: error.message }, 400)
    // Mirror to Auth ban so login is blocked server-side.
    await gate.supabase.auth.admin.updateUserById(userId, {
      ban_duration: status === 'disabled' ? '876000h' : 'none',
    })
    return json({ ok: true, status })
  }

  if (action === 'setBanned') {
    const banned = Boolean(body.banned)
    const { error } = await gate.supabase.auth.admin.updateUserById(userId, {
      ban_duration: banned ? '876000h' : 'none',
    })
    if (error) return json({ ok: false, message: error.message }, 400)
    await gate.supabase.from('profiles').upsert({
      id: userId,
      status: banned ? 'disabled' : 'active',
      updated_at: new Date().toISOString(),
    })
    return json({ ok: true, banned })
  }

  if (action === 'updateProfile') {
    const patch: Record<string, unknown> = { id: userId, updated_at: new Date().toISOString() }
    if (typeof body.displayName === 'string') patch.display_name = body.displayName.trim()
    if (typeof body.notes === 'string') patch.notes = body.notes
    const { error } = await gate.supabase.from('profiles').upsert(patch)
    if (error) return json({ ok: false, message: error.message }, 400)
    if (typeof body.displayName === 'string') {
      await gate.supabase.auth.admin.updateUserById(userId, {
        user_metadata: { display_name: body.displayName.trim() },
      })
    }
    return json({ ok: true })
  }

  if (action === 'sendRecovery') {
    const email = (body.email || '').trim().toLowerCase()
    if (!email) return json({ ok: false, message: 'email required' }, 400)
    // Use anon-capable recovery via admin generateLink for auditability.
    const { data, error } = await gate.supabase.auth.admin.generateLink({
      type: 'recovery',
      email,
    })
    if (error) return json({ ok: false, message: error.message }, 400)
    return json({
      ok: true,
      message: 'Recovery link generated. Prefer mailing it from Supabase Auth; link also returned for admin copy.',
      actionLink: data.properties?.action_link,
    })
  }

  return json({ ok: false, message: `Unknown action: ${action}` }, 400)
}

// Keep import used for bootstrap helpers in sibling routes.
void adminClient
