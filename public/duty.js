import { day, gameDay, hour, rollover } from './shift.js?v=10'
import { distance, homes, point } from './world.js?v=12'

export const estateEntrance = homes.find(
  (h) => h.address.startsWith('Aşkabat') && h.number === '15',
)
export const residence = homes.find((h) => h.number === '44' && h.address.startsWith('Aşkabat'))
export const bed = point(0, -0.88)
export const closed = (s) => hour(s) >= 2 && hour(s) < 6
export const offDuty = (s) => ['offline', 'homebound', 'rest', 'awake'].includes(s.stage)

// Accepted orders stay intact at closing time, even if the player finishes after 06:00.
export function closingPlan(s) {
  if (!closed(s) || offDuty(s) || s.afterOrder) return null
  return ['wait', 'offer'].includes(s.stage) ? 'now' : 'after'
}

export function sleepUntilMorning(s) {
  s.dutyTime = gameDay(s) * day
  rollover(s)
}

export function routeLength(start, points) {
  let metres = 0
  for (const p of points) {
    metres += distance(start, p)
    start = p
  }
  return metres
}
export function distanceText(metres) {
  return metres < 100
    ? Math.ceil(metres) + ' m'
    : (metres / 1000).toFixed(2).replace('.', ',') + ' km'
}
