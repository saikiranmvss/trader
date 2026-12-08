import { angelFetch, json, preflight, type AngelEnv } from '../../_lib/angel'

/**
 * Renew Angel JWT for the same trading day using refreshToken only.
 * Does not accept or return PIN/TOTP. Tokens stay on the client — never stored in Supabase.
 */
export const onRequestOptions = async () => preflight()

export const onRequestPost = async (context: { request: Request; env: AngelEnv }) => {
  const body = (await context.request.json().catch(() => ({}))) as {
    refreshToken?: string
    apiKey?: string
  }
  const apiKey = body.apiKey || context.env.ANGEL_API_KEY
  if (!apiKey) return json({ status: false, message: 'Missing ANGEL_API_KEY' }, 400)
  if (!body.refreshToken) return json({ status: false, message: 'refreshToken required' }, 400)

  const result = await angelFetch('/rest/auth/angelbroking/jwt/v1/generateTokens', {
    apiKey,
    publicIp: context.env.ANGEL_CLIENT_PUBLIC_IP || '127.0.0.1',
    body: { refreshToken: body.refreshToken },
  })

  return json(result.data, result.httpStatus >= 400 ? result.httpStatus : 200)
}
