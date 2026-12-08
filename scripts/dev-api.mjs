/**
 * Local stand-in for Cloudflare Pages Functions during `vite` dev.
 * Mirrors /api/angel/login, /api/angel/refresh, /api/angel/proxy, /api/news
 */
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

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
    send(res, 404, { status: false, message: 'Not found' })
  } catch (e) {
    send(res, 500, { status: false, message: e instanceof Error ? e.message : 'error' })
  }
})

server.listen(PORT, () => {
  console.log(`Local API on http://127.0.0.1:${PORT}`)
})
