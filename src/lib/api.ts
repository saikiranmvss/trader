import { getAngelApiKey } from './angel'

async function parse(res: Response) {
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

export async function apiLoginAngel(input: {
  clientCode: string
  password: string
  totp: string
  apiKey?: string
}) {
  return parse(
    await fetch('/api/angel/login', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        clientCode: input.clientCode,
        password: input.password,
        totp: input.totp,
        apiKey: input.apiKey || getAngelApiKey(),
      }),
    }),
  )
}

export async function apiAngel(
  jwt: string,
  path: string,
  payload?: unknown,
  method?: string,
) {
  return parse(
    await fetch('/api/angel/proxy', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-angel-jwt': jwt,
        'x-angel-api-key': getAngelApiKey(),
      },
      body: JSON.stringify({ path, payload, method }),
    }),
  )
}

export async function apiNews() {
  return parse(await fetch('/api/news'))
}

export async function apiQuotes(jwt: string, exchangeTokens: Record<string, string[]>) {
  return apiAngel(jwt, '/rest/secure/angelbroking/market/v1/quote', {
    mode: 'FULL',
    exchangeTokens,
  })
}

export async function apiHoldings(jwt: string) {
  return apiAngel(jwt, '/rest/secure/angelbroking/portfolio/v1/getHolding', {}, 'GET')
}

export async function apiPositions(jwt: string) {
  return apiAngel(jwt, '/rest/secure/angelbroking/order/v1/getPosition', {}, 'GET')
}

export async function apiOrders(jwt: string) {
  return apiAngel(jwt, '/rest/secure/angelbroking/order/v1/getOrderBook', {}, 'GET')
}

export async function apiTrades(jwt: string) {
  return apiAngel(jwt, '/rest/secure/angelbroking/order/v1/getTradeBook', {}, 'GET')
}

export async function apiProfile(jwt: string) {
  return apiAngel(jwt, '/rest/secure/angelbroking/user/v1/getProfile', {}, 'GET')
}

export async function apiRms(jwt: string) {
  return apiAngel(jwt, '/rest/secure/angelbroking/user/v1/getRMS', {}, 'GET')
}

export async function apiPlaceOrder(jwt: string, order: Record<string, string>) {
  return apiAngel(jwt, '/rest/secure/angelbroking/order/v1/placeOrder', order, 'POST')
}

export async function apiCancelOrder(jwt: string, orderid: string, variety = 'NORMAL') {
  return apiAngel(jwt, '/rest/secure/angelbroking/order/v1/cancelOrder', { variety, orderid }, 'POST')
}

export async function apiCandles(
  jwt: string,
  input: {
    exchange: string
    symboltoken: string
    interval: string
    fromdate: string
    todate: string
  },
) {
  return apiAngel(jwt, '/rest/secure/angelbroking/historical/v1/getCandleData', input, 'POST')
}

export async function apiGainersLosers(jwt: string, datatype = 'PercPriceGainers', expirytype = 'NEAR') {
  return apiAngel(jwt, '/rest/secure/angelbroking/marketData/v1/gainersLosers', { datatype, expirytype }, 'POST')
}

export async function apiModifyOrder(jwt: string, order: Record<string, string>) {
  return apiAngel(jwt, '/rest/secure/angelbroking/order/v1/modifyOrder', order, 'POST')
}

export async function apiConvertPosition(jwt: string, body: Record<string, string>) {
  return apiAngel(jwt, '/rest/secure/angelbroking/order/v1/convertPosition', body, 'POST')
}

export async function apiPutCallRatio(jwt: string) {
  return apiAngel(jwt, '/rest/secure/angelbroking/marketData/v1/putCallRatio', undefined, 'GET')
}

export async function apiOIBuildup(jwt: string, datatype: string, expirytype = 'NEAR') {
  return apiAngel(jwt, '/rest/secure/angelbroking/marketData/v1/OIBuildup', { datatype, expirytype }, 'POST')
}

export async function apiGttList(jwt: string) {
  return apiAngel(
    jwt,
    '/rest/secure/angelbroking/gtt/v1/ruleList',
    { status: ['NEW', 'CANCELLED', 'ACTIVE', 'SENTTOEXCHANGE', 'FORALL'], page: 1, count: 50 },
    'POST',
  )
}

export async function apiGttCreate(jwt: string, rule: Record<string, string | number>) {
  return apiAngel(jwt, '/rest/secure/angelbroking/gtt/v1/createRule', rule, 'POST')
}

export async function apiGttCancel(jwt: string, rule: { id: string; symboltoken: string; exchange: string }) {
  return apiAngel(jwt, '/rest/secure/angelbroking/gtt/v1/cancelRule', rule, 'POST')
}

export async function apiEstimateCharges(jwt: string, orders: Record<string, string | number>[]) {
  return apiAngel(jwt, '/rest/secure/angelbroking/brokerage/v1/estimateCharges', { orders }, 'POST')
}

/** Same-day token renew. Uses refreshToken only (no PIN/TOTP). Kept client-side — never synced to Supabase. */
export async function apiRefreshSession(_jwt: string, refreshToken: string) {
  return parse(
    await fetch('/api/angel/refresh', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ refreshToken, apiKey: getAngelApiKey() }),
    }),
  )
}

/** Angel accepts at most 50 tokens per quote request. */
export async function apiQuotesBatched(
  jwt: string,
  items: { exchange: string; token: string }[],
  mode: 'FULL' | 'OHLC' | 'LTP' = 'FULL',
) {
  const rows: any[] = []
  let error = ''
  for (let i = 0; i < items.length; i += 50) {
    const chunk = items.slice(i, i + 50)
    const exchangeTokens: Record<string, string[]> = {}
    for (const it of chunk) (exchangeTokens[it.exchange] ||= []).push(it.token)
    const res = await apiAngel(jwt, '/rest/secure/angelbroking/market/v1/quote', { mode, exchangeTokens })
    const body = res.data as any
    const fetched = body?.data?.fetched
    if (Array.isArray(fetched)) rows.push(...fetched)
    else error = body?.message || body?.errorcode || 'Quote request failed'
  }
  return { rows, error }
}
