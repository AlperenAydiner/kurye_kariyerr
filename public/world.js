import { grounds, gardenRoute } from './estate.js?v=13'
import { roadAt, signs } from './rules.js?v=12'
import { blockedGap, islands, raised } from './surfaces.js?v=12'
import { park, parkedAt } from './contacts.js?v=9'
import { tour, avenuePoint } from './boulevard.js?v=12'
import { config, starts } from './settings.js?v=12'
import land from './relief.js?v=4'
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
    address:
      data.roads[road][0] + (number && !food && !name.startsWith('No.') ? ' No. ' + number : ''),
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
export const infill = config.infill
  ? land.infill.map((ring, i) => [ring, 3 + (i % 3), 'apartments', ''])
  : []
for (const [ring] of [...data.houses, ...infill]) {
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
  return (
    blockedGap(x, y, radius) || grid.get(tile(x, y))?.some((r) => inside(x, y, r, radius)) || false
  )
}
export const scenery = []
const streetGrid = new Map()
export function streetObstacle(x, y, radius = 0.32) {
  return (
    streetGrid
      .get(tile(x, y))
      ?.some((p) => (x - p.x) ** 2 + (y - p.y) ** 2 < (p.radius + radius) ** 2) || false
  )
}
const noise = (n) => Math.abs(Math.sin(n * 127.31) * 43277.32) % 1
function streetItem(kind, x, y, h, seed) {
  // Keep the shop forecourt and the bank's flagpoles clear.
  if (
    kind === 'tree' &&
    ((x > 587 && x < 596 && y > 661 && y < 683) || (x > 596 && x < 601 && y > 651 && y < 659))
  )
    return
  const radius = kind === 'cart' ? 1 : kind === 'cabinet' ? 0.61 : kind === 'tree' ? 0.24 : 0.12
  if (obstructed(x, y, radius + 0.35) || streetObstacle(x, y, kind === 'sign' ? 0.8 : 3)) return
  if (
    places.some((p) => distance(p, { x, y }) + distance(p.curb, { x, y }) < distance(p, p.curb) + 3)
  )
    return
  if (data.stops.some(([u, v]) => Math.hypot(u - x, v - y) < 3.5)) return
  const item = { x, y, h, kind, radius, seed }
  scenery.push(item)
  for (let i = Math.floor((x - 5) / 32); i <= Math.floor((x + 5) / 32); i++) {
    for (let j = Math.floor((y - 5) / 32); j <= Math.floor((y + 5) / 32); j++) {
      const key = i + 1000 * j
      if (!streetGrid.has(key)) streetGrid.set(key, [])
      streetGrid.get(key).push(item)
    }
  }
  return item
}
for (const sign of signs) {
  const offset = sign.width / 2 + 0.54
  for (const shift of [0, -1, 1, -2, 2, -3, 3, -4, 4, -5, 5, -6, 6]) {
    const x = sign.x - sign.dy * offset + sign.dx * shift,
      y = sign.y + sign.dx * offset + sign.dy * shift
    if (!raised(x, y)) continue
    if (streetItem('sign', x, y, sign.h, 0)) {
      sign.post = [x, y]
      break
    }
  }
}
for (const z of [
  774, 739, 702, 668, 622, 588, 536, 513, 477, 446, 418, 383, 349, 317, 281, 246, 211, 178,
]) {
  const [x, y, h] = avenuePoint(z, 4.93)
  streetItem('arc', x, y, h - Math.PI / 2, z)
}
if (config.trees)
  for (const z of [753, 727, 692, 685, 659, 654, 631, 610, 589, 573]) {
    const [x, y, h] = avenuePoint(z, -5.04)
    streetItem('tree', x, y, h - Math.PI / 2, z)
  }
