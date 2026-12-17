import assert from 'node:assert/strict'
import { advanceCase, caseText, tickCases } from '../public/incidents.js?v=13'

// Load the real interaction handlers with inert UI controls and no audio.
globalThis.document = {
  querySelectorAll: () => [],
  querySelector: () => ({}),
  getElementById: () => ({ classList: { toggle() {} } }),
  addEventListener() {},
}
const { sitePlay, siteJob } = await import('../public/siteplay.js?v=14')
for (const result of ['win', 'lose', 'retreat']) {
  for (const call of ['early', 'manual', 'automatic']) {
    let hearings = 0
    // Legal "Yüzleş" position near the outer edge of the marker, beyond punch range.
    let s = {
      x: 1.42,
      y: 3.45,
      stage: 'confront',
      order: { block: 0 },
      site: { called: true, arrival: 5300 },
    }
    const play = sitePlay({
      state: () => s,
      change(stage) {
        s.stage = stage
        s.site.since = 0
      },
      trial() {
        hearings++
      },
      refresh() {
        assert(siteJob(s))
      },
      close() {},
      release() {},
    })
    play.actions.brawl()
    if (result === 'retreat') s.y = 6
    for (let i = 0; i < 120 && s.stage === 'fight'; i++) {
      if (result === 'win' && i % 7 === 0) play.punch()
      play.update(80)
    }
    assert.equal(s.stage, 'injured')
    assert.equal(s.site.won, result === 'win')
    if (call === 'early') play.interact()
    // Resume from a career save, including an early 112 tap during the fall.
    s = JSON.parse(JSON.stringify(s))
    play.update(999)
    assert.equal(hearings, 0)
    play.update(1)
    if (call === 'manual') play.interact()
    if (call === 'automatic') {
      assert.equal(hearings, 0)
      for (let i = 0; i < 3; i++) play.update(1000)
    }
    assert.equal(hearings, 1)
    assert.equal(s.incident.phase, 'court')
    assert.equal(s.incident.defendants, 11)
    assert.equal(s.incident.won, result === 'win')
    s.incident.defense = call === 'early' ? 'record' : 'accept'
    advanceCase(s, 0)
    if (s.incident.phase === 'evidence') advanceCase(s, 0)
    assert.equal(caseText(s)[2], 'Mapusun yolunu tut')
    advanceCase(s, 0)
    assert.equal(s.incident.phase, 'cell')
    assert(tickCases(s, 1, 45000))
    assert.equal(s.incident.phase, 'release')
    advanceCase(s, 45000)
    assert.equal(s.stage, 'exitSite')
    play.update(80)
    assert.equal(hearings, 1)
  }
}
console.log('9 site fight → group court → ward → release checks passed')
