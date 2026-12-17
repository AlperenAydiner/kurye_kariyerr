import assert from 'node:assert/strict'
import {
  advanceCase,
  crash,
  caseText,
  day,
  durations,
  remaining,
  sentence,
  tickCases,
} from '../public/incidents.js?v=13'
import { nearby, body, struckWalker } from '../public/contacts.js?v=9'

const player = { velocity: 14, stage: 'deliver', order: { home: 22 }, cargo: true }
const walker = { seed: 5, x: 0, y: -1.25, radius: 0.31 }
nearby.push(body(0, -1.25, 0, 1))
assert.equal(struckWalker(0, 0, 0), undefined)
nearby.push(walker)
assert.equal(struckWalker(0, 0, 0), walker)
assert.equal(struckWalker(0, 0, Math.PI / 2), undefined)
function scene(s, values) {
  crash(s, walker, null, () => values.shift())
  for (const phase of ['impact', 'call', 'police', 'report', 'rescue', 'dispatch']) {
    assert.equal(s.incident.phase, phase)
    if (durations[phase]) {
      assert.equal(tickCases(s, durations[phase] - 1, 0), false)
      assert(tickCases(s, 1, 0))
    } else assert(advanceCase(s, 0))
  }
  assert.equal(s.incident, null)
}
assert.equal(sentence, 300000)
scene(player, [0.1, 0.8, 0.75])
assert.equal(player.docket[0].limb, 'leg')
scene(player, [0.99, 0.99, 0])
assert.equal(player.docket[0].id, 2)
assert(!tickCases(player, day * 2 - 1, 0))
assert(tickCases(player, 1, 0))
assert.equal(player.incident.phase, 'court')
assert(!player.incident.guilty)
advanceCase(player, 0)
assert.equal(player.incident.phase, 'verdict')
advanceCase(player, 0)
assert.equal(player.incident, null)
assert(tickCases(player, day * 2, 0))
advanceCase(player, 0)
assert(player.incident.guilty)
advanceCase(player, 7000)
assert.equal(player.incident.phase, 'cell')
const saved = JSON.parse(JSON.stringify(player))
assert.equal(remaining(saved.incident, 7000), '05:00')
assert.equal(remaining(saved.incident, 306999), '00:01')
assert(!advanceCase(saved, 306999))
assert(tickCases(saved, 1, 307000))
assert.equal(saved.incident.phase, 'release')
advanceCase(saved, 307000)
assert.equal(saved.incident, null)
assert.equal(saved.docket.length, 0)
assert(saved.cargo && saved.order.home === 22 && saved.stage === 'deliver')
scene(saved, [0.1, 0, 0.1])
assert.equal(saved.docket[0].limb, 'arm')
console.log('Incident checks passed')
for (const [speed, injury] of [
  [4, 'Hafif'],
  [19, 'Hafif'],
  [20, 'Orta'],
  [39, 'Orta'],
  [40, 'Ağır'],
  [69, 'Ağır'],
  [70, 'Kritik'],
  [165, 'Kritik'],
]) {
  for (const roll of [0, 0.99]) {
    const s = { velocity: speed / 3.6 }
    crash(s, walker, null, () => roll)
    assert.equal(s.incident.injury, injury)
    if (speed < 40) assert.equal(s.incident.limb, null)
    s.incident.phase = 'report'
    const text = caseText(s)[1]
    assert(text.includes(injury + ' yaralanma'))
    assert(text.includes(speed + ' km/sa'))
  }
}
console.log('Injury tiers and report checks passed')
