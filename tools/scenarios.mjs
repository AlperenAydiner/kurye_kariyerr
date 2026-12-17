import assert from 'node:assert/strict'
import { crew, arrivalMs, arrived, inmateAt, wardClear, wardStart } from '../public/crew.js?v=13'
import { defaults } from '../public/settings.js?v=12'
import { estateEntrance, routeLength } from '../public/duty.js?v=13'
import {
  blocks,
  slot,
  gardenRoute,
  gatePass,
  estateOrder,
  cancelAtGate,
  newFight,
  strike,
  spar,
  blockHit,
} from '../public/estate.js?v=13'
import { beginChase, finishChase, pursue, walkCell } from '../public/pursuit.js?v=13'
import {
  crash,
  caseText,
  groupHearing,
  tickCases,
  advanceCase,
  shortSentence,
} from '../public/incidents.js?v=13'

assert.equal(defaults.drive, 'arrows')
assert.equal(defaults.traffic, 1)
assert(estateEntrance.curb)
assert.equal(blocks.length, 4)
assert.equal(new Set(Array.from({ length: 25 }, (_, i) => estateOrder(i).floor)).size, 25)
assert(!gatePass({ riding: true }, 0, 0))
assert(!gatePass({ site: {} }, 0, 0))
const walker = { site: { allowed: true } }
for (const block of blocks) {
  assert.equal(block.floors, 25)
  for (const [a, b] of [
    [slot, block],
    [block, slot],
  ]) {
    const path = gardenRoute(a, b)
    assert(routeLength(a, path) > 40)
    let prev = a
    for (const p of path) {
      for (let i = 0; i <= 500; i++)
        assert(
          gatePass(
            walker,
            prev.x + ((p.x - prev.x) * i) / 500,
            prev.y + ((p.y - prev.y) * i) / 500,
          ),
        )
      prev = p
    }
    assert.equal(prev.x, b.x)
    assert.equal(prev.y, b.y)
  }
}
const s = { stage: 'gate', site: {}, money: 450, cargo: true }
assert(cancelAtGate(s))
assert(!cancelAtGate(s))
assert.equal(s.money, -50)
assert(!s.cargo)
assert.equal(crew.length, 10)
assert.equal(new Set(crew.map((a) => a.name)).size, 10)
assert.equal(arrived(0), 0)
assert.equal(arrived(arrivalMs - 1), 9)
assert.equal(arrived(arrivalMs), 10)
const miss = newFight()
assert(strike(miss, 1))
spar(miss, 140, 1)
assert.equal(miss.guard, 5)
spar(miss, 40, 3)
assert.equal(miss.guard, 5)
const f = newFight()
assert(!strike(f, 3))
assert(strike(f, 1))
assert(!strike(f, 1))
spar(f, 1920, 1)
blockHit(f)
spar(f, 320, 1)
assert.equal(f.player, 4)
spar(f, 1600, 1)
assert.equal(f.player, 3)
for (let i = 0; i < 4; i++) {
  assert(strike(f, 1))
  spar(f, 600, 1)
}
assert.equal(f.guard, 0)
groupHearing(s)
assert.equal(s.incident.defendants, 11)
assert.match(caseText(s)[1], /kolu ve bacağı kırılmış/)
s.incident.defense = 'record'
advanceCase(s, 0)
assert.equal(s.incident.phase, 'evidence')
advanceCase(s, 0)
assert.equal(caseText(s)[2], 'Mapusun yolunu tut')
advanceCase(s, 100)
assert.equal(shortSentence, 45000)
assert(!tickCases(s, 1, 45099))
walkCell(s.incident, 0, -1, 0, 0.1)
assert(s.incident.z < wardStart.z)
assert(wardClear(wardStart.x, wardStart.z, [0, 0]))
assert(!wardClear(3.5, 0, [0, 0]))
assert(!wardClear(-5.7, 5.35, [0, 0]))
assert(!wardClear(7, 3, [0, 0]))
for (let i = 0; i < 100; i++) walkCell(s.incident, 0, -1, 0, 0.08)
assert(s.incident.z >= -7.46 && s.incident.z < -7)
const stopped = { kind: 'group', x: -1.88, z: 1 }
for (let i = 0; i < 65; i++) {
  walkCell(stopped, 0, 0, 0, 0.08)
  assert(inmateAt(0, stopped.pacing[0]).z <= 0.4)
}
walkCell(stopped, 0, -1, Math.PI / 2, 0.08)
assert(stopped.x > -1.88)
assert(tickCases(s, 1, 45100))
assert.equal(s.incident.phase, 'release')
advanceCase(s, 45101)
assert.equal(s.incident, null)
for (const speed of [0, 22]) {
  const rider = { riding: true, x: 0, y: 0, heading: 0, velocity: 14, rehearsal: 'crash' }
  crash(rider, { x: 0, y: -1 }, null, () => 0.99)
  tickCases(rider, 1400, 0)
  assert.equal(rider.incident.phase, 'call')
  advanceCase(rider, 0)
  tickCases(rider, 4700, 0)
  beginChase(rider)
  let outcome
  for (let i = 0; i < 500 && !outcome; i++) {
    rider.y -= speed / 10
    outcome = pursue(rider, 0.1)
  }
  assert.equal(outcome, speed ? 'escaped' : 'caught')
  finishChase(rider, outcome)
  advanceCase(rider, 0)
  assert.equal(rider.incident.phase, 'court')
  assert(rider.incident.guilty)
  advanceCase(rider, 0)
  advanceCase(rider, 0)
  assert.equal(rider.incident.until, 45000)
}
console.log('Scenario checks passed')
