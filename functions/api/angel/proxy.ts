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

  const allowed = [
    '/rest/secure/angelbroking/user/v1/getProfile',
    '/rest/secure/angelbroking/user/v1/getRMS',
    '/rest/secure/angelbroking/portfolio/v1/getHolding',
    '/rest/secure/angelbroking/portfolio/v1/getAllHolding',
    '/rest/secure/angelbroking/order/v1/getPosition',
    '/rest/secure/angelbroking/order/v1/getOrderBook',
    '/rest/secure/angelbroking/order/v1/getTradeBook',
    '/rest/secure/angelbroking/order/v1/placeOrder',
    '/rest/secure/angelbroking/order/v1/modifyOrder',
    '/rest/secure/angelbroking/order/v1/cancelOrder',
    '/rest/secure/angelbroking/order/v1/getLtpData',
    '/rest/secure/angelbroking/order/v1/searchScrip',
    '/rest/secure/angelbroking/market/v1/quote',
    '/rest/secure/angelbroking/historical/v1/getCandleData',
    '/rest/secure/angelbroking/marketData/v1/gainersLosers',
    '/rest/secure/angelbroking/marketData/v1/nseIntraday',
    '/rest/secure/angelbroking/marketData/v1/bseIntraday',
  ]

  if (!body.path || !allowed.includes(body.path)) {
    return json({ status: false, message: 'Path not allowed', allowed }, 400)
  }

  const method = (body.method || (body.payload ? 'POST' : 'GET')).toUpperCase()
  let path = body.path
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
        body.path.includes('placeOrder') ||
        body.path.includes('modifyOrder') ||
        body.path.includes('cancelOrder')
          ? 'Angel may reject orders if Cloudflare egress IP ≠ your registered static IP'
          : undefined,
    },
    200,
  )
}
