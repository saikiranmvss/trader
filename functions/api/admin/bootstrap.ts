import { adminClient, json, preflight, supabaseUrl, type AdminEnv } from '../../_lib/supabaseAdmin'

/**
 * One-time / idempotent admin ensure.
 * Protected by BOOTSTRAP_SECRET (Pages secret) — not for public signup.
 * Body: { secret, email?, password? }
 */
export const onRequestOptions = async () => preflight()

export const onRequestPost = async (context: { request: Request; env: AdminEnv & { BOOTSTRAP_SECRET?: string } }) => {
  const body = (await context.request.json().catch(() => ({}))) as {
    secret?: string
    email?: string
    password?: string
  }

  const expected = context.env.BOOTSTRAP_SECRET || ''
  if (!expected || body.secret !== expected) {
    return json({ ok: false, message: 'Invalid bootstrap secret' }, 403)
  }

  const supabase = adminClient(context.env)
  if (!supabase) {
    return json(
      {
        ok: false,
        message: 'Set SUPABASE_URL (or VITE_SUPABASE_URL) and SUPABASE_SERVICE_ROLE_KEY first',
        urlConfigured: Boolean(supabaseUrl(context.env)),
      },
      503,
    )
  }

  const email = (body.email || context.env.ADMIN_EMAIL || 'admin@cloudteor.com').trim().toLowerCase()
  const password = body.password || 'TraderAdmin!2026'

  const { data: listed } = await supabase.auth.admin.listUsers({ page: 1, perPage: 200 })
  const existing = listed?.users?.find((u) => (u.email || '').toLowerCase() === email)

  let userId = existing?.id
  if (!userId) {
    const { data, error } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      app_metadata: { role: 'admin' },
      user_metadata: { display_name: 'Admin' },
    })
    if (error || !data.user) return json({ ok: false, message: error?.message || 'Create failed' }, 400)
    userId = data.user.id
  } else {
    await supabase.auth.admin.updateUserById(userId, {
      password,
      email_confirm: true,
      app_metadata: { role: 'admin' },
      ban_duration: 'none',
    })
  }

  await supabase.from('profiles').upsert({
    id: userId,
    display_name: 'Admin',
    role: 'admin',
    status: 'active',
    notes: 'Bootstrap admin',
    updated_at: new Date().toISOString(),
  })

  return json({
    ok: true,
    email,
    userId,
    message: existing
      ? 'Existing admin ensured (password reset to the provided/default value). Change it after login.'
      : 'Admin account created. Change the password after first login.',
  })
}
