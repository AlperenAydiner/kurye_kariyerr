import { landmarks } from './frontage.js?v=6'
import { config } from './settings.js?v=6'
import { finish } from './lighting.js?v=6'
import * as T from './three/three.module.min.js'
import { Batch, texture } from './geometry.js?v=6'
import data from './ankara.js?v=3'

const photos = new Map()
export function photo(file) {
  if (photos.has(file)) return photos.get(file)
  const fallback = texture(2, 2, (g) => {
    if (file === 'cinar.webp') return
    g.fillStyle =
      {
        'asfalt.webp': '#84807b',
        'asfalt-normal.webp': '#8080ff',
        'parke.webp': '#928982',
        'kaldirim.webp': '#87817b',
        'acik.webp': '#93bcea',
        'kapali.webp': '#b2bbcc',
        'vitrin.webp': '#384048',
      }[file] || '#cbc9c6'
    g.fillRect(0, 0, 2, 2)
  })
  const tex = new T.Texture(fallback.image)
  tex.needsUpdate = true
  photos.set(file, tex)
  new T.ImageLoader().load(new URL(file, import.meta.url).href, (img) => {
    // Release any 2 x 2 WebGL storage before uploading the full-size image.
    tex.dispose()
    tex.image = img
    tex.needsUpdate = true
  })
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}

for (const file of [
  'asfalt.webp',
  'parke.webp',
  'pencere.webp',
  'vitrin.webp',
  'cinar.webp',
  'kaldirim.webp',
  'acik.webp',
  'kapali.webp',
])
  photo(file)
if (config.quality >= 2) photo('asfalt-normal.webp')

// Each local x axis follows the facade. Positive z points out to the street.
export function frame(batch, x, z, angle) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  const at = (u, y, v) => [x + c * u + s * v, y, z - s * u + c * v]
  function block(u, y, v, w, h, d, col) {
    batch.block(...at(u, y, v), w, h, d, col, angle)
  }
  function face(u, y, v, w, h) {
    return [
      at(u - w / 2, y - h / 2, v),
      at(u + w / 2, y - h / 2, v),
      at(u + w / 2, y + h / 2, v),
      at(u - w / 2, y + h / 2, v),
    ]
  }
  return { block, face, at }
}
function image(batch, points, u, v, w, h, color = 0xffffff) {
  for (const i of [0, 1, 2, 0, 2, 3])
    batch.vertex(points[i], color, u + (i === 1 || i === 2 ? w : 0), v + (i > 1 ? h : 0))
}

