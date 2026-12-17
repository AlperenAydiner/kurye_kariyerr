import { gatePass } from './estate.js?v=12'
import { valid, point, ahead, bearing, distance } from './world.js?v=12'
import { parkedAt, contact, bikeHit } from './contacts.js?v=9'

const occupied = (x, y, r) => parkedAt(x, y, r) || contact(x, y, r)
export function passable(s, x, y, h = s.heading) {
  if (s.scene === 'estate') return gatePass(s, x, y)
  if (!valid(s.scene, x, y)) return false
  if (s.scene !== 'city') return true
  if (s.riding) return !bikeHit(occupied, x, y, h)
  return !contact(x, y, 0.33)
}

// Find a short path around a car or walker, then join the existing route.
// Use a bounded search and wait when a narrow street has no passing room.
export function passAround(s, points) {
  if (s.scene !== 'city' || !points.length) return false
  let end = s,
    length = 0,
    skip = 0
  for (const p of points) {
    const d = distance(end, p)
    if (length + d > 11) {
      end = ahead(end, bearing(end, p), 11 - length)
      break
    }
    end = p
    skip++
    length += d
    if (length > 8) break
  }
  if (!passable(s, end.x, end.y, bearing(s, end))) return false
  const step = 0.74
  const queue = [{ x: s.x, y: s.y, i: 0, j: 0, cost: 0, rank: 0 }],
    costs = new Map([[0, 0]])
  const clear = (a, b) => {
    const n = Math.ceil(distance(a, b) / 0.19),
      h = bearing(a, b)
    for (let i = 1; i <= n; i++) {
      if (!passable(s, a.x + ((b.x - a.x) * i) / n, a.y + ((b.y - a.y) * i) / n, h)) return false
    }
    return true
  }
  for (let iter = 0; queue.length && iter < 340; iter++) {
    let k = 0
    for (let i = 1; i < queue.length; i++) if (queue[i].rank < queue[k].rank) k = i
    const a = queue.splice(k, 1)[0]
    if (clear(a, end)) {
      const path = [point(end.x, end.y)]
      for (let p = a; p.parent; p = p.parent) path.push(point(p.x, p.y))
      points.splice(0, skip, ...path.reverse())
      return true
    }
    for (let di = -1; di <= 1; di++)
      for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue
        const i = a.i + di,
          j = a.j + dj,
          key = i + j * 1000
        const cost = a.cost + step * Math.hypot(di, dj)
        if (cost > 18 || cost >= (costs.get(key) ?? Infinity)) continue
        const b = { x: s.x + i * step, y: s.y + j * step, i, j, cost, parent: a }
        if (!clear(a, b)) continue
        costs.set(key, cost)
        b.rank = cost + distance(b, end)
        queue.push(b)
      }
  }
  return false
}
