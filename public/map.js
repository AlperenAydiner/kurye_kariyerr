import { residence, estateEntrance } from './duty.js?v=13'
import { sunlight } from './shift.js?v=10'
import { islands, fences } from './surfaces.js?v=12'
import land from './relief.js?v=4'
import { config } from './settings.js?v=12'
import data from './ankara.js?v=3'
import { distance, clamp, inside } from './world.js?v=13'
const base = document.createElement('canvas')
base.width = 2048
base.height = 2450
const ctx = base.getContext('2d')
ctx.translate(125, 1100)
ctx.scale(1.1, 1.1)
ctx.lineCap = 'round'
ctx.lineJoin = 'round'
ctx.fillStyle = '#dbd5bf'
ctx.fillRect(-200, -1200, 2300, 2600)
const parcels = data.houses.map(([ring, levels, kind, name], id) => {
  const xs = ring.map((p) => p[0]),
    ys = ring.map((p) => p[1])
  const minX = Math.min(...xs),
    minY = Math.min(...ys),
    maxX = Math.max(...xs),
    maxY = Math.max(...ys)
  return {
    id,
    ring,
    levels,
    name,
    minX,
    minY,
    maxX,
    maxY,
    x: (minX + maxX) / 2,
    y: (minY + maxY) / 2,
  }
})
function basemap(ctx, center, k) {
  const half = 450 / k
  function area(points, color) {
    ctx.beginPath()
    for (const [x, y] of points) ctx.lineTo(x, y)
    ctx.closePath()
    ctx.fillStyle = color
    ctx.fill()
  }
  for (const ring of land.wood) area(ring, '#8fbf80')
  if (config.infill) for (const ring of land.infill) area(ring, '#c5bcb0')
  if (config.landmark)
    area(
      [
        [1542, 0],
        [1579, 45],
        [1539, 79],
        [1500, 33],
      ],
      '#967046',
    )
  for (const [poly] of data.parks) area(poly, '#8fbf80')
  for (const [name, w, mode, line] of data.roads) {
    ctx.beginPath()
    for (const [x, y] of line) ctx.lineTo(x, y)
    ctx.lineWidth = w + 1
    ctx.strokeStyle = mode === 2 ? '#fff2cf' : w >= 7 ? '#e9ad72' : '#fffaf1'
    ctx.stroke()
  }
  for (const ring of islands) area(ring, '#a79f93')
  if (center && k >= 3) {
    ctx.strokeStyle = '#867e75'
    ctx.lineWidth = 0.35
    ctx.beginPath()
    for (const [x, y, u, v] of fences) {
      if (Math.abs(center.x - x) > half + 18 || Math.abs(center.y - y) > half + 18) continue
      ctx.moveTo(x, y)
      ctx.lineTo(u, v)
    }
    ctx.stroke()
  }
  for (const p of parcels) {
    if (
      center &&
      (p.maxX < center.x - half ||
        p.minX > center.x + half ||
        p.maxY < center.y - half ||
        p.minY > center.y + half)
    )
      continue
    area(p.ring, center?.selected === p.id ? '#efab67' : '#b6aba0')
    if (center) {
      ctx.strokeStyle = '#8f8176'
      ctx.lineWidth = 1.6 / k
      ctx.stroke()
    }
  }
  for (const ring of data.boundary) {
    ctx.beginPath()
    for (const [x, y] of ring) ctx.lineTo(x, y)
    ctx.setLineDash([7, 6])
    ctx.strokeStyle = '#9e8067'
    ctx.lineWidth = 1.5
    ctx.stroke()
  }
}
basemap(ctx, null, 1.1)
const focus = { x: 870, y: 185, scale: 1 }
export function map(canvas, s, points, full = false) {
  const c = canvas.getContext('2d'),
    size = canvas.width
  const k = full ? (size / 2090) * focus.scale : size / 255
  const center = full ? focus : s
  const pos = (x, y) => [size / 2 + (x - center.x) * k, size / 2 + (y - center.y) * k]
  c.fillStyle = '#dbd5bf'
  c.fillRect(0, 0, size, size)
  if (full && focus.scale >= 4) {
    c.save()
    c.translate(...pos(0, 0))
    c.scale(k, k)
    c.lineJoin = c.lineCap = 'round'
    basemap(c, center, k)
    c.restore()
  } else
    c.drawImage(base, ...pos(-125 / 1.1, -1000), (base.width * k) / 1.1, (base.height * k) / 1.1)
  if (!full) {
    // Dim the base only. Route, player and destination keep their original contrast.
    c.save()
    c.globalAlpha = sunlight(s).night * 0.79
    c.globalCompositeOperation = 'multiply'
    c.fillStyle = '#405679'
    c.fillRect(0, 0, size, size)
    c.restore()
  }
  if (full) {
    const occupied = [],
      shown = new Set()
    function label(text, x, y, size = 26, key = text, ink = '#292e43') {
      const [u, v] = pos(x, y)
      if (shown.has(key) || u < 0 || u > canvas.width || v < 20 || v > canvas.height - 10) return
      c.font = size + 'px Barlow'
      const half = c.measureText(text).width / 2 + 8
      if (u < half || u > canvas.width - half) return
      if (occupied.some(([a, b, w]) => Math.abs(u - a) < half + w && Math.abs(v - b) < size + 4))
        return
      shown.add(key)
      occupied.push([u, v, half])
      c.textAlign = 'center'
      c.lineWidth = 6
      c.strokeStyle = '#fffbe6'
      c.fillStyle = ink
      c.strokeText(text, u, v)
      c.fillText(text, u, v)
    }
    if (s.stage !== 'free')
      label('Evim', residence.x, residence.y - 25 / k, 28, 'residence', '#116455')
    label('Vadi Park', estateEntrance.x, estateEntrance.y, 27, 'estate', '#874206')
    if (config.landmark) label('Anıtkabir', 1540, 40, 30)
    if (focus.scale >= 8) {
      for (const [x, y, no] of data.numbers) label(no, x, y, 30, x + ',' + y, '#0b4483')
      for (const p of parcels) if (p.name) label(p.name, p.x, p.y, 26)
    }
    if (focus.scale >= 4)
      for (const [x, y, , name, ref] of data.stops)
        label('▣ ' + (name || ref), x, y, 24, ref || name, '#105b89')
    label('Aşkabat Cd. (7. Cadde)', 546, 485, 26)
    label('Azerbaycan Cd.', 530, -310, 26)
    if (focus.scale < 2) {
      label('BAHÇELİEVLER', 554, -240, 30)
      label('YUKARI BAHÇELİEVLER', 801, 420, 30)
    }
    for (const [ring, name] of data.parks) if (name) label(name, ...ring[0], 23)
    for (const [name, w, , line] of data.roads) {
      if (
        !name ||
        (w < 7 && focus.scale < 2) ||
        (focus.scale < 4 && (name.startsWith('Aşkabat') || name.startsWith('Azerbaycan')))
      )
        continue
      if (focus.scale < 4) label(name, ...line[Math.floor(line.length / 2)], w >= 7 ? 27 : 23)
      else
        for (let i = 1; i < line.length; i++) {
          const [x, y] = line[i - 1],
            [xx, yy] = line[i]
          const n = Math.ceil((Math.hypot(xx - x, yy - y) * k) / 260)
          for (let j = 0; j < n; j++)
            label(name, x + ((xx - x) * (j + 0.5)) / n, y + ((yy - y) * (j + 0.5)) / n, 25)
        }
    }
    if (focus.scale >= 3) for (const [p, n] of data.labels) label(n, ...p, 22)
  }
  const dot = (x, y, r, color) => {
    c.beginPath()
    c.arc(...pos(x, y), r, 0, Math.PI * 2)
    c.fillStyle = color
    c.strokeStyle = '#141e35'
    c.lineWidth = 4
    c.fill()
    c.stroke()
  }
  if (s.chase) dot(s.chase.patrol.x, s.chase.patrol.y, 15, '#ed2946')
  if (s.crossing) dot(s.crossing.x, s.crossing.y, 10, '#ffbe13')
  if (points.length) {
    c.lineJoin = c.lineCap = 'round'
    c.beginPath()
    for (const p of [s, ...points]) c.lineTo(...pos(p.x, p.y))
    c.lineWidth = full ? 14 : 15
    c.strokeStyle = '#233656'
    c.stroke()
    c.lineWidth = 8
    c.strokeStyle = '#00ccff'
    c.stroke()
    const target = points.at(-1)
    const f = full
      ? 1
      : Math.min(1, 103 / Math.max(Math.abs(s.x - target.x), Math.abs(s.y - target.y)))
    dot(s.x + (target.x - s.x) * f, s.y + (target.y - s.y) * f, 14, '#ffcb15')
  }
  if (s.stage !== 'free') {
    c.save()
    c.translate(...pos(residence.x, residence.y))
    c.fillStyle = '#127368'
    c.lineWidth = 3
    c.strokeStyle = '#fffbe6'
    c.beginPath()
    c.moveTo(-14, -1)
    c.lineTo(0, -14)
    c.lineTo(14, -1)
    c.lineTo(11, -1)
    c.lineTo(11, 12)
    c.lineTo(-11, 12)
    c.lineTo(-11, -1)
    c.closePath()
    c.fill()
    c.stroke()
    c.fillStyle = '#fffbe6'
    c.fillRect(-3, 1, 6, 11)
    c.restore()
  }
  if (!s.riding && distance(s, s.park) > 4) dot(s.park.x, s.park.y, 10, '#ff592b')
  c.save()
  c.translate(...pos(s.x, s.y))
  c.rotate(s.heading)
  c.beginPath()
  c.moveTo(0, -23)
  c.lineTo(15, 16)
  c.lineTo(0, 10)
  c.lineTo(-15, 16)
  c.closePath()
  c.lineWidth = 5
  c.strokeStyle = '#171e33'
  c.stroke()
  c.fillStyle = '#0069ed'
  c.fill()
  c.restore()
}
export function atlasControls(canvas, s, points) {
  Object.assign(focus, { x: s.x, y: s.y, scale: 2, selected: -1 })
  let drag, start
  const render = () => map(canvas, s, points, true)
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    start = drag = { x: e.clientX, y: e.clientY }
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    const factor = 2090 / (canvas.clientWidth * focus.scale)
    focus.x = clamp(focus.x + (drag.x - e.clientX) * factor, 130, 1700)
    focus.y = clamp(focus.y + (drag.y - e.clientY) * factor, -850, 1200)
    drag = { x: e.clientX, y: e.clientY }
    render()
  }
  canvas.onpointerup = (e) => {
    if (!start || Math.hypot(start.x - e.clientX, start.y - e.clientY) > 7) return
    const rect = canvas.getBoundingClientRect()
    const x = focus.x + (((e.clientX - rect.left) / rect.width - 0.5) * 2090) / focus.scale
    const y = focus.y + (((e.clientY - rect.top) / rect.height - 0.5) * 2090) / focus.scale
    const p = parcels.find(
      (p) => x >= p.minX && x <= p.maxX && y >= p.minY && y <= p.maxY && inside(x, y, p.ring),
    )
    const info = document.getElementById('parcel')
    if (!p) {
      focus.selected = -1
      info.textContent = 'Bina bilgisi için haritadaki bir binaya dokun.'
    } else {
      focus.selected = p.id
      const numbers = data.numbers.filter((n) => n[3] === p.id).map((n) => n[2])
      const stores = [...data.shops, ...data.fronts].filter((a) => a[2] === p.id).map((a) => a[0])
      info.textContent =
        [
          p.name,
          p.levels ? p.levels + ' kat' : '',
          numbers.length ? 'Kapı no. ' + numbers.join(', ') : '',
          ...stores,
        ]
          .filter(Boolean)
          .join(' · ') || 'Bina bilgisi bulunamadı.'
      if (focus.scale < 8) Object.assign(focus, { x: p.x, y: p.y, scale: 8 })
    }
    render()
  }
  canvas.onlostpointercapture = () => (drag = null)
  document.getElementById('zoomIn').onclick = () => {
    if (focus.scale === 1) {
      focus.x = s.x
      focus.y = s.y
    }
    focus.scale = Math.min(64, focus.scale * 2)
    render()
  }
  document.getElementById('zoomOut').onclick = () => {
    focus.scale = Math.max(1, focus.scale / 2)
    if (focus.scale === 1) Object.assign(focus, { x: 870, y: 185 })
    render()
  }
  render()
}
