import { angelFetch, json, preflight, type AngelEnv } from '../../_lib/angel'

type Body = {
  clientCode?: string
  password?: string
  totp?: string
  apiKey?: string
}

export const onRequestOptions = async () => preflight()

export const onRequestPost = async (context: { request: Request; env: AngelEnv }) => {
  const body = (await context.request.json().catch(() => ({}))) as Body
  const apiKey = body.apiKey || context.env.ANGEL_API_KEY
  if (!apiKey) return json({ status: false, message: 'Missing ANGEL_API_KEY' }, 400)
  if (!body.clientCode || !body.password || !body.totp) {
    return json({ status: false, message: 'clientCode, password (PIN), totp required' }, 400)
  }

  const result = await angelFetch('/rest/auth/angelbroking/user/v1/loginByPassword', {
    apiKey,
    publicIp: context.env.ANGEL_CLIENT_PUBLIC_IP || '127.0.0.1',
    body: {
      clientcode: body.clientCode,
      password: body.password,
      totp: body.totp,
    },
  })

  return json(result.data, result.httpStatus >= 400 ? result.httpStatus : 200)
}
