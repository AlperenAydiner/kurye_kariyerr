import data from './ankara.js?v=3'
import { islands } from './surfaces.js?v=12'

const roads = new Map(),
  controls = new Map(),
  junctions = new Map()
const key = (x, y) => Math.floor(x / 32) + Math.floor(y / 32) * 1000
const put = (map, k, item) => {
  if (!map.has(k)) map.set(k, [])
  map.get(k).push(item)
}
const segments = []
for (const [name, width, mode, line] of data.roads) {
  if (mode === 2) continue
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1],
      b = line[i],
      dx = b[0] - a[0],
      dy = b[1] - a[1],
      len = Math.hypot(dx, dy)
    if (len < 0.1) continue
    const h = Math.atan2(dx, -dy)
    const seg = {
      name,
      x: a[0],
      y: a[1],
      dx,
      dy,
      len,
      h,
      width,
      oneWay: mode === 1,
      avenue: name.includes('Aşkabat'),
      limit: width >= 9 || name.includes('Bulvar') ? 50 : 30,
    }
    segments.push(seg)
    for (
      let u = Math.floor((Math.min(a[0], b[0]) - 10) / 32);
      u <= Math.floor((Math.max(a[0], b[0]) + 10) / 32);
      u++
    )
      for (
        let v = Math.floor((Math.min(a[1], b[1]) - 10) / 32);
        v <= Math.floor((Math.max(a[1], b[1]) + 10) / 32);
        v++
      )
        put(roads, u + 1000 * v, seg)
    put(junctions, a.join(), { seg, end: a, h: h + Math.PI, inbound: !mode })
    put(junctions, b.join(), { seg, end: b, h, inbound: true })
  }
}

// The northbound avenue has a parking strip to the right of the traffic lane.
// Undivided streets use the lane on the right in either direction.
export function laneOffset(width, oneWay, avenue) {
  if (!oneWay) return width >= 9 ? 1.21 : width * 0.236
  if (avenue) return width >= 7.9 ? -1.36 : 0
  if (width >= 7.9) return width * 0.138
  return 0
}

export function roadAt(x, y, heading) {
  let best,
    score = Infinity
  for (const s of roads.get(key(x, y)) || []) {
    const dx = x - s.x,
      dy = y - s.y
    const t = Math.min(1, Math.max(0, (dx * s.dx + dy * s.dy) / (s.len * s.len)))
    const dist = Math.hypot(dx - t * s.dx, dy - t * s.dy)
    const alignment = Math.cos(heading - s.h)
    const cost = dist + 2.5 * (1 - Math.abs(alignment))
    if (cost >= score) continue
    score = cost
    const reverse = alignment < 0
    best = {
      seg: s,
      dist,
      h: s.h + (reverse ? Math.PI : 0),
      wrong: reverse && s.oneWay,
      offset: ((dx * -s.dy + dy * s.dx) / s.len) * (reverse ? -1 : 1),
      lane: laneOffset(s.width, s.oneWay, s.avenue),
    }
  }
  return best
}

export const signs = []
function add(x, y, h, width, kind, limit) {
  if (
    signs.some(
      (a) =>
        a.kind === kind &&
        Math.hypot(a.x - x, a.y - y) < (kind === 'speed' ? 85 : 5) &&
        Math.cos(a.h - h) > 0.65,
    )
  )
    return
  const sign = { x, y, h, width, kind, limit, dx: Math.sin(h), dy: -Math.cos(h) }
  signs.push(sign)
  if (kind === 'speed' || kind === 'entry') return
  const k = key(x, y)
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) put(controls, k + i + j * 1000, sign)
}

