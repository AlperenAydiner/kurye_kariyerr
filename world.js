import data from './ankara.js?v=3'

export const point = (x, y) => ({ x, y })
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v))
export const bearing = (a, b) => Math.atan2(b.x - a.x, a.y - b.y)
export const ahead = (p, h, d) => point(p.x + Math.sin(h) * d, p.y - Math.cos(h) * d)
export const spawn = point(608.92, 708.53)
export const startAngle = bearing(spawn, point(587.13, 642.33))
export const exit = point(0, 3.25),
  counter = point(0, -1.45),
  lift = point(0, -2.5)
export const doors = [-3, 0, 3].map((x) => point(x, -2.55))
export const places = []
function entrance([name, food, building, edge, road, [wall, street], number]) {
  const a = point(...wall),
    b = point(...street)
  const angle = bearing(a, b)
  const width = data.roads[road][1]
  const dest = {
    id: places.length,
    name,
    food,
    building,
    edge,
    angle,
    wall: a,
    street: b,
    number,
    floors: data.houses[building][1],
    address: data.roads[road][0] + (number && !food && !name.startsWith('No.') ? ' No. ' + number : ''),
    curb: ahead(b, angle, -width * 0.32),
    ...ahead(a, angle, 1.25),
  }
  places.push(dest)
  return dest
}
export const shops = data.shops.map(entrance)
export const homes = data.homes.map(entrance)

// Index footprints in metre-based tiles for collision and camera checks.
const grid = new Map()
const tile = (x, y) => Math.floor(x / 32) + Math.floor(y / 32) * 1000
for (const [ring] of data.houses) {
  const xs = ring.map((v) => v[0]),
    ys = ring.map((v) => v[1])
  for (let x = Math.min(...xs) - 1; x <= Math.max(...xs) + 33; x += 32)
    for (let y = Math.min(...ys) - 1; y <= Math.max(...ys) + 33; y += 32) {
      const k = tile(x, y)
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k).push(ring)
    }
}
export function inside(x, y, ring, buffer = 0) {
  let within = false
  for (let j = ring.length - 1, i = 0; i < ring.length; j = i++) {
    const [ax, ay] = ring[j],
      [bx, by] = ring[i]
    if (ay > y !== by > y && x < ax + ((y - ay) * (bx - ax)) / (by - ay)) within = !within
    if (buffer) {
      const dx = bx - ax,
        dy = by - ay
      const f = clamp(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1), 0, 1)
      if ((ax + dx * f - x) ** 2 + (ay + dy * f - y) ** 2 < buffer ** 2) return true
    }
  }
  return within
}
export function obstructed(x, y, radius = 0.32) {
  return grid.get(tile(x, y))?.some((r) => inside(x, y, r, radius)) || false
}
export function valid(scene, x, y) {
  if (scene === 'city') return data.boundary.some((b) => inside(x, y, b, 100)) && !obstructed(x, y)
  if (Math.abs(x) > 4.65 || Math.abs(y) > 3.65) return false
  if (scene === 'shop')
    return y >= -1.68 && !(Math.abs(x) > 1.7 && Math.abs(x) < 4.36 && Math.abs(y - 0.9) < 1.32)
  if (scene === 'lobby') return !(Math.abs(x) > 3.45 && Math.abs(y) < 2.2)
  return true
}

const nodes = new Map()
function junction(pair) {
  const key = pair.join(',')
  if (!nodes.has(key)) nodes.set(key, { ...point(...pair), links: [] })
  return nodes.get(key)
}
export const edges = []
for (const [name, width, mode, line] of data.roads) {
  if (mode === 2) continue
  for (let i = 1; i < line.length; i++) {
    const a = junction(line[i - 1]),
      b = junction(line[i])
    const length = distance(a, b)
    if (length < 0.01 || !valid('city', a.x, a.y) || !valid('city', b.x, b.y) || !clear(a, b, 'city'))
      continue
    const edge = { a, b, length, name, width, oneWay: mode === 1 }
    edges.push(edge)
    a.links.push([b, length, false])
    b.links.push([a, length, edge.oneWay])
  }
}
export function nearest(p) {
  let best = null,
    min = Infinity
  for (const edge of edges) {
    const { a, b, length } = edge
    const t = clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / length ** 2, 0, 1)
    const x = a.x + t * (b.x - a.x),
      y = a.y + t * (b.y - a.y)
    const d = (p.x - x) ** 2 + (p.y - y) ** 2
    if (d < min) {
      min = d
      best = { edge, x, y, t }
    }
  }
  return best
}

