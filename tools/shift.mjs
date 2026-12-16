import assert from 'node:assert/strict'
import {
  day,
  gameDay,
  clock,
  sunlight,
  initShift,
  rollover,
  reward,
  goal,
  fee,
} from '../public/shift.js?v=10'
import { tickCases } from '../public/incidents.js?v=10'
import { dispatch } from '../public/dispatch.js?v=9'
import { spawn, roadDistance, distance, route, valid } from '../public/world.js?v=9'

const s = { count: 0, money: 0, stage: 'deliver', cargo: true }
initShift(s)
assert.equal(day, 720000)
assert.equal(clock(s), '06:00')
tickCases(s, day / 4, 0)
assert.equal(clock(s), '12:00')
assert.equal(sunlight(s).night, 0)
tickCases(s, day / 4, 0)
assert.equal(clock(s), '18:00')
assert(sunlight(s).dusk > 0.8)
tickCases(s, day / 4, 0)
assert.equal(clock(s), '00:00')
assert.equal(sunlight(s).night, 1)
for (let i = 1; i <= 3; i++) {
  const { amount, premium } = reward(s, fee)
  assert.equal(amount, i === 3 ? 1200 : 900)
  assert.equal(premium, i === 3 ? 300 : 0)
}
assert.equal(s.money, 3000)
assert.equal(s.shift.earnings, goal)
s.money -= 120
assert.equal(reward(s, fee).amount, 900)
assert.equal(s.shift.earnings, 3900)
tickCases(s, day / 4 - 1, 0)
assert.equal(clock(s), '05:59')
assert(!rollover(s))
tickCases(s, 1, 0)
assert(rollover(s))
assert.equal(clock(s), '06:00')
assert.equal(s.shift.number, 2)
assert.equal(s.shift.earnings, 0)
assert.equal(s.previousShift.packages, 4)
assert.equal(s.money, 3780)
assert(s.cargo && s.stage === 'deliver')
const resume = JSON.parse(JSON.stringify(s))
initShift(resume)
assert.deepEqual(resume, s)
for (let i = 0; i < 3; i++) reward(resume, fee + 70)
assert.equal(resume.shift.earnings, 3210)
const old = {
  dutyTime: 135000,
  docket: [{ due: 315000 }],
  incident: { phase: 'cell', until: 123456 },
  money: 120,
  count: 3,
}
initShift(old)
assert.equal(gameDay(old), 2)
assert.equal(old.docket[0].due - old.dutyTime, 2 * day)
assert.equal(old.incident.until, 123456)
assert.equal(old.money, 120)
assert.equal(old.count, 3)
const sixMinuteSave = {
  dutyTime: 630000,
  shift: { number: 2, packages: 3, earnings: 3000 },
  money: 3900,
  incident: { due: 1350000, until: 999999 },
  docket: [{ due: 1710000 }],
}
initShift(sixMinuteSave)
initShift(sixMinuteSave)
assert.equal(clock(sixMinuteSave), '00:00')
assert.equal(sixMinuteSave.incident.due - sixMinuteSave.dutyTime, day * 2)
assert.equal(sixMinuteSave.docket[0].due - sixMinuteSave.dutyTime, day * 3)
assert.equal(sixMinuteSave.incident.until, 999999)
assert(!rollover(sixMinuteSave))
assert.equal(sixMinuteSave.shift.earnings, 3000)
assert.equal(reward(sixMinuteSave, fee).premium, 0)
assert.equal(sixMinuteSave.money, 4800)
const free = {}
initShift(free, 22)
assert.equal(clock(free), '22:00')

let state = { ...spawn, riding: true, recentHomes: [] }
let total = 0
for (let i = 0; i < 12; i++) {
  state.offers = i
  const [shop, home] = dispatch(state)
  assert(!state.recentHomes.includes(home.id))
  state.recentHomes = [...state.recentHomes, home.id].slice(-8)
  state.lastShop = shop.id
  total += roadDistance(state, shop.curb) + roadDistance(shop.curb, home.curb)
  for (const goal of [shop.curb, home.curb]) {
    let prev = state
    for (const pt of route(state, goal, 'city', true)) {
      const n = Math.ceil(distance(prev, pt) * 3)
      for (let j = 1; j <= n; j++)
        assert(
          valid('city', prev.x + ((pt.x - prev.x) * j) / n, prev.y + ((pt.y - prev.y) * j) / n),
        )
      prev = pt
    }
    Object.assign(state, goal)
  }
}
assert(total / 12 < 425)
console.log('Shift OK. Average distance per order:', Math.round(total / 12), 'm')