// Pack names and plaques together so the number of draw calls doesn't scale with the number of doors.
function lettering(parent, labels) {
  if (!labels.length) return
  const width = 1024
  let x = 0,
    y = 0
  for (const item of labels) {
    item.w = item.small ? 96 : 512
    if (x + item.w > width) {
      y += 80
      x = 0
    }
    item.x = x
    item.y = y
    x += item.w
  }
  const height = y + 80
  const batch = new Batch()
  const map = texture(width, height, (ctx) => {
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    for (const { points, text, bg, fg, small, x, y, w } of labels) {
      ctx.fillStyle = bg
      ctx.fillRect(x, y, w, 80)
      if (small) {
        ctx.strokeStyle = '#f7eee3'
        ctx.lineWidth = 2
        ctx.strokeRect(x + 5, y + 5, w - 10, 70)
      }
      ctx.font = small ? 'bold 48px Arial' : '54px Barlow, sans-serif'
      ctx.fillStyle = fg
      if (!small) {
        ctx.shadowColor = '#000b'
        ctx.shadowBlur = 4
        ctx.shadowOffsetY = 4
      }
      ctx.fillText(text, x + w / 2, y + 41, w - (small ? 18 : 34))
      ctx.shadowColor = 'transparent'
      ctx.shadowBlur = ctx.shadowOffsetY = 0
      image(batch, points, (x + 2) / width, 1 - (y + 78) / height, (w - 4) / width, 76 / height)
    }
  })
  batch.build(parent, new T.MeshBasicMaterial({ map }), false)
}
const inks = [0x232a2f, 0x2e3c37, 0x412d27, 0x383537]
const signs = ['#164742', '#99281c', '#202637', '#214b75', '#5b3124', '#21222a', '#922130']
function shopColor(name, i) {
  if (/eczane|vodafone|aspava|döner/i.test(name)) return '#c12022'
  if (/migros|tavuk dünyası/i.test(name)) return '#e74a13'
  if (/bim|bİm/i.test(name)) return '#b52330'
  if (/krispy|starbucks/i.test(name)) return '#116042'
  return signs[i % signs.length]
}
function entrance(labels, origin, width, title, idx) {
  const { block, face } = origin
  const dark = inks[idx % inks.length]
  block(0, 1.45, 0.08, width, 2.94, 0.22, 0xb9b3a4)
  block(0, 1.29, 0.21, width - 0.16, 2.57, 0.1, dark)
  block(0, 1.25, 0.28, width * 0.71, 2.23, 0.06, 0x405058)
  for (const side of [-1, 1]) {
    block(side * width * 0.21, 1.24, 0.32, 0.044, 2.36, 0.07, 0xaeb5ac)
    block(side * width * 0.018, 1.26, 0.35, 0.04, 0.48, 0.08, 0xd4b991)
  }
  block(0, 0.17, 0.32, width * 0.78, 0.31, 0.04, dark)
  block(0, 2.17, 0.32, width * 0.83, 0.058, 0.08, dark)
  block(0, 2.95, 0.37, width + 0.22, 0.11, 0.95, 0x48474a)
  block(0, 0.057, 0.34, width + 0.16, 0.15, 0.72, 0xa19c94)
  if (width >= 2.1) {
    block(-width * 0.42, 1.27, 0.3, 0.18, 0.34, 0.05, 0x85898c)
    for (let i = 0; i < 4; i++)
      block(-width * 0.42, 1.17 + 0.06 * i, 0.335, 0.11, 0.022, 0.025, 0x25262b)
  }
  if (title)
    labels.push({
      points: face(0, 2.64, 0.28, width - 0.18, 0.43),
      text: title.toLocaleUpperCase('tr'),
      bg: '#252831',
      fg: '#ffe4aa',
    })
}
function shop(glass, labels, origin, w, name, type, idx, active) {
  const { block, face } = origin
  const text = name.replace(/ Bahçelievler$/i, '').toLocaleUpperCase('tr')
  const color = shopColor(name, idx)
  block(0, 1.63, 0.065, w, 3.27, 0.19, 0x282a2b)
  image(glass, face(0, 1.25, 0.17, w - 0.12, 2.48), 0.002, (7 - type) / 8 + 0.002, 0.996, 0.121)
  block(0, 2.89, 0.22, w, 0.78, 0.33, 0x222327)
  labels.push({ points: face(0, 2.9, 0.399, w - 0.1, 0.72), text, bg: color, fg: '#fffaf2' })
  block(0, 2.47, 0.35, w, 0.04, 0.09, 0xf5d7a7)
  block(-Math.min(0.41, w * 0.045), 1.17, 0.22, 0.033, 0.62, 0.06, 0xeddfc5)
  if (w > 2.35) {
    const count = Math.ceil(w / 2.2)
    block(0, 0.084, 0.24, w, 0.16, 0.42, 0x45474a)
    block(0, 2.16, 0.194, w, 0.046, 0.05, 0x1f2329)
    for (let i = 0; i <= count; i++) {
      const x = (w - 0.079) * (i / count - 0.5)
      block(x, 1.25, 0.209, 0.062, 2.55, 0.1, 0x272e34)
    }
    // Projecting illuminated cornice and recessed downlights.
    block(0, 3.28, 0.315, w + 0.055, 0.081, 0.69, 0x343639)
    for (let i = 0; i < count; i++)
      block(w * ((i + 0.5) / count - 0.5), 3.22, 0.56, 0.21, 0.044, 0.096, 0xffe6a6)
    for (let k of [-1, 1]) {
      block(k * (w / 2 - 0.075), 1.24, 0.253, 0.125, 2.53, 0.21, 0x303538)
      block(k * (w / 2 - 0.075), 1.26, 0.369, 0.026, 2.48, 0.024, 0xd3b28c)
    }
    if (w > 5 && idx % 3 === 0) {
      const u = w / 2 - 0.26
      block(u, 3.98, 0.34, 0.09, 0.065, 0.75, 0x333334)
      block(u, 3.72, 0.68, 0.091, 0.67, 0.72, color)
      for (const k of [-1, 1]) block(u, 3.72, 0.68 + k * 0.362, 0.11, 0.7, 0.05, 0xfaf0d2)
    }
  }
  if (type <= 1 && w > 3.2) {
    block(0, 2.41, 0.68, w, 0.09, 1.16, color)
    block(0, 2.34, 1.24, w, 0.2, 0.06, color)
    block(0, 2.26, 1.28, w, 0.024, 0.028, 0xffe9bc)
    for (const k of [-1, 1]) {
      const u = k * (w / 2 - 0.39)
      block(u, 0.32, 0.71, 0.52, 0.65, 0.55, 0x434345)
      block(u, 0.81, 0.71, 0.55, 0.42, 0.56, 0x416135)
      block(u, 1.06, 0.71, 0.44, 0.19, 0.44, 0x688046)
    }
  }
  if (active) {
    block(w * 0.5 - 0.08, 1.32, 0.27, 0.06, 2.47, 0.1, 0xffa126)
    block(-w * 0.5 + 0.08, 1.32, 0.27, 0.06, 2.47, 0.1, 0xffa126)
  }
}

