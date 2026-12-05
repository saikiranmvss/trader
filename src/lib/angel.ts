export type AngelSession = {
  jwtToken: string
  refreshToken?: string
  feedToken?: string
  clientCode: string
  connectedAt: string
  profileName?: string
}

const KEY = 'trader-angel-session'

export function getAngelApiKey() {
  return (import.meta.env.VITE_ANGEL_API_KEY as string | undefined) || ''
}

export function saveAngelSession(session: AngelSession) {
  localStorage.setItem(KEY, JSON.stringify(session))
}

export function readAngelSession(): AngelSession | null {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as AngelSession
    if (!parsed.jwtToken) return null
    return parsed
  } catch {
    return null
  }
}

export function clearAngelSession() {
  localStorage.removeItem(KEY)
}

export function jwtFromSession() {
  return readAngelSession()?.jwtToken || ''
}
