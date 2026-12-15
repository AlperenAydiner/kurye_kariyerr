// Coordinates use metres east / south, with heading zero pointing north.
const grid = new Map()
const cell = (x, y) => Math.floor(x / 12) + Math.floor(y / 12) * 1000
export const parked = []
export const nearby = []
export function body(x, y, heading, model) {
  const van = model === 6
  return {
    x,
    y,
    cos: Math.cos(heading),
    sin: Math.sin(heading),
    length: van ? 2.22 : 2.35,
    width: model === 5 ? 1.02 : 0.97,
  }
}
export function park(car) {
  parked.push(car)
  const [x, y, a] = car
  const b = body(x, y, -a, car[4])
  for (let i = Math.floor((x - 5) / 12); i <= Math.floor((x + 5) / 12); i++)
    for (let j = Math.floor((y - 5) / 12); j <= Math.floor((y + 5) / 12); j++) {
      const k = i + j * 1000
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k).push(b)
    }
}
export function hits(b, x, y, r) {
  const dx = x - b.x,
    dy = y - b.y
  if (b.radius) return dx * dx + dy * dy < (r + b.radius) ** 2
  const u = Math.max(0, Math.abs(dx * b.cos + dy * b.sin) - b.width)
  const v = Math.max(0, Math.abs(dx * b.sin - dy * b.cos) - b.length)
  return u * u + v * v < r * r
}
export function parkedAt(x, y, r = 0.32) {
  return grid.get(cell(x, y))?.some((b) => hits(b, x, y, r)) || false
}
export function contact(x, y, r = 0.32) {
  return nearby.some((b) => hits(b, x, y, r))
}
export function bikeHit(test, x, y, h) {
  const u = Math.sin(h) * 0.62,
    v = -Math.cos(h) * 0.62
  return test(x, y, 0.4) || test(x + u, y + v, 0.36) || test(x - u, y - v, 0.36)
}

// Only actual steps of a manually driven motorcycle can initiate an incident.
// Route probes and the steering clearance check must stay side-effect free.
export function struckWalker(x, y, heading) {
  return nearby.find((b) => b.radius && bikeHit((u, v, r) => hits(b, u, v, r), x, y, heading))
}
