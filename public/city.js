import * as T from './three/three.module.min.js'
import data from './ankara.js'
import { person } from './models.js'
import { Batch, group, box, sign, texture } from './geometry.js'
import { places, obstructed, point, distance, bearing, ahead } from './world.js'

const plaster = [0xffd8a6, 0xfff0d9, 0xf2b89d, 0xe0e2d7, 0xfdcf83, 0xb8d4c8, 0xe8c8ba, 0xfaf3e2]
const paint = [0xb54528, 0x868c77, 0x98402d, 0x95382b, 0x45475a]
const bark = 0x474749
const random = (n) => Math.abs(Math.sin(n * 33.827) * 5382.52) % 1
function facadeTexture() {
  const tex = texture(512, 256, (g, w, h) => {
    g.fillStyle = '#fffcfa'
    g.fillRect(0, 0, w, h)
    const shade = g.createLinearGradient(0, 0, 0, 64)
    shade.addColorStop(0, '#21122165')
    shade.addColorStop(1, '#48302400')
    g.fillStyle = shade
    g.fillRect(0, 0, w, h)
    for (let i = 0; i < 2; i++) {
      const x = i * 256 + 50
      g.fillStyle = '#66585a'
      g.fillRect(x - 4, 44, 166, 167)
      g.fillStyle = 'white'
      g.fillRect(x, 48, 158, 157)
      const sky = g.createLinearGradient(0, 54, 0, 200)
      sky.addColorStop(0, '#263c54')
      sky.addColorStop(0.42, '#7398ab')
      sky.addColorStop(1, '#28394c')
      g.fillStyle = sky
      g.fillRect(x + 6, 54, 146, 145)
      g.fillStyle = '#ffffff52'
      g.beginPath()
      g.moveTo(x + 6, 198)
      g.lineTo(x + 146, 54)
      g.lineTo(x + 100, 54)
      g.lineTo(x + 6, 150)
      g.fill()
      if (i) {
        g.fillStyle = '#fff0cf9a'
        g.fillRect(x + 6, 54, 44, 145)
        g.fillRect(x + 108, 54, 44, 145)
      }
      g.fillStyle = '#fffcf6'
      g.fillRect(x + 49, 54, 6, 145)
      g.fillRect(x + 102, 54, 6, 145)
      g.fillRect(x, 91, 158, 5)
      g.fillStyle = '#5d4d51'
      g.fillRect(x - 10, 209, 178, 6)
      g.fillStyle = 'white'
      g.fillRect(x - 10, 202, 178, 8)
    }
    g.fillStyle = '#00000018'
    g.fillRect(0, 250, 512, 6)
  })
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}
function car(batch, x, z, angle, color) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  function part(u, h, v, w, t, d, col) {
    batch.block(x + c * u + s * v, h, z - s * u + c * v, w, t, d, col, angle)
  }
  part(0, 0.61, 0, 1.78, 0.69, 3.98, color)
  part(0, 1.16, 0.13, 1.61, 0.53, 2.29, 0x304555)
  part(0, 1.46, 0.13, 1.63, 0.11, 2.24, color)
  part(0, 0.34, 0, 1.82, 0.19, 4.08, 0x292734)
  for (const side of [-1, 1]) {
    part(0.81 * side, 1.16, 0.27, 0.08, 0.57, 0.14, color)
    part(0.62 * side, 0.74, 2, 0.44, 0.2, 0.06, 0xc32015)
    part(0.62 * side, 0.74, -2, 0.45, 0.19, 0.06, 0xfaf2d4)
    for (const end of [-1, 1]) {
      part(side * 0.84, 0.29, end * 1.24, 0.22, 0.58, 0.61, 0x202128)
      part(side * 0.96, 0.29, end * 1.24, 0.03, 0.34, 0.34, 0x949da1)
    }
  }
}
function addStreetFurniture(batch, x, z, seed) {
  if (obstructed(x, z, 1) || places.some((p) => Math.hypot(p.x - x, p.y - z) < 4)) return
  if (seed % 4) {
    batch.tree(x, z, 0.76 + random(seed) * 0.56)
  } else {
    batch.block(x, 3.4, z, 0.14, 6.8, 0.14, bark)
    batch.block(x, 6.9, z, 0.62, 0.18, 0.52, 0x383d44)
    batch.block(x, 6.79, z, 0.52, 0.09, 0.45, 0xffe6a4)
  }
}
function buildRoad(ground, side, decor, road, index) {
  const [name, width, mode, line] = road
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      [x2, z2] = line[i]
    const dx = x2 - x,
      dz = z2 - z,
      length = Math.hypot(dx, dz)
    if (length < 0.1) continue
    const ux = dx / length,
      uz = dz / length
    function strip(batch, w, h, col, offset = 0, a = -0.5, b = length + 0.5) {
      batch.strip(x + ux * a, z + uz * a, x + ux * b, z + uz * b, w, h, col, offset)
    }
    if (mode === 2) {
      strip(side, width, -0.028, 0xcbb9a4)
      continue
    }
    strip(side, width + 4.3, -0.018, 0xe1d5c3)
    strip(ground, width, 0, 0x535761, 0, -width * 0.22, length + width * 0.22)
    if (width < 5) continue
    for (const s of [-1, 1]) {
      if (length > 9) strip(side, 0.105, 0.018, 0xfff1ce, s * (width / 2 - 0.18), 3, length - 3)
      for (let d = 9; d < length - 6; d += 13) {
        const seed = Math.round(index + d + s)
        const off = (width / 2 + 1.12) * s
        const px = x + ux * d,
          pz = z + uz * d
        const b = decor(px, pz)
        addStreetFurniture(b, px + uz * off, pz - ux * off, seed)
        const carOffset = s * (width / 2 - 0.93)
        const cx = px + uz * carOffset,
          cz = pz - ux * carOffset
        if (
          (seed % 5 === 1 || seed % 7 === 3) &&
          width >= 6.4 &&
          !places.some((p) => distance(p.curb, point(cx, cz)) < 6)
        )
          car(
            b,
            cx,
            cz,
            Math.atan2(-ux, -uz),
            [0xf7f2dc, 0xef3821, 0x677383, 0x226293, 0xe8e5dc, 0xffbf08][seed % 6],
          )
      }
    }
    if ((!mode && width > 6) || width > 9) {
      for (let d = 6; d < length - 7; d += 7) strip(side, 0.13, 0.015, 0xffefc5, 0, d, d + 3)
    }
    if (width >= 7 && length > 24) {
      for (let d = -width / 2 + 0.65; d < width / 2 - 0.2; d += 0.86)
        strip(side, 0.46, 0.022, 0xf1ede0, d, 5.4, 7.7)
    }
  }
}
function shopFront(parent, p) {
  const g = group(parent, p.wall.x, 0, p.wall.y)
  const ring = data.houses[p.building][0],
    a = ring[p.edge],
    b = ring[(p.edge + 1) % ring.length]
  g.rotation.y = Math.atan2(b[1] - a[1], a[0] - b[0])
  const width = Math.min(Math.hypot(a[0] - b[0], a[1] - b[1]) - 0.1, p.food ? 13 : 3.4)
  box(g, 0x222735, 0, 1.56, 0.04, width, 3.12, 0.16)
  box(g, 0x6d9aa4, 0, 1.25, 0.16, width - 0.31, 2.36, 0.14)
  for (let i = 0; i <= 4; i++) box(g, 0x363643, width * (i / 4 - 0.5), 1.28, 0.25, 0.11, 2.45, 0.09)
  box(g, 0x302939, 0, 1.15, 0.29, 1.62, 2.3, 0.1)
  box(g, 0xd69b59, 0, 1.15, 0.35, 1.38, 2.17, 0.05)
  box(g, 0x425769, 0, 1.31, 0.4, 1.12, 1.61, 0.05)
  box(g, 0xffedc9, 0.43, 1.23, 0.44, 0.055, 0.43, 0.04)
  if (p.food) {
    const color = ['#c83620', '#bc3c24', '#157b79', '#ed7227'][p.id % 4]
    sign(g, p.name.toLocaleUpperCase('tr'), 0, 3.01, 0.21, width, 1.08, color)
    for (const side of [-1, 1]) {
      const x = side * (width / 2 - 0.31)
      box(g, 0x9e4936, x, 0.253, 0.749, 0.44, 0.53, 0.42)
      box(g, 0x538333, x, 0.85, 0.749, 0.5, 0.75, 0.49)
      box(g, 0x80a547, x, 1.272, 0.749, 0.41, 0.29, 0.38)
    }
    for (let i = 0; i < 18; i++) {
      const x = width * ((i + 0.5) / 18 - 0.5),
        col = i % 2 ? color : 0xffedc4
      box(g, col, x, 2.39, 0.62, width / 18, 0.08, 1.22).rotation.x = 0.23
      box(g, col, x, 2.14, 1.2, width / 18, 0.26, 0.065)
    }
  } else sign(g, p.name, 0, 2.75, 0.23, width, 0.6)
}
function building(build, wall, ring, levels, kind, id) {
  const floors = levels || (kind === 'school' ? 3 : kind === 'mosque' ? 2 : 3 + (id % 3))
  const h = floors * 3.2
  const body = plaster[id % plaster.length]
  const roof = paint[id % paint.length]
  build.polygon(ring, h + 0.15, roof)
  for (let j = 0; j < ring.length; j++) {
    const [x, z] = ring[j],
      [x2, z2] = ring[(j + 1) % ring.length]
    const dx = x2 - x,
      dz = z2 - z,
      len = Math.hypot(dx, dz)
    if (!len) continue
    const ang = Math.atan2(-dz, dx)
    const mx = (x + x2) * 0.5,
      mz = (z + z2) * 0.5
    wall.quad(
      [x2, -0.07, z2],
      [x, -0.07, z],
      [x, h, z],
      [x2, h, z2],
      body,
      Math.max(1, Math.round(len / 6.4)),
      floors,
    )
    if (len < 2) continue
    build.block(mx, h, mz, len + 0.45, 0.32, 0.53, roof, ang)
    build.block(mx, 0.19, mz, len, 0.52, 0.14, 0xa19a8f, ang)
    if (len < 7 || len > 34 || (id + j) % 3 === 0) continue
    const side = dz / len,
      front = -dx / len
    const bx = mx + dx * 0.19,
      bz = mz + dz * 0.19
    const w = Math.min(4, len * 0.33)
    for (let level = 1; level < Math.min(floors, 7); level++) {
      const y = level * 3.2
      build.block(bx + side * 0.59, y, bz + front * 0.59, w, 0.18, 1.24, 0xf7efd8, ang)
      build.block(
        bx + side * 1.16,
        y + 0.53,
        bz + front * 1.16,
        w,
        0.89,
        0.1,
        level % 2 ? 0xa9bfc0 : 0xf9e4c8,
        ang,
      )
      build.block(bx + side * 1.16, y + 1, bz + front * 1.16, w, 0.09, 0.13, 0x45454a, ang)
      if ((id + level) % 3 === 0)
        build.block(bx + side * 0.99, y + 1.16, bz + front * 0.99, 1, 0.28, 0.34, 0x729143, ang)
    }
  }
  if (kind === 'mosque') {
    const [x, z] = ring[0]
    build.block(x, 12, z, 1.4, 24, 1.4, 0xf6f1d9)
    build.block(x, 18, z, 2.2, 1, 2.2, 0x999997)
  }
}
function streetSigns() {
  const result = []
  for (const [name, width, mode, line] of data.roads) {
    if (!name || mode === 2 || width < 5 || line.length < 2) continue
    for (const end of [false, true]) {
      const a = end ? line.at(-1) : line[0],
        b = end ? line.at(-2) : line[1]
      const d = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (d < 11) continue
      const dx = (b[0] - a[0]) / d,
        dz = (b[1] - a[1]) / d
      const x = a[0] + dx * 6 - dz * (width / 2 + 0.5),
        y = a[1] + dz * 6 + dx * (width / 2 + 0.5)
      if (obstructed(x, y, 1.2) || result.some((q) => Math.hypot(q.x - x, q.y - y) < 5)) continue
      result.push({ name, x, y, angle: Math.atan2(-dx, -dz) })
    }
  }
  return result
}
function addStreetSign(g, p) {
  g.position.set(p.x, 0, p.y)
  g.rotation.y = p.angle
  box(g, bark, 0, 1.38, 0, 0.09, 2.8, 0.09)
  box(g, 0xf6eee2, 0, 2.61, 0, 2.56, 0.67, 0.09)
  for (const k of [-1, 1]) {
    sign(
      g,
      p.name.toLocaleUpperCase('tr'),
      0,
      2.61,
      k * 0.08,
      2.49,
      0.6,
      '#a71c30',
      'white',
    ).rotation.y = k === 1 ? 0 : Math.PI
  }
}
function traffic(parent, mat) {
  const lanes = data.roads
    .filter(([, width, mode, line]) => width >= 7 && mode !== 2 && line.length > 3)
    .map(([, width, mode, line]) => {
      const parts = []
      let length = 0
      for (let i = 1; i < line.length; i++) {
        const a = point(...line[i - 1]),
          b = point(...line[i])
        const start = length
        length += distance(a, b)
        parts.push({ a, start, end: length, heading: bearing(a, b) })
      }
      return {
        parts,
        length,
        offset: mode === 1 ? 1.1 : width * 0.21,
        seed: Math.abs(line[0][0] * 17 + line[0][1] * 11),
      }
    })
    .filter((l) => l.length > 120)
  const cars = [0xfbb502, 0xbc4322, 0xeae9e0, 0x5a6a76].map((color) => {
    const batch = new Batch()
    car(batch, 0, 0, 0, color)
    return batch.build(parent, mat)
  })
  return (s, time) => {
    let index = 0
    for (const lane of lanes) {
      const t = (time * 0.006 + lane.seed) % (lane.length + 111)
      if (t > lane.length) continue
      const part = lane.parts.find((part) => part.end >= t)
      const heading = part.heading
      const p = ahead(ahead(part.a, heading, t - part.start), heading + Math.PI / 2, lane.offset)
      if (distance(p, s) > 122) continue
      const vehicle = cars[index++]
      vehicle.visible = true
      vehicle.position.set(p.x, 0, p.y)
      vehicle.rotation.y = -heading
      if (index === cars.length) break
    }
    for (; index < cars.length; index++) cars[index].visible = false
  }
}
function pedestrians(parent) {
  const candidates = []
  for (const [, , mode, line] of data.roads) {
    if (mode !== 2) continue
    for (let i = 1; i < line.length; i++) {
      const a = point(...line[i - 1]),
        b = point(...line[i])
      if (distance(a, b) > 11) candidates.push({ a, b })
    }
  }
  const people = [0x2b786c, 0xe49837, 0x3962b6, 0xaa3141, 0x674f95, 0xcea494].map((c) =>
    person(parent, c),
  )
  return (s, time) => {
    const nearest = candidates.filter((p) => distance(s, p.a) < 62).slice(0, people.length)
    people.forEach((person, i) => {
      const lane = nearest[i]
      person.root.visible = !!lane
      if (!lane) return
      const { a, b } = lane,
        phase = (time * 0.0014) / distance(a, b) + i * 0.71
      const f = 1 - Math.abs((phase % 2) - 1)
      person.root.position.set(a.x + (b.x - a.x) * f, 0, a.y + (b.y - a.y) * f)
      person.root.rotation.y = Math.atan2(a.x - b.x, a.y - b.y) + (phase % 2 > 1 ? Math.PI : 0)
      person.stride(time + i * 300, true)
    })
  }
}
export function cityScene(parent) {
  const city = group(parent)
  const ground = new Batch(),
    side = new Batch(),
    tiles = new Map()
  function tile(x, z) {
    const id = Math.floor(x / 90) + 1000 * Math.floor(z / 90)
    if (!tiles.has(id)) tiles.set(id, { detail: new Batch(), houses: [] })
    return tiles.get(id)
  }
  const detail = (x, z) => tile(x, z).detail
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const facade = new T.MeshLambertMaterial({ map: facadeTexture(), vertexColors: true })
  const terrain = box(city, 0xcabb9b, 800, -0.18, 200, 4000, 0.21, 4000)
  terrain.castShadow = false
  for (const [ring] of data.parks) side.polygon(ring, -0.05, 0x91b749)
  for (const [x, z] of data.trees) detail(x, z).tree(x, z, 1)
  data.roads.forEach((road, index) => buildRoad(ground, side, detail, road, index))
  data.houses.forEach(([ring, levels, kind], id) => {
    tile(...ring[0]).houses.push([ring, levels, kind, id])
  })
  const roadTex = texture(256, 256, (g) => {
    for (let x = 0; x < 256; x++)
      for (let y = 0; y < 256; y++) {
        const v = 190 + Math.floor(Math.random() * 66)
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'
        g.fillRect(x, y, 1, 1)
      }
  })
  roadTex.wrapS = roadTex.wrapT = T.RepeatWrapping
  ground.uv = ground.pos.flatMap((v, i) => (i % 3 === 1 ? [] : [v / 5]))
  ground.build(
    city,
    new T.MeshLambertMaterial({ map: roadTex, vertexColors: true, side: T.DoubleSide }),
    false,
  )
  side.build(city, mat, false)
  const sectors = []
  for (const [id, t] of tiles) {
    const root = group(city)

    const z = Math.floor(id / 1000),
      x = id - z * 1000
    sectors.push({ root, x: x * 90 + 45, z: z * 90 + 45, t })
  }
  const extra = data.fronts.map(([name, food, building, edge, , [wall]], id) => ({
    name,
    food,
    building,
    edge,
    id,
    wall: point(...wall),
    ...point(...wall),
  }))
  const signs = streetSigns()
  const venues = [...places, ...extra, ...signs].map((p) => ({ p }))
  const crowd = pedestrians(city),
    drive = traffic(city, mat)
  return {
    city,
    update(s, time) {
      crowd(s, time)
      drive(s, time)
      for (const sector of sectors) {
        const { root, x, z, t } = sector
        root.visible = Math.hypot(x - s.x, z - s.y) < 220
        if (root.visible && t) {
          const walls = new Batch()
          for (const house of t.houses) building(t.detail, walls, ...house)
          t.detail.build(root, mat)
          walls.build(root, facade)
          sector.t = null
        }
      }
      for (const item of venues) {
        const { p } = item
        const visible = distance(p, s) < 75
        if (visible && !item.root) {
          item.root = group(city)
          if (p.wall) shopFront(item.root, p)
          else addStreetSign(item.root, p)
        }
        if (item.root) item.root.visible = visible
      }
    },
  }
}
