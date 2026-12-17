import { wardClear, wardStart, pace } from './crew.js?v=13'
import { ahead, bearing, distance } from './world.js?v=13'
export function beginChase(s) {
  const c = s.incident
  if (c?.phase !== 'report' || !s.riding) return
  c.guilty = true
  c.fled = true
  const patrol = { ...ahead(s, s.heading, -7), heading: s.heading }
  s.chase = { c, patrol, track: [{ x: s.x, y: s.y }], duration: 0, gap: 7 }
  s.incident = null
}
// Follow the player's recorded bends rather than cutting across buildings.
export function pursue(s, dt) {
  const t = s.chase,
    p = t.patrol
  t.duration += dt
  if (distance(s, t.track.at(-1)) > 0.8) t.track.push({ x: s.x, y: s.y })
  let budget = dt * Math.min(14, 6 + t.duration * 0.55)
  if (t.duration < 2) budget = 0
  while (budget > 0 && t.track.length) {
    const q = t.track[0],
      d = distance(p, q)
    p.heading = bearing(p, q)
    const travelled = Math.min(d, budget)
    Object.assign(p, ahead(p, p.heading, travelled))
    budget -= travelled
    if (travelled < d || t.track.length === 1) break
    t.track.shift()
  }
  t.gap = distance(s, p)
  if (t.gap < 3.2) return 'caught'
  if (t.gap > 90 || (t.duration >= 20 && t.gap > 25)) return 'escaped'
  if (t.duration >= 40) return 'caught'
}
export function finishChase(s, outcome) {
  const c = s.chase.c
  c.outcome = outcome
  c.phase = 'dispatch'
  c.ms = 0
  s.chase = null
  s.incident = c
}
export function walkCell(c, dx, dy, yaw, dt) {
  if (c.kind === 'group') {
    c.wardMs = (c.wardMs || 0) + dt * 1000
    c.x ??= wardStart.x
    c.z ??= wardStart.z
    pace(c, dt)
    const len = (3.5 * dt) / Math.max(1, Math.hypot(dx, dy))
    const x = c.x + len * (dx * Math.cos(yaw) - dy * Math.sin(yaw))
    const z = c.z + len * (dx * Math.sin(yaw) + dy * Math.cos(yaw))
    if (wardClear(x, c.z, c.pacing)) c.x = x
    if (wardClear(c.x, z, c.pacing)) c.z = z
    return
  }
  const step = (2.1 * dt) / Math.max(1, Math.hypot(dx, dy))
  const x = (c.x ?? 0) + step * (dx * Math.cos(yaw) - dy * Math.sin(yaw))
  const z = (c.z ?? 1.6) + step * (dx * Math.sin(yaw) + dy * Math.cos(yaw))
  if (x > -1 && x < 2.22 && !(x > 0.91 && Math.abs(z) < 0.78)) c.x = x
  if (z > -1.64 && z < 2.2 && !((c.x ?? 0) > 0.91 && Math.abs(z) < 0.78)) c.z = z
}