const roadSegments = []
for (const [, w, mode, line] of data.roads) {
  if (mode === 2) continue
  for (let i = 1; i < line.length; i++) {
    const a = point(...line[i - 1]),
      b = point(...line[i]),
      len = distance(a, b)
    if (len > 0.2) roadSegments.push({ a, b, w, len, h: bearing(a, b) })
  }
}
// Anchor lines to poles on one side of each residential street.
export const wires = []
for (const { a, w, len, h } of roadSegments) {
  if (w < 4 || len < 31 || w > 9) continue
  const facing = h + ((noise(a.x) < 0.5 ? -1 : 1) * Math.PI) / 2
  let prev
  for (let d = 7; d < len - 5; d += 27) {
    const p = ahead(ahead(a, h, d), facing, w / 2 + 1.17)
    if (
      roadSegments.some(({ a, b, w, len }) => {
        const t = clamp(((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len), 0, 1)
        return Math.hypot(p.x - a.x - (b.x - a.x) * t, p.y - a.y - (b.y - a.y) * t) < w / 2 + 0.81
      })
    )
      continue
    const pole = streetItem('pole', p.x, p.y, facing, Math.floor(d + a.x))
    if (pole && prev && distance(prev, pole) < 40) wires.push([prev, pole])
    prev = pole
  }
}
for (const { a, b, w, len, h } of roadSegments) {
  if (w < 3.8) continue
  for (const k of [-1, 1])
    for (let d = 8 + noise(a.x * k) * 5; d < len - 5; d += 11 + noise(d) * 6) {
      const seed = Math.floor(noise(a.y * k + d) * 99999)
      const kind =
        config.stalls && w > 6 && (seed % 30 === 1 || seed === 16261)
          ? 'cart'
          : seed % 11 === 2
            ? 'cabinet'
            : seed % 5 === 0
              ? w > 7
                ? 'arc'
                : 'lamp'
              : 'tree'
      if (kind === 'tree' && !config.trees) continue
      const facing = h + (k * Math.PI) / 2
      const p = ahead(ahead(a, h, d), facing, w / 2 + (kind === 'cart' ? 2.15 : 1.58))
      if (
        roadSegments.some(({ a, b, w, len }) => {
          const t = clamp(
            ((p.x - a.x) * (b.x - a.x) + (p.y - a.y) * (b.y - a.y)) / (len * len),
            0,
            1,
          )
          return (
            (p.x - a.x - (b.x - a.x) * t) ** 2 + (p.y - a.y - (b.y - a.y) * t) ** 2 <
            (w / 2 + 1.03) ** 2
          )
        })
      )
        continue
      streetItem(kind, p.x, p.y, kind === 'arc' ? facing + Math.PI : facing, seed)
    }
}
if (config.trees)
  for (const [x, y] of [...data.trees, ...land.parkTrees]) streetItem('tree', x, y, 0, 7)

// One source for parked geometry, navigation and collisions, even before the renderer loads.
const random = (n) => Math.abs(Math.sin(n * 33.827) * 5382.52) % 1
if (config.traffic)
  for (const [name, width, mode, line] of data.roads) {
    if (mode === 2 || width < 7.9) continue
    const avenue = name.includes('Aşkabat')
    for (let j = 1; j < line.length; j++) {
      const [x, z] = line[j - 1],
        dx = line[j][0] - x,
        dz = line[j][1] - z,
        length = Math.hypot(dx, dz)
      const ux = dx / length,
        uz = dz / length
      for (const s of [-1, 1]) {
        for (let d = avenue ? 6 : 9; d < length - 5; d += avenue ? 6.3 : 13) {
          const seed = Math.floor(random(x * 3 + z + d + s) * 2001)

          const px = x + ux * d,
            pz = z + uz * d

          const carOffset = s * (width / 2 - 1.09)
          const cx = px + uz * carOffset,
            cz = pz - ux * carOffset
          if (
            config.traffic &&
            (avenue
              ? s === -1 && seed % 10 < [0, 4, 9, 10][config.traffic]
              : seed % (mode === 1 ? 5 : 8) < config.traffic) &&
            (avenue || width >= 9 || (mode === 1 && width >= 7.9 && s === 1)) &&
            !places.some((p) => distance(p.curb, point(cx, cz)) < (avenue ? 3.57 : 6))
          ) {
            const type =
              config.car >= 0 ? config.car : avenue && seed % 4 === 0 ? 6 : Math.floor(seed / 7) % 6
            if (
              tour.some((p) => distance(p, point(cx, cz)) < 3.65) ||
              starts.some(([, x, y]) => Math.hypot(cx - x, cz - y) < 3.6)
            )
              continue
            // Keep through lanes, zebra crossings and adjoining side roads open.
            if (
              parkedAt(cx, cz, 2.5) ||
              data.crossings.some(([x, y]) => Math.hypot(cx - x, cz - y) < 5.8)
            )
              continue
            if (
              roadSegments.some(({ a, b, len, w }) => {
                const t = clamp(
                  ((cx - a.x) * (b.x - a.x) + (cz - a.y) * (b.y - a.y)) / (len * len),
                  0,
                  1,
                )
                return (
                  Math.hypot(cx - a.x - (b.x - a.x) * t, cz - a.y - (b.y - a.y) * t) <
                  Math.min(2.4, w / 2)
                )
              })
            )
              continue
            park([
              cx,
              cz,
              Math.atan2(-ux, -uz),
              type === 6
                ? 0xf5f5ef
                : type === 7
                  ? 0xffad0e
                  : avenue
                    ? [0xdedede, 0xbcbec2, 0x30333c, 0x952731, 0xf2f2ef, 0x606569, 0xf8f6ee][
                        seed % 7
                      ]
                    : [0xf7f2ed, 0x772529, 0x6a7377, 0x293e55, 0xe8e5dc, 0xbbbcc0][seed % 6],
              type,
            ])
          }
        }
      }
    }
  }
const circles = islands.map((ring) => ({ ring, x: ring[0][0], y: ring[0][1] }))
export function valid(scene, x, y) {
  if (scene === 'estate') return grounds(x, y)
  if (scene === 'city')
    return (
      data.boundary.some((b) => inside(x, y, b, 100)) &&
      !obstructed(x, y) &&
      !streetObstacle(x, y) &&
      !parkedAt(x, y) &&
      !circles.some(
        (p) => Math.abs(p.x - x) < 45 && Math.abs(p.y - y) < 45 && inside(x, y, p.ring, 0.3),
      )
    )
  if (Math.abs(x) > 4.65 || Math.abs(y) > 3.65) return false
  if (scene === 'flat') {
    const side = Math.abs(x)
    return !(side < 2.15 && y < -1.25) && !(side > 3.1 && y < 2.15)
  }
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
    if (
      length < 0.01 ||
      !valid('city', a.x, a.y) ||
      !valid('city', b.x, b.y) ||
      !clear(a, b, 'city')
    )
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

export function roadDistance(start, end) {
  let d = 0,
    prev = start
  for (const p of roadRoute(start, end)) {
    d += distance(prev, p)
    prev = p
  }
  return d
}
// Split the start and end segments at their projections, respecting mapped one-way streets.
function roadRoute(start, end, ignoreDirection = false) {
  const first = nearest(start),
    last = nearest(end)
  const src = first.edge,
    dst = last.edge
  if (src === dst && (ignoreDirection || !src.oneWay || first.t <= last.t))
    return [first, last, end]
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
    if (!valid(scene, a.x + ((b.x - a.x) * d) / length, a.y + ((b.y - a.y) * d) / length))
      return false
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
function lanePath(path) {
  const lane = []
  let prev = null
  for (let i = 1; i < path.length - 1; i++) {
    const a = path[i - 1],
      b = path[i],
      d = distance(a, b)
    if (d < 0.1) continue
    const h = bearing(a, b)
    const road = roadAt((a.x + b.x) / 2, (a.y + b.y) / 2, h)
    const off = road?.lane || 0
    const side = (p) => ahead(p, h + Math.PI / 2, off)
    if (!prev || Math.cos(prev.h - h) < 0.98 || Math.abs(prev.off - off) > 0.12) {
      const p = side(ahead(a, h, Math.min(2, d * 0.25)))
      if (valid('city', p.x, p.y)) lane.push(p)
    }
    const next = i < path.length - 2 ? path[i + 1] : null
    const bend = next && Math.cos(bearing(b, next) - h) < 0.98
    const p = side(ahead(b, h, bend ? -Math.min(2, d * 0.25) : 0))
    lane.push(valid('city', p.x, p.y) ? p : b)
    prev = { h, off }
  }
  lane.push(path.at(-1))
  return lane
}
export function route(start, end, scene, riding) {
  if (scene === 'estate') return gardenRoute(start, end)
  let path =
    scene === 'city' && (riding || distance(start, end) > 45)
      ? roadRoute(start, end, !riding)
      : [end]
  if (riding && scene === 'city' && path.length > 2) path = lanePath(path)
  const output = []
  let current = start
  for (const p of path) {
    if (distance(p, current) < 0.12) continue
    output.push(...detour(current, point(p.x, p.y), scene))
    current = p
  }
  return output.length ? output : [end]
}
