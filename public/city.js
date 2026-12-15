import { photo, streetDetails, signals } from './streets.js'
import * as T from './three/three.module.min.js'
import data from './ankara.js?v=3'
import { person } from './models.js'
import { Batch, group, box, sign, texture } from './geometry.js'
import { places, obstructed, point, distance, bearing, ahead } from './world.js?v=3'

const plaster = [0xffd8a6, 0xfff0d9, 0xf2b89d, 0xe0e2d7, 0xfdcf83, 0xb8d4c8, 0xe8c8ba, 0xfaf3e2]
const paint = [0xb54528, 0x868c77, 0x98402d, 0x95382b, 0x45475a]
const bark = 0x474749
const random = (n) => Math.abs(Math.sin(n * 33.827) * 5382.52) % 1
function plant(batch, x, z, k, seed) {
  const w = k * 6.15,
    h = k * 7.2
  for (const a of [seed, seed + Math.PI / 2]) {
    const dx = Math.cos(a) * w * 0.5,
      dz = Math.sin(a) * w * 0.5
    batch.quad(
      [x - dx, 0, z - dz],
      [x + dx, 0, z + dz],
      [x + dx, h, z + dz],
      [x - dx, h, z - dz],
      0xffffff,
    )
  }
}
function car(batch, x, z, angle, color) {
  const c = Math.cos(angle),
    s = Math.sin(angle)
  function part(u, h, v, w, t, d, col) {
    batch.block(x + c * u + s * v, h, z - s * u + c * v, w, t, d, col, angle)
  }
  const at = (u, h, v) => [x + c * u + s * v, h, z - s * u + c * v]
  // Sloped windscreen and backlight, separate arches, mirrors and lamp clusters.
  function band(a, b, col) {
    const [wa, ya, fa, ra] = a,
      [wb, yb, fb, rb] = b
    batch.quad(at(wa, ya, fa), at(-wa, ya, fa), at(-wb, yb, fb), at(wb, yb, fb), col)
    batch.quad(at(-wa, ya, ra), at(wa, ya, ra), at(wb, yb, rb), at(-wb, yb, rb), col)
    for (const k of [-1, 1])
      batch.quad(at(k * wa, ya, fa), at(k * wa, ya, ra), at(k * wb, yb, rb), at(k * wb, yb, fb), col)
  }
  const base = [0.85, 0.23, -2.05, 2.04],
    belt = [0.92, 0.73, -2.09, 2.09],
    hood = [0.87, 0.92, -1.93, 1.97]
  band(base, belt, color)
  band(belt, hood, color)
  part(0, 0.9, 0.02, 1.74, 0.04, 3.9, color)
  band([0.85, 0.92, -1.25, 1.64], [0.7, 1.48, -0.57, 1.05], 0x263643)
  part(0, 1.49, 0.24, 1.43, 0.075, 1.7, color)
  part(0, 0.63, -2.08, 0.94, 0.28, 0.05, 0x1f2429)
  part(0, 0.42, 2.079, 1.68, 0.085, 0.045, 0x303135)
  part(0, 0.63, 2.102, 0.53, 0.13, 0.025, 0xfbf5e6)
  part(0, 1.41, 1.15, 0.42, 0.052, 0.04, 0xad1216)
  for (const k of [-1, 1]) {
    part(k * 0.79, 1.2, 0.21, 0.084, 0.57, 0.115, 0x22282a)
    part(k * 0.926, 1.025, -0.88, 0.21, 0.124, 0.22, color)
    part(k * 0.665, 0.73, 2.06, 0.4, 0.18, 0.106, 0xae1611)
    part(k * 0.665, 0.77, 2.12, 0.31, 0.025, 0.024, 0xff6b49)
    part(k * 0.65, 0.749, -2.07, 0.42, 0.14, 0.09, 0xfaf2d4)
    for (const end of [-1, 1]) {
      const axle = end * 1.32
      const wheel = (r, t, w) => at(k * w, 0.331 + Math.cos(t) * r, axle + Math.sin(t) * r)
      for (let i = 0; i < 10; i++) {
        const a = (i * Math.PI) / 5,
          b = a + Math.PI / 5
        batch.quad(
          wheel(0.328, a, 0.74),
          wheel(0.328, a, 0.951),
          wheel(0.328, b, 0.951),
          wheel(0.328, b, 0.74),
          0x1c1c1f,
        )
        batch.quad(
          wheel(0.328, a, 0.951),
          wheel(0.22, a, 0.954),
          wheel(0.22, b, 0.954),
          wheel(0.328, b, 0.951),
          0x1c1c1f,
        )
        batch.quad(
          wheel(0.22, a, 0.954),
          wheel(0.06, a, 0.962),
          wheel(0.06, b, 0.962),
          wheel(0.22, b, 0.954),
          i % 2 ? 0x86878a : 0x474d52,
        )
      }
    }
  }
}
function addStreetFurniture(batch, x, z, seed, foliage) {
  if (obstructed(x, z, 1) || places.some((p) => Math.hypot(p.x - x, p.y - z) < 4)) return
  if (seed % 4) {
    plant(foliage(x, z), x, z, 0.86 + random(x + z) * 0.46, seed)
  } else {
    batch.block(x, 3.4, z, 0.14, 6.8, 0.14, bark)
    batch.block(x, 6.9, z, 0.62, 0.18, 0.52, 0x383d44)
    batch.block(x, 6.79, z, 0.52, 0.09, 0.45, 0xffe6a4)
  }
}
function buildRoad(ground, side, decor, road, index, foliage, paving) {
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
    strip(paving, width + 5.4, -0.018, 0xd5d1c7)
    strip(ground, width, 0, 0x64676a, 0, -width * 0.22, length + width * 0.22)
    if (width < 5) continue
    for (const s of [-1, 1]) {
      if (length > 9) strip(side, 0.105, 0.018, 0xfff1ce, s * (width / 2 - 0.18), 3, length - 3)
      for (let d = 9; d < length - 6; d += 13) {
        const seed = Math.floor(random(x * 3 + z + d + s) * 2001)
        const off = (width / 2 + 1.12) * s
        const px = x + ux * d,
          pz = z + uz * d
        const b = decor(px, pz)
        addStreetFurniture(b, px + uz * off, pz - ux * off, seed, foliage)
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
    if ((!mode && width > 6) || width > 9 || name.includes('Aşkabat')) {
      for (let d = 6; d < length - 7; d += 7) strip(side, 0.13, 0.015, 0xffefc5, 0, d, d + 3)
    }
    if (length > 12) {
      for (const k of [-1, 1]) {
        const a = Math.atan2(-uz, ux)
        const off = k * (width / 2 + 0.11)
        decor(x + dx / 2, z + dz / 2).block(
          x + dx / 2 + uz * off,
          0.049,
          z + dz / 2 - ux * off,
          length - 8,
          0.136,
          0.23,
          0xb2b1ab,
          a,
        )
      }
    }
  }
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
      Math.max(1, Math.round(len / 3.15)) / 4,
      floors / 4,
    )
    if (len < 2) continue
    if (len > 5 && len < 35) {
      const sx = dz / len,
        sz = -dx / len
      const pipe = x + dx * 0.04 + sx * 0.12,
        pz = z + dz * 0.04 + sz * 0.12
      build.block(pipe, h / 2, pz, 0.102, h, 0.102, 0x837f78, ang)
      if (floors > 2 && (id + j) % 2 === 1) {
        const ex = mx - dx * 0.31 + sx * 0.31,
          ez = mz - dz * 0.31 + sz * 0.31
        build.block(ex, 5.96, ez, 0.85, 0.56, 0.58, 0xe5e2d6, ang)
        for (let k = 0; k < 4; k++)
          build.block(ex + sx * 0.3, 5.8 + k * 0.1, ez + sz * 0.3, 0.69, 0.045, 0.05, 0x656568, ang)
      }
    }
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
      for (const k of [-1, 1])
        build.block(
          bx + side * 0.58 + ((k * dx) / len) * w * 0.49,
          y + 0.54,
          bz + front * 0.58 + ((k * dz) / len) * w * 0.49,
          0.08,
          0.95,
          1.16,
          0x686762,
          ang,
        )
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
    paving = new Batch(),
    side = new Batch(),
    tiles = new Map()
  function tile(x, z) {
    const id = Math.floor(x / 90) + 500 + 1000 * Math.floor(z / 90)
    if (!tiles.has(id))
      tiles.set(id, { detail: new Batch(), foliage: new Batch(), houses: [], stops: [] })
    return tiles.get(id)
  }
  const detail = (x, z) => tile(x, z).detail
  const foliage = (x, z) => tile(x, z).foliage
  const trees = new T.MeshBasicMaterial({
    map: photo('cinar.webp'),
    side: T.DoubleSide,
    alphaTest: 0.5,
    color: 0xddddce,
  })
  const paintFronts = streetDetails()
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const facade = new T.MeshLambertMaterial({ map: photo('pencere.webp'), vertexColors: true })
  const terrain = box(city, 0xb3ada0, 800, -0.18, 200, 4000, 0.21, 4000)
  terrain.castShadow = false
  for (const [ring] of data.parks) side.polygon(ring, -0.05, 0x91b749)
  for (const [x, z] of data.trees) plant(foliage(x, z), x, z, 1, x)
  data.roads.forEach((road, index) => buildRoad(ground, side, detail, road, index, foliage, paving))
  signals(detail, side)
  for (const stop of data.stops) tile(stop[0], stop[1]).stops.push(stop)
  const pavers = texture(256, 256, (g) => {
    g.fillStyle = '#9a9897'
    g.fillRect(0, 0, 256, 256)
    for (let r = 0; r < 16; r++)
      for (let j = -1; j < 8; j++) {
        const v = 210 + Math.round(random(r * 17 + j) * 33)
        g.fillStyle = 'rgb(' + v + ',' + v + ',' + (v - 4) + ')'
        g.fillRect(j * 32 + (r % 2) * 16, r * 16, 31, 15)
      }
  })
  pavers.wrapS = pavers.wrapT = T.RepeatWrapping
  paving.uv = paving.pos.filter((v, i) => i % 3 !== 1).map((v) => v / 4)
  paving.build(
    city,
    new T.MeshLambertMaterial({ map: pavers, side: T.DoubleSide, vertexColors: true }),
    false,
  )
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
      x = id - z * 1000 - 500
    sectors.push({ root, x: x * 90 + 45, z: z * 90 + 45, t })
  }
  const venues = streetSigns().map((p) => ({ p }))
  const crowd = pedestrians(city),
    drive = traffic(city, mat)
  return {
    city,
    update(s, time) {
      crowd(s, time)
      drive(s, time)
      for (const sector of sectors) {
        const { root, x, z, t } = sector
        const range = Math.hypot(x - s.x, z - s.y)
        root.visible = range < 198
        if (root.visible && t.detail) {
          t.detail.build(root, mat)
          t.foliage.build(root, trees)
          sector.ids = t.houses.map((h) => h[3])
          t.detail = t.foliage = null
        }
        if (root.visible && !sector.blocks) {
          sector.blocks = group(root)
          const shell = new Batch()
          const walls = new Batch()
          for (const house of t.houses) building(shell, walls, ...house)
          shell.build(sector.blocks, mat)
          walls.build(sector.blocks, facade)
        }
        if (range > 235 && sector.blocks) {
          for (const mesh of sector.blocks.children) mesh.geometry.dispose()
          root.remove(sector.blocks)
          sector.blocks = null
        }
        if (range < 133 && !sector.fronts) {
          sector.fronts = group(root)
          sector.windows = paintFronts(sector.fronts, sector.ids, t.stops, mat)
        }
        if (sector.fronts) {
          sector.fronts.visible = range < 133
          if (range > 170) {
            for (const mesh of sector.fronts.children) {
              mesh.geometry.dispose()
              if (mesh.material !== mat && mesh.material !== sector.windows) {
                mesh.material.map.dispose()
                mesh.material.dispose()
              }
            }
            root.remove(sector.fronts)
            sector.fronts = null
          }
        }
      }
      for (const item of venues) {
        const { p } = item
        const visible = distance(p, s) < 75
        if (visible && !item.root) {
          item.root = group(city)
          addStreetSign(item.root, p)
        }
        if (item.root) {
          item.root.visible = visible
          if (distance(p, s) > 110) {
            item.root.traverse((m) => {
              if (m.material?.map) {
                m.material.map.dispose()
                m.material.dispose()
              }
            })
            city.remove(item.root)
            item.root = null
          }
        }
      }
    },
  }
}