function facades(id, parts, batch, glass, labels) {
  const [ring, , , title] = data.houses[id]
  for (const [edge, items] of parts) {
    const [x, z] = ring[edge],
      [xx, zz] = ring[(edge + 1) % ring.length]
    const len = Math.hypot(xx - x, zz - z),
      angle = Math.atan2(zz - z, x - xx)
    const mid = frame(batch, (x + xx) / 2, (z + zz) / 2, angle)
    landmarks(batch, labels, mid, id, edge)
    const along = ([a, b]) => ((a - x) * (xx - x) + (b - z) * (zz - z)) / len
    const faces = items.filter((f) => !f.plaque).sort((a, b) => along(a.pt) - along(b.pt))
    for (const [i, f] of faces.entries()) {
      if (id === 1336 && edge === 10 && f.type >= 0) continue
      if (id === 613 && edge === 1 && f.name === 'Vodafone') {
        shop(
          glass,
          labels,
          frame(batch, x + (xx - x) * 0.751, z + (zz - z) * 0.751, angle),
          9.44,
          f.name,
          f.type,
          id,
          false,
        )
        continue
      }
      const center = along(f.pt)
      const left = i ? (center - along(faces[i - 1].pt)) / 2 : center
      const right = i + 1 < faces.length ? (along(faces[i + 1].pt) - center) / 2 : len - center
      const residential = f.type < 0
      const width = Math.min(residential ? 2.65 : 11, 2 * Math.min(left, right) - 0.04)
      if (width < 0.9) continue
      const front = frame(batch, ...f.pt, angle)
      if (residential) entrance(labels, front, width, title, id)
      else shop(glass, labels, front, width, f.name, f.type, id + i, f.active)
    }
    if (id === 934 && edge === 4) shop(glass, labels, mid, 6.83, 'D&P', 2, id, false)
    if (id === 614 && edge === 1)
      shop(
        glass,
        labels,
        frame(batch, x + (xx - x) * 0.275, z + (zz - z) * 0.275, angle),
        7.53,
        'Moda',
        2,
        id,
        false,
      )
    let last = -2,
      row = 0
    for (const f of items.filter((f) => f.plaque).sort((a, b) => along(a.pt) - along(b.pt))) {
      const t = Math.min(len - 0.25, Math.max(0.25, along(f.pt)))
      const near = faces.find((b) => Math.abs(t - along(b.pt)) < 1.48)
      const off = near && Math.abs(t - along(near.pt)) < 0.57 ? (t > 1.35 ? -1 : 1) : 0
      const u = Math.max(0.24, Math.min(t + off, len - 0.24))
      row = Math.abs(last - u) < 0.54 ? (row + 1) % 3 : 0
      last = u
      const origin = frame(batch, x + ((xx - x) * u) / len, z + ((zz - z) * u) / len, angle)
      const h = 1.97 - 0.39 * row
      origin.block(0, h, 0.23, 0.48, 0.375, 0.05, 0x373b40)
      labels.push({
        points: origin.face(0, h, 0.39, 0.46, 0.36),
        text: f.plaque,
        bg: '#173c70',
        fg: 'white',
        small: true,
      })
    }
  }
}

