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

export async function apiGainersLosers(jwt: string, datatype = 'PercPriceGainers') {
  return apiAngel(jwt, '/rest/secure/angelbroking/marketData/v1/gainersLosers', { datatype }, 'POST')
}
