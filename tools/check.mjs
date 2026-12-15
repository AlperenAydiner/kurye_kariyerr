import { shops, homes, places, route, valid, distance, spawn, nearest } from '../public/world.js'
import assert from 'node:assert/strict'
import data from '../public/ankara.js'
const bad = []
function check(a, b, riding, id) {
  let prev = a
  for (const end of route(a, b, 'city', riding)) {
    const len = Math.max(1, Math.ceil(distance(prev, end) * 3))
    for (let j = 1; j <= len; j++) {
      const x = prev.x + ((end.x - prev.x) * j) / len,
        y = prev.y + ((end.y - prev.y) * j) / len
      if (!valid('city', x, y)) {
        bad.push([id, x, y])
        return
      }
    }
    prev = end
  }
}
assert(valid('city', spawn.x, spawn.y))
for (const p of places) {
  if (!valid('city', p.x, p.y) || !valid('city', p.curb.x, p.curb.y)) bad.push(['entrance', p.id])
  if (distance(p.curb, nearest(p.curb)) > 10) bad.push(['road', p.id])
  check(p.curb, p, false, p.id)
}
console.log('Entrances', places.length, bad.length, bad.slice(0, 8))
for (const [x, y, n, i, j] of data.numbers) if (i >= 0) assert(data.houses[i][0][j] && n)
let pos = spawn
for (let i = 0; i < homes.length; i++) {
  const s = shops[(i * 7 + 1) % shops.length],
    h = homes[(i * 13 + 9) % homes.length]
  assert(h.floors >= 2)
  check(pos, s.curb, true, [i, 'shop'])
  check(s.curb, h.curb, true, [i, 'home'])
  pos = h.curb
}
console.log('Bad paths', bad.length, bad.slice(0, 8))
assert.equal(bad.length, 0)
