import data from './ankara.js'
import { distance, clamp } from './world.js'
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
function area(points, color) {
  ctx.beginPath()
  for (const [x, y] of points) ctx.lineTo(x, y)
  ctx.fillStyle = color
  ctx.fill()
}
for (const [poly] of data.parks) area(poly, '#86b978')
for (const [poly] of data.houses) area(poly, '#b4a797')
for (const [name, w, mode, line] of data.roads) {
  ctx.beginPath()
  for (const [x, y] of line) ctx.lineTo(x, y)
  ctx.lineWidth = w + 1
  ctx.strokeStyle = mode === 2 ? '#fff2cf' : w >= 7 ? '#e69853' : '#fffaf1'
  ctx.stroke()
}
for (const ring of data.boundary) {
  ctx.beginPath()
  for (const [x, y] of ring) ctx.lineTo(x, y)
  ctx.setLineDash([7, 6])
  ctx.strokeStyle = '#9e8067'
  ctx.lineWidth = 1.5
  ctx.stroke()
}
const focus = { x: 870, y: 185, scale: 1 }
export function map(canvas, s, points, full = false) {
  const c = canvas.getContext('2d'),
    size = canvas.width
  const k = full ? (size / 2090) * focus.scale : size / 255
  const center = full ? focus : s
  const pos = (x, y) => [size / 2 + (x - center.x) * k, size / 2 + (y - center.y) * k]
  c.fillStyle = '#dbd5bf'
  c.fillRect(0, 0, size, size)
  c.drawImage(base, ...pos(-125 / 1.1, -1000), (base.width * k) / 1.1, (base.height * k) / 1.1)
  if (full) {
    const occupied = [],
      shown = new Set()
    function label(text, x, y, size = 26) {
      const [u, v] = pos(x, y)
      if (shown.has(text) || v < 20 || v > canvas.height - 10) return
      c.font = size + 'px Barlow'
      const half = c.measureText(text).width / 2 + 8
      if (u < half || u > canvas.width - half) return
      if (occupied.some(([a, b, w]) => Math.abs(u - a) < half + w && Math.abs(v - b) < size + 4)) return
      shown.add(text)
      occupied.push([u, v, half])
      c.textAlign = 'center'
      c.lineWidth = 6
      c.strokeStyle = '#fffbe6'
      c.fillStyle = '#292e43'
      c.strokeText(text, u, v)
      c.fillText(text, u, v)
    }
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
        name.startsWith('Aşkabat') ||
        name.startsWith('Azerbaycan')
      )
        continue
      label(name, ...line[Math.floor(line.length / 2)], w >= 7 ? 27 : 23)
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
    const f = full ? 1 : Math.min(1, 103 / Math.max(Math.abs(s.x - target.x), Math.abs(s.y - target.y)))
    dot(s.x + (target.x - s.x) * f, s.y + (target.y - s.y) * f, 14, '#ffcb15')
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
  Object.assign(focus, { x: s.x, y: s.y, scale: 2 })
  let drag
  const render = () => map(canvas, s, points, true)
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = { x: e.clientX, y: e.clientY }
  }
  canvas.onpointermove = (e) => {
    if (!drag) return
    const factor = 2090 / (canvas.clientWidth * focus.scale)
    focus.x = clamp(focus.x + (drag.x - e.clientX) * factor, 130, 1700)
    focus.y = clamp(focus.y + (drag.y - e.clientY) * factor, -850, 1200)
    drag = { x: e.clientX, y: e.clientY }
    render()
  }
  canvas.onlostpointercapture = () => (drag = null)
  document.getElementById('zoomIn').onclick = () => {
    if (focus.scale === 1) {
      focus.x = s.x
      focus.y = s.y
    }
    focus.scale = Math.min(10, focus.scale * 2)
    render()
  }
  document.getElementById('zoomOut').onclick = () => {
    focus.scale = Math.max(1, focus.scale / 2)
    if (focus.scale === 1) Object.assign(focus, { x: 870, y: 185 })
    render()
  }
  render()
}
