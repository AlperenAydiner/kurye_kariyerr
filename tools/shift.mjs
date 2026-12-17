import {
  closingPlan,
  sleepUntilMorning,
  distanceText,
  routeLength,
  bed,
  residence,
} from '../public/duty.js?v=13'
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
import { tickCases } from '../public/incidents.js?v=13'
import { dispatch } from '../public/dispatch.js?v=13'
import { spawn, roadDistance, distance, route, valid } from '../public/world.js?v=13'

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

const late = { stage: 'wait', count: 0, money: 0 }
initShift(late, 1)
reward(late, fee)
tickCases(late, day / 24 - 1, 0)
assert.equal(clock(late), '01:59')
assert.equal(closingPlan(late), null)
tickCases(late, 1, 0)
assert.equal(clock(late), '02:00')
for (const stage of ['wait', 'offer']) assert.equal(closingPlan({ ...late, stage }), 'now')
for (const stage of ['restaurant', 'pickup', 'deliver', 'enter', 'return', 'down'])
  assert.equal(closingPlan({ ...late, stage }), 'after')
for (const stage of ['offline', 'homebound', 'rest', 'awake'])
  assert.equal(closingPlan({ ...late, stage }), null)
assert.equal(closingPlan({ ...late, stage: 'deliver', afterOrder: 'offline' }), null)
late.docket = [{ phase: 'court', due: day - 1 }]
sleepUntilMorning(late)
assert.equal(clock(late), '06:00')
assert.equal(closingPlan(late), null)
assert.equal(late.shift.number, 2)
assert.equal(late.money, fee)
assert.equal(late.previousShift.earnings, fee)
assert.equal(late.shift.earnings, 0)
assert(tickCases(late, 1, 0))
assert.equal(late.incident.phase, 'court')
assert.equal(
  routeLength({ x: 0, y: 0 }, [
    { x: 300, y: 400 },
    { x: 300, y: 900 },
  ]),
  1000,
)
assert.equal(distanceText(1250), '1,25 km')
assert.equal(distanceText(230), '0,23 km')
assert.equal(distanceText(6.5), '7 m')
assert(valid('flat', bed.x, bed.y))
assert(!valid('flat', 0, -2.2))
assert(valid('city', residence.x, residence.y))
assert(valid('city', residence.curb.x, residence.curb.y))
console.log('Closing time, rest and remaining route checks passed')
