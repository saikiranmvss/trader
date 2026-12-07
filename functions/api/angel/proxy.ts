import { angelFetch, json, preflight, type AngelEnv } from '../../_lib/angel'

/**
 * Generic authenticated Angel proxy.
 * Body: { path, method?, payload? }
 * Headers: x-angel-jwt (required), optional x-angel-api-key
 */
export const onRequestOptions = async () => preflight()

export const onRequestPost = async (context: { request: Request; env: AngelEnv }) => {
  const jwt = context.request.headers.get('x-angel-jwt') || ''
  const apiKey =
    context.request.headers.get('x-angel-api-key') || context.env.ANGEL_API_KEY || ''
  if (!apiKey) return json({ status: false, message: 'Missing API key' }, 400)
  if (!jwt) return json({ status: false, message: 'Missing x-angel-jwt' }, 401)

  const body = (await context.request.json().catch(() => ({}))) as {
    path?: string
    method?: string
    payload?: unknown
  }

  const allowed =
    typeof body.path === 'string' &&
    !body.path.includes('..') &&
    (body.path.startsWith('/rest/secure/angelbroking/') ||
      body.path === '/rest/auth/angelbroking/jwt/v1/generateTokens')

  if (!allowed) {
    return json({ status: false, message: 'Path not allowed' }, 400)
  }
  const target = body.path as string

  const method = (body.method || (body.payload ? 'POST' : 'GET')).toUpperCase()
  let path = target
  if (method === 'GET' && body.payload && typeof body.payload === 'object') {
    const qs = new URLSearchParams(
      Object.entries(body.payload as Record<string, string>).map(([k, v]) => [k, String(v)]),
    ).toString()
    if (qs) path = `${path}?${qs}`
  }
  const result = await angelFetch(path, {
    method,
    apiKey,
    jwt,
    body: method === 'GET' ? undefined : body.payload ?? {},
    publicIp: context.env.ANGEL_CLIENT_PUBLIC_IP || '127.0.0.1',
  })


  return json(
    {
      ...(typeof result.data === 'object' && result.data ? result.data : { data: result.data }),
      _httpStatus: result.httpStatus,
      _note:
        target.includes('placeOrder') ||
        target.includes('modifyOrder') ||
        target.includes('cancelOrder')
          ? 'Angel may reject orders if Cloudflare egress IP ≠ your registered static IP'
          : undefined,
    },
    200,
  )
}
