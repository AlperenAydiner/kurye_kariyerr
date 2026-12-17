// Local coordinates in metres. The city bike stays at the same entrance on return.
export const estateName = 'Vadi Park Sitesi'
export const gates = { x: 0, y: 7 }
export const slot = { x: -3.4, y: 2.8 }
export const guard = { x: 1.8, y: 1.1 }
export const blocks = ['A', 'B', 'C', 'D'].map((name, i) => ({
  name,
  x: i % 2 ? 19 : -19,
  y: i < 2 ? -34 : -72,
  floors: 25,
}))
export function estateOrder(index) {
  return { block: (index + 2) % 4, floor: 1 + ((index * 7 + 24) % 25), door: index % 3 }
}
export const blockName = (s) => blocks[s.order.block].name + ' Blok'
export const inEstate = (s) => s.scene === 'estate'
export function grounds(x, y) {
  if (y > 0.45) return y < 22 && Math.abs(x) < 6.6 && (x - guard.x) ** 2 + (y - guard.y) ** 2 > 0.44
  if (y > -5) return Math.abs(x) < 1.32
  if (y < -76) return false
  if (Math.abs(x) < 3.3) return true
  return Math.abs(x) < 23 && [-34, -72].some((z) => y >= z - 0.45 && y <= z + 7.5)
}
export function gatePass(s, x, y) {
  if (!grounds(x, y)) return false
  if (s.riding) return y > 2 && Math.abs(x) < 5.6
  if (!s.site?.allowed && y < 0.65) return false
  return true
}
// Use the pedestrian gate and follow the paved spine between the four towers.
export function gardenRoute(a, b) {
  const points = []
  function add(x, y) {
    const p = points.at(-1) || a
    if (Math.hypot(x - p.x, y - p.y) > 0.02) points.push({ x, y })
  }
  function branch(p) {
    if (p.y > 0.45) return 3
    if (Math.abs(p.x) < 3.3) return p.y
    return p.y < -50 ? -68 : -30
  }
  const from = branch(a),
    to = branch(b)
  if (from === to && from < 0) return [b]
  if (a.y > 0.45 && b.y > 0.45) {
    if (Math.min(a.y, b.y) < 2 && (a.x - guard.x) * (b.x - guard.x) < 0) {
      add(a.x, 2.5)
      add(b.x, 2.5)
    }
  } else if (from !== to || Math.abs(a.x) > 3.3 || Math.abs(b.x) > 3.3) {
    if (a.y > 0.45 && a.x > 1.8 && a.y < 2) add(a.x, 3)
    add(0, from)
    add(0, to)
  }
  add(b.x, b.y)
  return points.length ? points : [b]
}
export function cancelAtGate(s) {
  if (s.stage !== 'gate' || s.site.cancelled) return false
  s.site.cancelled = true
  s.money -= 500
  s.cargo = false
  return true
}
export function newFight() {
  return {
    time: 0,
    next: 2200,
    guard: 5,
    combo: 0,
    player: 4,
    punch: -1000,
    cover: -1000,
    hit: -1000,
    blocked: false,
  }
}
export function strike(f, range) {
  if (f.time - f.punch < 480 || f.time - f.cover < 510 || range > 2.15) return false
  f.punch = f.time
  f.combo = (f.combo || 0) + 1
  f.pending = true
  return true
}
export function blockHit(f) {
  if (f.time - f.cover < 910 || f.time - f.punch < 300) return
  f.cover = f.time
}
export function spar(f, dt, range) {
  f.time += dt
  if (f.pending && f.time - f.punch >= 150) {
    f.pending = false
    if (range <= 2.2) f.guard--
  }
  if (f.time >= f.next && f.guard > 0) {
    f.blocked = f.time - f.cover < 620 || range > 2.2
    if (!f.blocked) f.player--
    f.hit = f.time
    f.next = f.time + 1530
  }
  return f.guard <= 0 || f.player <= 0
}
