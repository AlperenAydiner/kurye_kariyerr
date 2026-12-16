// The working day runs from 06:00 to 06:00. Use the same active clock for court dates.
export const day = 12 * 60 * 1000
export const target = 3
export const bonus = 300
export const fee = 900
export const goal = target * fee + bonus
export const gameDay = (s) => 1 + Math.floor((s.dutyTime || 0) / day)
export const hour = (s) => (6 + (((s.dutyTime || 0) % day) * 24) / day) % 24
export function clock(s) {
  const minutes = Math.floor(((s.dutyTime || 0) * 1440) / day + 360) % 1440
  return [Math.floor(minutes / 60), minutes % 60].map((v) => String(v).padStart(2, '0')).join(':')
}
export function sunlight(s) {
  const h = hour(s)
  const angle = ((h - 6) * Math.PI) / 12
  const elevation = Math.sin(angle)
  const t = Math.max(0, Math.min(1, (elevation + 0.23) / 0.48))
  const night = 1 - t * t * (3 - 2 * t)
  const dusk = Math.max(0, 1 - Math.abs(elevation - 0.045) * 3.7)
  return { night, dusk, angle, elevation }
}
function newShift(s) {
  s.shift = { number: gameDay(s), packages: 0, earnings: 0 }
}
export function initShift(s, startHour = 6) {
  // v8 had a 90-second clock. v9 added daily totals and a six-minute clock.
  // Keep the same game time, completed jobs and hearing dates across upgrades.
  const previousDay = s.dayLength ?? (s.shift ? 360000 : 90000)
  if (s.dutyTime == null) s.dutyTime = (((startHour + 18) % 24) * day) / 24
  else if (previousDay !== day) {
    const factor = day / previousDay
    s.dutyTime *= factor
    for (const c of [s.incident, ...(s.docket || [])]) if (c?.due != null) c.due *= factor
  }
  s.dayLength = day
  if (!s.shift) newShift(s)
}
export function rollover(s) {
  if (s.shift.number === gameDay(s)) return false
  s.previousShift = s.shift
  newShift(s)
  return true
}
export function reward(s, packagePay) {
  const premium = ++s.shift.packages === target ? bonus : 0
  const amount = packagePay + premium
  s.shift.earnings += amount
  s.money += amount
  s.count++
  return { amount, premium }
}