// Split the start and end segments at their projections, respecting mapped one-way streets.
function roadRoute(start, end, ignoreDirection = false) {
  const first = nearest(start),
    last = nearest(end)
  const src = first.edge,
    dst = last.edge
  if (src === dst && (ignoreDirection || !src.oneWay || first.t <= last.t)) return [first, last, end]
  const costs = new Map(),
    prev = new Map(),
    pending = new Set()
  function offer(node, cost, parent) {
    if (cost >= (costs.get(node) ?? Infinity)) return
    costs.set(node, cost)
    prev.set(node, parent)
    pending.add(node)
  }
  offer(src.b, distance(first, src.b), null)
  if (!src.oneWay || ignoreDirection || first.t < 0.001) offer(src.a, distance(first, src.a), null)
  let goal = null,
    total = Infinity
  while (pending.size) {
    let current = null,
      lowest = Infinity
    for (const n of pending)
      if (costs.get(n) < lowest) {
        current = n
        lowest = costs.get(n)
      }
    if (lowest >= total) break
    pending.delete(current)
    if (
      current === dst.a ||
      (current === dst.b && (ignoreDirection || !dst.oneWay || last.t > 0.999))
    ) {
      const cost = lowest + distance(current, last)
      if (cost < total) {
        total = cost
        goal = current
      }
    }
    for (const [next, weight, reverse] of current.links) {
      if (!reverse || ignoreDirection) offer(next, lowest + weight, current)
    }
  }
  if (!goal) return ignoreDirection ? [end] : roadRoute(start, end, true)
  const path = [end, last]
  for (let n = goal; n; n = prev.get(n)) path.push(n)
  path.push(first)
  return path.reverse()
}
function clear(a, b, scene) {
  const length = distance(a, b)
  for (let d = 0.25; d < length; d += 0.25) {
    if (!valid(scene, a.x + ((b.x - a.x) * d) / length, a.y + ((b.y - a.y) * d) / length)) return false
  }
  return true
}

// Local walking paths also handle a player parked away from the road network.
function detour(a, b, scene) {
  if (clear(a, b, scene)) return [b]
  const step = scene === 'city' ? 0.8 : 0.32
  const seen = new Set([0]),
    queue = [{ ...a, i: 0, j: 0 }]
  for (let k = 0; k < queue.length && k < 12000; k++) {
    const node = queue[k]
    if (clear(node, b, scene)) {
      const result = [b]
      for (let at = node; at.parent; at = at.parent) result.push(point(at.x, at.y))
      return result.reverse()
    }
    for (const [di, dj] of [
      [0, 1],
      [0, -1],
      [1, 0],
      [-1, 0],
    ]) {
      const i = node.i + di,
        j = node.j + dj,
        key = i + j * 100000
      if (seen.has(key)) continue
      seen.add(key)
      const x = a.x + i * step,
        y = a.y + j * step
      if (valid(scene, x, y)) queue.push({ x, y, i, j, parent: node })
    }
  }
  return [b]
}
export function route(start, end, scene, riding) {
  const path =
    scene === 'city' && (riding || distance(start, end) > 45) ? roadRoute(start, end, !riding) : [end]
  const output = []
  let current = start
  for (const p of path) {
    if (distance(p, current) < 0.12) continue
    output.push(...detour(current, point(p.x, p.y), scene))
    current = p
  }
  return output.length ? output : [end]
}
