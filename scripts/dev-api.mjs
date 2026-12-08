/**
 * Local stand-in for Cloudflare Pages Functions during `vite` dev.
 * Mirrors /api/angel/*, /api/news, /api/admin/*
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const env = {}
for (const line of fs.readFileSync(path.join(root, '.env'), 'utf8').split(/\r?\n/)) {
  if (!line || line.startsWith('#') || !line.includes('=')) continue
  const i = line.indexOf('=')
  env[line.slice(0, i).trim()] = line.slice(i + 1).trim()
}

const ANGEL_ROOT = 'https://apiconnect.angelone.in'
const PORT = 8788

function headers(apiKey, jwt, publicIp = '127.0.0.1') {
  const h = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-UserType': 'USER',
    'X-SourceID': 'WEB',
    'X-ClientLocalIP': '127.0.0.1',
    'X-ClientPublicIP': publicIp,
    'X-MACAddress': '00:00:00:00:00:00',
    'X-PrivateKey': apiKey,
  }
  if (jwt) h.Authorization = jwt.startsWith('Bearer ') ? jwt : `Bearer ${jwt}`
  return h
}

async function angel(pathName, { apiKey, jwt, body, method }) {
  const res = await fetch(`${ANGEL_ROOT}${pathName}`, {
    method: method || (body ? 'POST' : 'GET'),
    headers: headers(apiKey, jwt, env.ANGEL_CLIENT_PUBLIC_IP || '127.0.0.1'),
    body: body ? JSON.stringify(body) : undefined,
  })
  return { status: res.status, data: await res.json().catch(() => ({})) }
}

function send(res, status, data) {
  res.writeHead(status, {
    'content-type': 'application/json',
    'access-control-allow-origin': '*',
    'access-control-allow-headers': '*',
    'access-control-allow-methods': 'GET,POST,OPTIONS',
  })
  res.end(JSON.stringify(data))
}

async function readBody(req) {
  const chunks = []
  for await (const c of req) chunks.push(c)
  const raw = Buffer.concat(chunks).toString('utf8')
  try {
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

// reuse news parser by dynamic import of built logic — inline minimal
async function newsHandler() {
  const feeds = [
    ['Moneycontrol', 'https://www.moneycontrol.com/rss/latestnews.xml'],
    ['Economic Times', 'https://economictimes.indiatimes.com/markets/rssfeeds/1977021501.cms'],
    ['BBC Business', 'https://feeds.bbci.co.uk/news/business/rss.xml'],
  ]
  const items = []
  for (const [source, url] of feeds) {
    try {
      const res = await fetch(url, { headers: { 'user-agent': 'TRADER-DEV/1.0' } })
      const xml = await res.text()
      for (const chunk of xml.split(/<item[\s>]/i).slice(1, 10)) {
        const title = (chunk.match(/<title[^>]*>([\s\S]*?)<\/title>/i) || [])[1]?.replace(/<[^>]+>/g, '').trim()
        const desc = (chunk.match(/<description[^>]*>([\s\S]*?)<\/description>/i) || [])[1]?.replace(/<[^>]+>/g, '').trim() || ''
        if (!title) continue
        items.push({
          id: `${source}-${title.slice(0, 20)}`,
          time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: false }),
          source,
          headline: title.replace(/^<!\[CDATA\[|\]\]>$/g, ''),
          summary: desc.slice(0, 240),
          link: '',
          impact: /surge|rally|gain|cut/i.test(title) ? 'Bullish' : /fall|crash|war|hike/i.test(title) ? 'Bearish' : 'Mixed',
          confidence: 60,
          entities: [],
          sectors: [],
          helped: [],
          hurt: [],
          related: [],
        })
      }
    } catch {
      /* skip feed */
    }
  }
  return { status: true, data: items, count: items.length }
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') return send(res, 200, { ok: true })
  const url = new URL(req.url || '/', `http://127.0.0.1:${PORT}`)

  try {
    if (url.pathname.startsWith('/api/market/') && req.method === 'GET') {
      const upstream = await fetch(`https://trader.cloudteor.com${url.pathname}${url.search}`)
      return send(res, upstream.status, await upstream.json().catch(() => ({ status: false })))
    }
    if (url.pathname === '/api/news' && req.method === 'GET') {
      return send(res, 200, await newsHandler())
    }
    if (url.pathname === '/api/angel/login' && req.method === 'POST') {
      const body = await readBody(req)
      const apiKey = body.apiKey || env.VITE_ANGEL_API_KEY || env.ANGEL_API_KEY
      const out = await angel('/rest/auth/angelbroking/user/v1/loginByPassword', {
        apiKey,
        body: { clientcode: body.clientCode, password: body.password, totp: body.totp },
      })
      return send(res, 200, out.data)
    }
    if (url.pathname === '/api/angel/refresh' && req.method === 'POST') {
      const body = await readBody(req)
      const apiKey = body.apiKey || env.VITE_ANGEL_API_KEY || env.ANGEL_API_KEY
      if (!body.refreshToken) return send(res, 400, { status: false, message: 'refreshToken required' })
      const out = await angel('/rest/auth/angelbroking/jwt/v1/generateTokens', {
        apiKey,
        body: { refreshToken: body.refreshToken },
      })
      return send(res, 200, out.data)
    }
    if (url.pathname === '/api/angel/proxy' && req.method === 'POST') {
      const body = await readBody(req)
      const jwt = req.headers['x-angel-jwt']
      const apiKey = req.headers['x-angel-api-key'] || env.VITE_ANGEL_API_KEY || env.ANGEL_API_KEY
      const ok =
        typeof body.path === 'string' &&
        !body.path.includes('..') &&
        (body.path.startsWith('/rest/secure/angelbroking/') || body.path === '/rest/auth/angelbroking/jwt/v1/generateTokens')
      if (!ok) return send(res, 400, { status: false, message: 'Path not allowed' })
      const method = (body.method || (body.payload ? 'POST' : 'GET')).toUpperCase()
      const out = await angel(body.path, {
        apiKey,
        jwt,
        method,
        body: method === 'GET' ? undefined : body.payload ?? {},
      })
      return send(res, 200, out.data)
    }

    // ---- Admin (service role; mirrors Cloudflare functions) ----
    if (url.pathname.startsWith('/api/admin/')) {
      const sbUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL
      const serviceKey = env.SUPABASE_SERVICE_ROLE_KEY
      if (!sbUrl || !serviceKey) {
        return send(res, 503, {
          ok: false,
          message: 'Set SUPABASE_SERVICE_ROLE_KEY (and URL) in .env for local admin API',
        })
      }
      const supabase = createClient(sbUrl, serviceKey, {
        auth: { autoRefreshToken: false, persistSession: false },
      })
      const authHeader = req.headers.authorization || ''
      const jwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : ''
      if (url.pathname === '/api/admin/bootstrap' && req.method === 'POST') {
        const body = await readBody(req)
        if (!env.BOOTSTRAP_SECRET || body.secret !== env.BOOTSTRAP_SECRET) {
          return send(res, 403, { ok: false, message: 'Invalid bootstrap secret' })
        }
        const email = (body.email || env.ADMIN_EMAIL || 'admin@cloudteor.com').trim().toLowerCase()
        const password = body.password || env.ADMIN_PASSWORD || 'TraderAdmin!2026'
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
          if (error || !data.user) return send(res, 400, { ok: false, message: error?.message || 'Create failed' })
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
        return send(res, 200, { ok: true, email, userId })
      }

      if (!jwt) return send(res, 401, { ok: false, message: 'Missing Authorization bearer token' })
      const { data: userData, error: userErr } = await supabase.auth.getUser(jwt)
      if (userErr || !userData.user) return send(res, 401, { ok: false, message: 'Invalid session' })
      const { data: profile } = await supabase.from('profiles').select('role, status').eq('id', userData.user.id).maybeSingle()
      const bootstrapAdmin = (env.ADMIN_EMAIL || 'admin@cloudteor.com').toLowerCase()
      const isAdmin =
        profile?.role === 'admin' ||
        userData.user.app_metadata?.role === 'admin' ||
        (userData.user.email || '').toLowerCase() === bootstrapAdmin
      if (!isAdmin || profile?.status === 'disabled') {
        return send(res, 403, { ok: false, message: 'Admin access required' })
      }

      if (url.pathname === '/api/admin/users' && req.method === 'GET') {
        const page = Math.max(1, Number(url.searchParams.get('page') || 1))
        const perPage = Math.min(100, Math.max(1, Number(url.searchParams.get('perPage') || 50)))
        const q = (url.searchParams.get('q') || '').trim().toLowerCase()
        const { data: listed, error } = await supabase.auth.admin.listUsers({ page, perPage })
        if (error) return send(res, 400, { ok: false, message: error.message })
        const ids = listed.users.map((u) => u.id)
        const { data: profiles } = await supabase.from('profiles').select('*').in('id', ids)
        const profileMap = new Map((profiles || []).map((p) => [p.id, p]))
        let users = listed.users.map((u) => {
          const p = profileMap.get(u.id)
          return {
            id: u.id,
            email: u.email,
            createdAt: u.created_at,
            lastSignInAt: u.last_sign_in_at,
            emailConfirmedAt: u.email_confirmed_at,
            banned: Boolean(u.banned_until),
            bannedUntil: u.banned_until || null,
            displayName: p?.display_name || u.user_metadata?.display_name || '',
            role: p?.role || (u.app_metadata?.role === 'admin' ? 'admin' : 'user'),
            status: p?.status || 'active',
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
        return send(res, 200, {
          ok: true,
          page,
          perPage,
          total: listed.total ?? users.length,
          stats: {
            shown: users.length,
            admins: users.filter((u) => u.role === 'admin').length,
            disabled: users.filter((u) => u.status === 'disabled' || u.banned).length,
          },
          users,
        })
      }

      if (url.pathname === '/api/admin/users' && req.method === 'POST') {
        const body = await readBody(req)
        const action = body.action || 'create'
        if (action === 'create') {
          const email = (body.email || '').trim().toLowerCase()
          const password = body.password || ''
          if (!email || password.length < 6) return send(res, 400, { ok: false, message: 'Email and password required' })
          const { data, error } = await supabase.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: { display_name: body.displayName || email.split('@')[0] },
          })
          if (error || !data.user) return send(res, 400, { ok: false, message: error?.message || 'Create failed' })
          await supabase.from('profiles').upsert({
            id: data.user.id,
            display_name: body.displayName || email.split('@')[0],
            role: body.role === 'admin' ? 'admin' : 'user',
            status: 'active',
            updated_at: new Date().toISOString(),
          })
          return send(res, 200, { ok: true, user: { id: data.user.id, email: data.user.email } })
        }
        const userId = body.userId
        if (!userId) return send(res, 400, { ok: false, message: 'userId required' })
        if (userId === userData.user.id && (action === 'delete' || (action === 'setRole' && body.role !== 'admin'))) {
          return send(res, 400, { ok: false, message: 'You cannot remove your own admin access this way' })
        }
        if (action === 'delete') {
          const { error } = await supabase.auth.admin.deleteUser(userId)
          if (error) return send(res, 400, { ok: false, message: error.message })
          return send(res, 200, { ok: true })
        }
        if (action === 'setPassword') {
          if ((body.password || '').length < 6) return send(res, 400, { ok: false, message: 'Password too short' })
          const { error } = await supabase.auth.admin.updateUserById(userId, { password: body.password })
          if (error) return send(res, 400, { ok: false, message: error.message })
          return send(res, 200, { ok: true })
        }
        if (action === 'setRole') {
          const role = body.role === 'admin' ? 'admin' : 'user'
          await supabase.from('profiles').upsert({ id: userId, role, updated_at: new Date().toISOString() })
          await supabase.auth.admin.updateUserById(userId, { app_metadata: { role } })
          return send(res, 200, { ok: true, role })
        }
        if (action === 'setStatus' || action === 'setBanned') {
          const disabled = action === 'setBanned' ? Boolean(body.banned) : body.status === 'disabled'
          await supabase.auth.admin.updateUserById(userId, { ban_duration: disabled ? '876000h' : 'none' })
          await supabase.from('profiles').upsert({
            id: userId,
            status: disabled ? 'disabled' : 'active',
            updated_at: new Date().toISOString(),
          })
          return send(res, 200, { ok: true })
        }
        if (action === 'updateProfile') {
          await supabase.from('profiles').upsert({
            id: userId,
            display_name: body.displayName,
            notes: body.notes,
            updated_at: new Date().toISOString(),
          })
          return send(res, 200, { ok: true })
        }
        return send(res, 400, { ok: false, message: `Unknown action: ${action}` })
      }
    }

    send(res, 404, { status: false, message: 'Not found' })
  } catch (e) {
    send(res, 500, { status: false, message: e instanceof Error ? e.message : 'error' })
  }
})

server.listen(PORT, () => {
  console.log(`Local API on http://127.0.0.1:${PORT}`)
})
