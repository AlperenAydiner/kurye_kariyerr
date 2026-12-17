import { scenery, valid, shops, spawn, route, ahead, distance } from '../public/world.js?v=12'
import { raised, kerb, fences, blockedGap, islands } from '../public/surfaces.js?v=12'
import { nearby, body, hits, parked, parkedAt } from '../public/contacts.js?v=9'
import { passable, passAround } from '../public/motion.js?v=12'
import { roadAt, phase, signs, instruction, permitted, approachRule } from '../public/rules.js?v=12'
import assert from 'node:assert/strict'
assert(parked.length > 100)
for (const [x, y] of parked) assert(parkedAt(x, y) && !valid('city', x, y))
assert(fences.length > 2000)
for (const [x, y, a, b] of fences) assert(blockedGap((x + a) / 2, (y + b) / 2, 0.32))
for (const p of scenery) assert(!valid('city', p.x, p.y))
for (const ring of islands) {
  const x = ring.reduce((a, p) => a + p[0], 0) / ring.length
  const y = ring.reduce((a, p) => a + p[1], 0) / ring.length
  assert.equal(raised(x, y), kerb)
  assert(!valid('city', x, y))
}
assert.equal(raised(spawn.x, spawn.y), 0)
const start = { ...spawn, heading: -0.318, riding: true, scene: 'city' }
const path = route(start, shops[1].curb, 'city', true)
const lane = roadAt(path[0].x, path[0].y, start.heading)
assert(Math.abs(lane.offset - lane.lane) < 0.01)
assert(roadAt(path[0].x, path[0].y, start.heading + Math.PI).wrong)
const target = ahead(start, start.heading, 5)
const testCar = body(target.x, target.y, start.heading, 0)
assert(hits(testCar, target.x, target.y, 0.32))
assert(!hits(testCar, target.x + 3, target.y, 0.32))
for (const b of [testCar, { ...target, radius: 0.31 }]) {
  nearby.push(b)
  for (const riding of [false, true]) {
    start.riding = riding
    let d = 0
    while (d < 10) {
      const p = ahead(start, start.heading, d)
      if (!passable(start, p.x, p.y)) break
      d += 0.18
    }
    assert(d > 0 && d < 5)
    const way = [ahead(start, start.heading, 19)]
    assert(passAround(start, way))
    assert(way.length >= 3)
  }
  nearby.length = 0
}
const light = signs.find((s) => s.kind === 'signal' && Math.abs(s.x - 657.34) < 0.01)
assert(light.post)
let before = ahead(light, light.h, -3)
assert.equal(phase(light, 1000), 'red')
assert.equal(phase(light, 12000), 'green')
assert.equal(phase(light, 18000), 'amber')
const rule = (sign, p, t, m = {}, people = []) => instruction(m, p.x, p.y, sign.h, t, 0, people)
assert.equal(permitted(rule(light, before, 1000), 12), 0)
assert(permitted(rule(light, before, 12000), 12) > 0)
const stop = signs.find((s) => s.kind === 'stop' && Math.abs(s.x - 825.881) < 0.01)
before = ahead(stop, stop.h, -3)
const m = {}
assert(rule(stop, before, 1000, m).wait)
assert(!rule(stop, before, 2100, m)?.wait)
for (const kind of ['cross', 'yield']) {
  const test = signs.find((s) => {
    if (!s.post || s.kind !== kind) return false
    const p = ahead(s, s.h, -5)
    return approachRule(p.x, p.y, s.h, 0, [])?.sign === s
  })
  const p = ahead(test, test.h, -5)
  const user =
    kind === 'cross'
      ? { x: test.x, y: test.y, radius: 0.31 }
      : body(test.x, test.y, test.h + Math.PI / 2, 1)
  assert(!rule(test, p, 0).wait)
  assert(rule(test, p, 0, {}, [user]).wait)
}
console.log('Street checks passed', {
  parked: parked.length,
  islands: islands.length,
  fences: fences.length,
  signs: signs.filter((s) => s.post).length,
})
