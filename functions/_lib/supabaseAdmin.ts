import { createClient, type SupabaseClient, type User } from '@supabase/supabase-js'

export type AdminEnv = {
  SUPABASE_URL?: string
  VITE_SUPABASE_URL?: string
  SUPABASE_SERVICE_ROLE_KEY?: string
  ADMIN_EMAIL?: string
}

export type ProfileRow = {
  id: string
  display_name: string | null
  role: 'user' | 'admin'
  status: 'active' | 'disabled'
  notes: string | null
  created_at?: string
  updated_at?: string
}

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type, authorization',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
    },
  })
}

export function preflight() {
  return json({ ok: true })
}

export function supabaseUrl(env: AdminEnv) {
  return env.SUPABASE_URL || env.VITE_SUPABASE_URL || ''
}

export function adminClient(env: AdminEnv): SupabaseClient | null {
  const url = supabaseUrl(env)
  const key = env.SUPABASE_SERVICE_ROLE_KEY || ''
  if (!url || !key || url.includes('YOUR_PROJECT')) return null
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  })
}

export async function requireAdmin(
  request: Request,
  env: AdminEnv,
): Promise<{ ok: true; admin: User; supabase: SupabaseClient } | { ok: false; response: Response }> {
  const supabase = adminClient(env)
  if (!supabase) {
    return {
      ok: false,
      response: json(
        {
          ok: false,
          message:
            'Admin API not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY as Cloudflare Pages secrets.',
        },
        503,
      ),
    }
  }

  const auth = request.headers.get('authorization') || ''
  const jwt = auth.startsWith('Bearer ') ? auth.slice(7).trim() : ''
  if (!jwt) return { ok: false, response: json({ ok: false, message: 'Missing Authorization bearer token' }, 401) }

  const { data, error } = await supabase.auth.getUser(jwt)
  if (error || !data.user) {
    return { ok: false, response: json({ ok: false, message: 'Invalid session' }, 401) }
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role, status')
    .eq('id', data.user.id)
    .maybeSingle()

  const email = (data.user.email || '').toLowerCase()
  const bootstrapAdmin = (env.ADMIN_EMAIL || 'admin@cloudteor.com').toLowerCase()
  const isAdmin =
    profile?.role === 'admin' ||
    data.user.app_metadata?.role === 'admin' ||
    email === bootstrapAdmin

  if (!isAdmin || profile?.status === 'disabled') {
    return { ok: false, response: json({ ok: false, message: 'Admin access required' }, 403) }
  }

  return { ok: true, admin: data.user, supabase }
}