function stopAt(batch, labels, [x, z, a, name, ref, shelter]) {
  const { block, face } = frame(batch, x, z, -a)
  const blue = 0x14558b
  block(0, 1.39, 0, 0.093, 2.78, 0.093, blue)
  block(0, 2.54, 0, 1.7, 0.64, 0.09, blue)
  labels.push({
    points: face(0, 2.57, 0.055, 1.65, 0.48),
    text: (ref + ' ' + name).toLocaleUpperCase('tr'),
    bg: '#134a82',
    fg: 'white',
  })
  block(0, 1.68, 0.04, 0.42, 0.68, 0.06, 0xf4ede0)
  for (let j = 0; j < 7; j++) block(0, 1.46 + j * 0.073, 0.08, 0.33, 0.019, 0.01, blue)
  if (!shelter) return
  block(0, 2.21, -0.5, 3.9, 0.11, 1.72, 0x5b6973)
  block(0, 1.27, -1.13, 3.65, 1.7, 0.065, 0x869998)
  for (const k of [-1, 1]) {
    block(1.79 * k, 1.1, -1.12, 0.13, 2.19, 0.13, blue)
    block(1.23 * k, 0.24, -0.74, 0.14, 0.47, 0.42, 0x47535a)
  }
  block(0, 0.48, -0.72, 3, 0.11, 0.5, 0x935739)
}

export function streetDetails() {
  const content = new Map()
  function add(i, j, part) {
    if (!content.has(i)) content.set(i, new Map())
    const parts = content.get(i)
    if (!parts.has(j)) parts.set(j, [])
    parts.get(j).push(part)
  }
  for (const [name, food, i, j, , [pt]] of [...data.shops, ...data.homes])
    add(i, j, { name, type: food ? (/simit|krispy/i.test(name) ? 0 : 1) : -1, pt, active: true })
  for (const [name, type, i, j, pt] of data.fronts) add(i, j, { name, type, pt })
  for (const [i, j, pt] of data.entries) add(i, j, { type: -1, pt })
  for (const [x, z, plaque, i, j] of data.numbers) if (i >= 0) add(i, j, { pt: [x, z], plaque })
  const windows = new T.MeshPhongMaterial({
    map: photo('vitrin.webp'),
    emissive: 0x181612,
    shininess: 60,
    specular: 0x666666,
  })
  finish(windows, 'shop')
  return function paint(parent, ids, stops, mat) {
    const glass = new Batch(),
      batch = new Batch(),
      labels = []
    for (const id of ids) if (content.has(id)) facades(id, content.get(id), batch, glass, labels)
    for (const s of stops) stopAt(batch, labels, s)
    batch.build(parent, mat)
    glass.build(parent, windows, false)
    lettering(parent, labels)
    return windows
  }
}

export function signals(tile, side) {
  for (const [x, z, a, w] of data.crossings) {
    const c = Math.cos(a),
      s = Math.sin(a)
    for (let t = -w / 2 + 0.5; t < w / 2 - 0.17; t += 0.82)
      side.strip(x - c * 1.48, z - s * 1.48, x + c * 1.48, z + s * 1.48, 0.44, 0.021, 0xe2e1d8, t)
  }
  const seen = []
  for (const [x, z, a, w, direction] of data.signals) {
    const sign = direction === 'backward' ? -1 : 1
    const u = x - Math.sin(a) * sign * (w / 2 + 0.53),
      v = z + Math.cos(a) * sign * (w / 2 + 0.53)
    if (seen.some((p) => Math.hypot(u - p[0], v - p[1]) < 3.7)) continue
    seen.push([u, v])
    const { block } = frame(tile(u, v), u, v, -a - (sign * Math.PI) / 2)
    block(0, 1.83, 0, 0.095, 3.66, 0.095, 0x56575a)
    block(0, 3.15, 0, 0.44, 1.2, 0.27, 0x292b2e)
    for (let i = 0; i < 3; i++) {
      block(0, 3.48 - 0.34 * i, 0.154, 0.235, 0.235, 0.042, [0x69251c, 0x593e21, 0x28ee86][i])
      block(0, 3.61 - 0.34 * i, 0.22, 0.3, 0.04, 0.21, 0x222428)
    }
  }
}
