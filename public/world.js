export const blockW = 320,
  blockH = 288,
  count = 5
export const width = blockW * count,
  height = blockH * count
export const streetNames = [
  'Beşevler',
  'Aşkabat Cd. (7. Cadde)',
  'Azerbaycan Cd.',
  'Taşkent Cd.',
  'Kazakistan Cd.',
  'Emek',
]
export const crossStreets = [
  '1. Cadde',
  '36. Sokak',
  '42. Sokak',
  '54. Sokak',
  '60. Sokak',
  'Milli Kütüphane',
]
export const point = (x, y) => ({ x, y })
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
export const clamp = (n, a, b) => Math.min(b, Math.max(a, n))
export const places = []
export const shops = [],
  homes = []
const restaurants = [
  ['Ankara Döner', 'Et döner'],
  ['Simit Fırını', 'Simit ve çay'],
  ['Bahçeli Pide', 'Kıymalı pide'],
  ['Tostçu Ali', 'Karışık tost'],
  ['7. Cadde Burger', 'Çizburger'],
  ['Usta Kebap', 'Adana dürüm'],
  ['Ege Lokantası', 'Ev yemeği'],
  ['Kahve Evi', 'Latte ve kek'],
  ['Köfteci Can', 'Köfte ekmek'],
  ['Pizza Durağı', 'Karışık pizza'],
]
const apartments = [
  'Güneş',
  'Menekşe',
  'Lale',
  'Başkent',
  'Çınar',
  'Kardelen',
  'Dostlar',
  'Pınar',
  'Yıldız',
  'Özlem',
  'Defne',
  'Akasya',
  'Emek',
]
for (let row = 0; row < count; row++) {
  for (let col = 0; col < count; col++) {
    const id = places.length
    const park = [6, 18].includes(id)
    const shop = [0, 2, 4, 7, 10, 12, 14, 16, 20, 23].includes(id)
    const name = park
      ? id === 6
        ? 'Bahçeli Parkı'
        : 'Emek Parkı'
      : shop
        ? restaurants[shops.length][0]
        : apartments[homes.length] + ' Apt.'
    const x = col * blockW + 160,
      y = row * blockH + 208
    const place = {
      id,
      x,
      y,
      name,
      shop,
      park,
      address: streetNames[row + 1] + ' No. ' + (col * 8 + row + 1),
    }
    if (shop) {
      place.food = restaurants[shops.length][1]
      shops.push(place)
    } else if (!park) homes.push(place)
    places.push(place)
  }
}

export const doors = [point(52, 129), point(158, 129), point(264, 129)]
export const exit = point(160, 222),
  lift = point(160, 104),
  counter = point(160, 126)
export const tables = [point(54, 162), point(260, 158)]
const obstacles = {
  shop: tables.map((p) => [p.x - 41, p.y - 27, p.x + 41, p.y + 27]),
  lobby: [
    [0, 130, 85, 180],
    [235, 130, 320, 180],
  ],
  floor: [],
}
export function valid(scene, x, y) {
  if (scene === 'city') {
    if (x < -40 || x > width + 40 || y < -40 || y > height + 40) return false
    const col = Math.floor(x / blockW),
      row = Math.floor(y / blockH)
    if (col < 0 || col >= count || row < 0 || row >= count || places[row * count + col].park)
      return true
    const dx = x - col * blockW,
      dy = y - row * blockH
    return dx <= 60 || dx >= 260 || dy <= 44 || dy >= 196
  }
  const minY = scene === 'shop' ? 115 : 98
  return (
    x >= 18 &&
    x <= 302 &&
    y >= minY &&
    y <= 226 &&
    !obstacles[scene].some(([l, t, r, b]) => x > l && x < r && y > t && y < b)
  )
}

function roadDistance(x, y) {
  return Math.min(
    Math.abs(x - blockW * Math.round(x / blockW)),
    Math.abs(y - blockH * Math.round(y / blockH)),
  )
}

// Weighted grid routing keeps the rider on avenues but also reaches arbitrary parking spots.
const step = 8,
  cols = width / step + 11,
  rows = height / step + 11
const cell = (x, y) => Math.round((y + 40) / step) * cols + Math.round((x + 40) / step)
const position = (i) => point((i % cols) * step - 40, Math.floor(i / cols) * step - 40)
const costs = new Uint8Array(cols * rows)
for (let i = 0; i < costs.length; i++) {
  const { x, y } = position(i)
  if (valid('city', x, y)) costs[i] = roadDistance(x, y) <= 10 ? 1 : roadDistance(x, y) <= 35 ? 2 : 4
}

// Continuous movement can leave the player closer to a blocked cell than a walkable one.
function nearestCell(p, scene) {
  const center = cell(p.x, p.y)
  let closest = center,
    best = Infinity
  for (const offset of [0, -1, 1, cols, -cols, cols + 1, cols - 1, -cols + 1, -cols - 1]) {
    const index = center + offset
    const pos = position(index)
    if (!valid(scene, pos.x, pos.y)) continue
    const dist = distance(pos, p)
    if (dist < best) {
      closest = index
      best = dist
    }
  }
  return closest
}

export function route(start, end, scene, riding) {
  const outside = scene === 'city'
  const from = nearestCell(start, scene),
    to = nearestCell(end, scene)
  const prev = new Int32Array(costs.length).fill(-1)
  const cost = new Int32Array(costs.length).fill(1e6)
  const queue = [[from]]
  cost[from] = 0
  for (let score = 0; score < queue.length && cost[to] > score; score++) {
    if (!queue[score]) continue
    for (const i of queue[score]) {
      if (cost[i] !== score) continue
      for (const delta of [1, -1, cols, -cols]) {
        const j = i + delta
        if (
          j < 0 ||
          j >= costs.length ||
          (delta === 1 && j % cols === 0) ||
          (delta === -1 && i % cols === 0)
        )
          continue
        if (outside) {
          if (!costs[j]) continue
        } else {
          const p = position(j)
          if (!valid(scene, p.x, p.y)) continue
        }
        const next = score + (riding ? costs[j] : 1)
        if (cost[j] <= next) continue
        cost[j] = next
        prev[j] = i
        queue[next] ??= []
        queue[next].push(j)
      }
    }
  }
  const path = [point(end.x, end.y)]
  if (prev[to] === -1) return path
  let last = 0
  for (let i = to; i !== from; i = prev[i]) {
    const delta = i - prev[i]
    if (delta !== last) path.push(position(i))
    last = delta
  }
  path.push(position(from))
  return path.reverse()
}
