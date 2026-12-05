export const ANGEL_ROOT = 'https://apiconnect.angelone.in'

export type AngelEnv = {
  ANGEL_API_KEY?: string
  ANGEL_CLIENT_PUBLIC_IP?: string
}

export function angelHeaders(apiKey: string, jwt?: string, publicIp = '127.0.0.1') {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    'X-UserType': 'USER',
    'X-SourceID': 'WEB',
    'X-ClientLocalIP': '127.0.0.1',
    'X-ClientPublicIP': publicIp,
    'X-MACAddress': '00:00:00:00:00:00',
    'X-PrivateKey': apiKey,
  }
  if (jwt) headers.Authorization = jwt.startsWith('Bearer ') ? jwt : `Bearer ${jwt}`
  return headers
}

export async function angelFetch(
  path: string,
  opts: {
    method?: string
    apiKey: string
    jwt?: string
    body?: unknown
    publicIp?: string
  },
) {
  const res = await fetch(`${ANGEL_ROOT}${path}`, {
    method: opts.method || (opts.body ? 'POST' : 'GET'),
    headers: angelHeaders(opts.apiKey, opts.jwt, opts.publicIp),
    body: opts.body ? JSON.stringify(opts.body) : undefined,
  })
  const text = await res.text()
  let data: unknown = null
  try {
    data = text ? JSON.parse(text) : null
  } catch {
    data = { raw: text }
  }
  return { httpStatus: res.status, data }
}

export function json(data: unknown, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'access-control-allow-origin': '*',
      'access-control-allow-headers': 'content-type, authorization, x-angel-jwt, x-angel-api-key',
      'access-control-allow-methods': 'GET,POST,OPTIONS',
    },
  })
}

export function preflight() {
  return json({ ok: true })
}
