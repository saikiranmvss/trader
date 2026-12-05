export function inr(n: number, digits = 2) {
  return n.toLocaleString('en-IN', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
}

export function pct(n: number, digits = 2) {
  const sign = n > 0 ? '+' : ''
  return `${sign}${n.toFixed(digits)}%`
}

export function signed(n: number, digits = 2) {
  const sign = n > 0 ? '+' : ''
  return `${sign}${inr(n, digits)}`
}

export function istNow() {
  return new Date().toLocaleTimeString('en-IN', {
    timeZone: 'Asia/Kolkata',
    hour12: false,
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
  if (day === 0 || day === 6) return { label: 'Weekend', open: false }
  if (mins < open) return { label: 'Pre-Open', open: false }
  if (mins > close) return { label: 'Closed', open: false }
  return { label: 'Market Open', open: true }
}
