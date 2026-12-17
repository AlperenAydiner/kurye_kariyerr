import { tour } from '../public/boulevard.js?v=12'
import {
  scenery,
  streetObstacle,
  shops,
  homes,
  places,
  route,
  valid,
  distance,
  spawn,
  nearest,
} from '../public/world.js?v=13'
import assert from 'node:assert/strict'
import data from '../public/ankara.js'
import { starts, bikes, cars, orderDelay, config } from '../public/settings.js?v=12'
import { height, grade } from '../public/terrain.js?v=12'
assert.equal(bikes[0].speed, 80)
assert.equal(bikes.length, 5)
assert.equal(cars.length, 8)
assert.equal(tour.length, 6)
for (const { name, x, y, heading, pan } of tour) {
  assert(valid('city', x, y), name)
  assert(Number.isFinite(heading + pan))
}
for (const [name, x, y, h] of starts) {
  assert(valid('city', x, y), name)
  assert(Number.isFinite(grade(x, y, h)))
}
assert(Math.abs(height(600, 710) - height(503, -503)) > 1)
config.hills = false
assert.equal(height(600, 710), 0)
config.hills = true
for (const what of ['tree', 'cart']) {
  const objects = scenery.filter((p) => p.kind === what)
  console.log(what, objects.length)
  assert(objects.length > 0)
  for (const { x, y } of objects) assert(streetObstacle(x, y) && !valid('city', x, y))
}
for (let i = 0; i < 300; i++)
  for (const w of ['clear', 'clouds', 'rain', 'snow', 'fog']) {
    const t = orderDelay(w)
    assert(w === 'rain' || w === 'snow' ? t >= 8 && t <= 15 : t >= 2 && t <= 4)
  }
config.delay = false
assert.equal(orderDelay('rain'), 0)
config.delay = true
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