for (const [x, y, a, width, dir] of data.signals) {
  const h = a + Math.PI / 2
  const road = roadAt(x, y, h)
  if (dir !== 'backward') add(x, y, h, width, 'signal')
  if (dir === 'backward' || (!dir && !road?.seg.oneWay)) add(x, y, h + Math.PI, width, 'signal')
}
export const crossings = []
for (const [x, y, a, width] of data.crossings) {
  if (crossings.some((p) => Math.hypot(p.x - x, p.y - y) < 4)) continue
  crossings.push({ x, y, a, width })
  const h = a + Math.PI / 2
  add(x, y, h, width, 'cross')
  if (!roadAt(x, y, h)?.seg.oneWay) add(x, y, h + Math.PI, width, 'cross')
}
const centres = islands.map((r) => [
  r.reduce((n, p) => n + p[0], 0) / r.length,
  r.reduce((n, p) => n + p[1], 0) / r.length,
])
for (const branches of junctions.values()) {
  if (branches.length < 3) continue
  for (const {
    seg,
    end: [x, y],
    inbound,
    h,
  } of branches) {
    if (seg.len < 12) continue
    const wider = Math.max(...branches.map((b) => b.seg.width))
    const round = centres.some(([u, v]) => Math.hypot(x - u, y - v) < 24)
    const d = wider / 2 + 2.35
    if (!inbound) {
      add(x - d * Math.sin(h), y + d * Math.cos(h), h, seg.width, 'entry')
      continue
    }
    if (signs.some((a) => a.kind === 'signal' && Math.hypot(x - a.x, y - a.y) < 15)) continue
    const minor =
      seg.width < wider - 0.3 || (!seg.avenue && seg.width <= 6.5 && Math.abs(Math.sin(h)) > 0.71)
    if (!minor && !round) continue
    add(
      x - d * Math.sin(h),
      y + d * Math.cos(h),
      h,
      seg.width,
      round || seg.width >= 6.5 ? 'yield' : 'stop',
    )
  }
}
for (const { x, y, h, len, width, oneWay, limit } of segments) {
  if (len < 32 || width < 5) continue
  for (const sign of oneWay ? [1] : [1, -1]) {
    const t = sign === 1 ? Math.min(len * 0.35, 20) : len - Math.min(len * 0.35, 20)
    add(x + t * Math.sin(h), y - t * Math.cos(h), h + (sign === 1 ? 0 : Math.PI), width, 'speed', limit)
  }
}

// Opposing approaches share a phase. All-red clearance separates the two axes.
export function phase(sign, time) {
  const tick = (time + (Math.abs(sign.dx) > 0.707 ? 10000 : 0)) % 20000
  return tick < 7300 ? 'green' : tick < 9200 ? 'amber' : 'red'
}
export function approachRule(x, y, h, time, actors, skip) {
  const nearby = controls.get(key(x, y))
  let best = null
  if (!nearby) return best
  const sin = Math.sin(h),
    cos = Math.cos(h)
  for (const sign of nearby) {
    if (!sign.post || sign === skip || sign.dx * sin - sign.dy * cos < 0.73) continue
    const u = sign.x - x,
      v = sign.y - y
    const d = u * sign.dx + v * sign.dy
    if (d < -0.5 || d > 31 || Math.abs(v * sign.dx - u * sign.dy) > sign.width / 2 + 0.4) continue
    const state = sign.kind === 'signal' ? phase(sign, time) : sign.kind
    const busy =
      (state === 'cross' || state === 'yield') &&
      actors.some((b) => {
        if (state === 'cross')
          return b.radius && Math.hypot(b.x - sign.x, b.y - sign.y) < sign.width * 0.5 + 1
        return (
          !b.radius &&
          Math.abs(b.sin * sign.dx - b.cos * sign.dy) < 0.82 &&
          Math.hypot(b.x - sign.x - 6 * sign.dx, b.y - sign.y - 6 * sign.dy) < 7
        )
      })
    const wait = state === 'red' || state === 'amber' || state === 'stop' || busy
    if (!best || (wait && !best.wait) || (wait === best.wait && d < best.d))
      best = { sign, d, state, wait }
  }
  return best
}

// Distances are measured from the vehicle centre to the crossing. A stopped
// vehicle may pass a DUR once, then the latch clears beyond that junction.
export function instruction(memory, x, y, h, time, speed, actors, front = 1) {
  if (memory.passed && Math.hypot(memory.passed.x - x, memory.passed.y - y) > 12) memory.passed = null
  const rule = approachRule(x, y, h, time, actors, memory.passed)
  if (!rule) {
    memory.since = null
    return null
  }
  const { state, sign, d } = rule
  rule.room = d - 2 - front
  if (state === 'stop' && rule.room < 1 && speed < 0.25) {
    if (memory.since == null || memory.last !== sign) memory.since = time
    if (time - memory.since >= 950) {
      memory.passed = sign
      return null
    }
  } else memory.since = null
  memory.last = sign
  return rule
}
export function permitted(rule, limit) {
  if (rule?.wait) return Math.sqrt(9 * Math.max(0, rule.room))
  if (rule?.state === 'yield' || rule?.state === 'cross') return Math.min(limit, 5.4)
  return limit
}
