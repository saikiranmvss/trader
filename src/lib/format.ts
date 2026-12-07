export function toNum(v: unknown): number {
  const n = typeof v === 'number' ? v : Number(String(v ?? '').replace(/,/g, ''))
  return Number.isFinite(n) ? n : NaN
}

export function inr(n: number, digits = 2) {
  if (!Number.isFinite(n)) return '—'
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export function money(v: unknown, digits = 2) {
  const n = toNum(v)
  if (!Number.isFinite(n)) return '—'
  return `${n < 0 ? '−' : ''}₹${inr(Math.abs(n), digits)}`
}

export function signedMoney(v: unknown, digits = 2) {
  const n = toNum(v)
  if (!Number.isFinite(n)) return '—'
  const sign = n > 0 ? '+' : n < 0 ? '−' : ''
  return `${sign}₹${inr(Math.abs(n), digits)}`
}

export function pct(n: number, digits = 2) {
  if (!Number.isFinite(n)) return '—'
  const sign = n > 0 ? '+' : n < 0 ? '−' : ''
  return `${sign}${Math.abs(n).toFixed(digits)}%`
}

export function signed(n: number, digits = 2) {
  if (!Number.isFinite(n)) return '—'
  const sign = n > 0 ? '+' : n < 0 ? '−' : ''
  return `${sign}${inr(Math.abs(n), digits)}`
}

export function compact(v: unknown) {
  const n = toNum(v)
  if (!Number.isFinite(n)) return '—'
  if (n >= 1e7) return `${(n / 1e7).toFixed(2)} Cr`
  if (n >= 1e5) return `${(n / 1e5).toFixed(2)} L`
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)} K`
  return String(n)
}

export function timeAgo(iso: string) {
  const t = new Date(iso).getTime()
  if (!Number.isFinite(t)) return ''
  const mins = Math.round((Date.now() - t) / 60000)
  if (mins < 1) return 'Just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.round(mins / 60)
  if (hrs < 24) return `${hrs} hr ago`
  return new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}

export function istNow() {
  return new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  })
}

export function marketSession() {
  const now = new Date(
    new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }),
  )
  const mins = now.getHours() * 60 + now.getMinutes()
  const open = 9 * 60 + 15
  const close = 15 * 60 + 30
  const day = now.getDay()
  if (day === 0 || day === 6) return { label: 'Market closed', open: false }
  if (mins < open) return { label: 'Pre-market', open: false }
  if (mins > close) return { label: 'Market closed', open: false }
  return { label: 'Market open', open: true }
}

export function marketCountdown() {
  const now = new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' }))
  const mins = now.getHours() * 60 + now.getMinutes()
  const open = 9 * 60 + 15
  const close = 15 * 60 + 30
  const day = now.getDay()
  const fmt = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m}m`)
  const weekday = day >= 1 && day <= 5
  if (weekday && mins >= open && mins < close) return `Closes in ${fmt(close - mins)}`
  if (weekday && mins < open) return `Opens in ${fmt(open - mins)}`
  const next = day === 5 || day === 6 ? 'Monday' : day === 0 ? 'Monday' : 'tomorrow'
  return `Opens ${next} at 9:15 AM`
}

type Tone = 'default' | 'buy' | 'sell' | 'warn' | 'accent'

export function orderStatus(raw: unknown): { label: string; tone: Tone } {
  const s = String(raw ?? '').toLowerCase()
  if (s.includes('complete')) return { label: 'Completed', tone: 'buy' }
  if (s.includes('reject')) return { label: 'Rejected', tone: 'sell' }
  if (s.includes('cancel')) return { label: 'Cancelled', tone: 'default' }
  if (s.includes('trigger')) return { label: 'Trigger pending', tone: 'warn' }
  if (s.includes('open') || s.includes('pending')) return { label: 'Open', tone: 'accent' }
  return { label: s ? s[0].toUpperCase() + s.slice(1) : '—', tone: 'default' }
}

export function sideLabel(raw: unknown) {
  return String(raw ?? '').toUpperCase() === 'SELL' ? 'Sell' : 'Buy'
}

export function productLabel(raw: unknown) {
  const p = String(raw ?? '').toUpperCase()
  if (p === 'DELIVERY' || p === 'CNC') return 'Delivery'
  if (p === 'INTRADAY' || p === 'MIS') return 'Intraday'
  if (p === 'CARRYFORWARD' || p === 'NRML') return 'Carry forward'
  return p ? p[0] + p.slice(1).toLowerCase() : '—'
}

export function impactLabel(raw: unknown): { label: string; tone: Tone } {
  const s = String(raw ?? '')
  if (s === 'Bullish') return { label: 'Positive', tone: 'buy' }
  if (s === 'Bearish') return { label: 'Negative', tone: 'sell' }
  if (s === 'Mixed') return { label: 'Mixed', tone: 'warn' }
  return { label: 'Neutral', tone: 'default' }
}
