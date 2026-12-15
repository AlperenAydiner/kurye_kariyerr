import { photo, streetDetails, signals } from './streets.js?v=4'
import * as T from './three/three.module.min.js'
import data from './ankara.js?v=3'
import { config } from './settings.js?v=4'
import land from './relief.js?v=4'
import { height, grade } from './terrain.js?v=4'
import { landscape, furniture, landmark } from './district.js?v=4'
import { scenery, infill, streetObstacle } from './world.js?v=4'
import { Batch, group, box, sign, texture } from './geometry.js?v=4'
import { places, obstructed, point, distance, bearing, ahead } from './world.js?v=4'

const plaster = [0xffd8a6, 0xfff0d9, 0xf2b89d, 0xe0e2d7, 0xfdcf83, 0xb8d4c8, 0xe8c8ba, 0xfaf3e2]
const paint = [0xb54528, 0x868c77, 0x98402d, 0x95382b, 0x45475a]
const bark = 0x474749
const random = (n) => Math.abs(Math.sin(n * 33.827) * 5382.52) % 1
function plant(batch, x, z, k, h) {
  // Trim the road-facing half, leaving the trunk on the collision point.
  const dx = Math.sin(h),
    dz = -Math.cos(h)
  for (const a of [h, h + Math.PI / 2]) {
    const u = 2.6 * k * Math.cos(a),
      v = 2.6 * k * Math.sin(a)
    const px = x + dx * 0.33,
      pz = z + dz * 0.33
    const l = Math.abs(u * dx + v * dz) > 1 ? 0.66 : 1
    batch.quad(
      [px - u * l, -0.12, pz - v * l],
      [px + u * l, -0.12, pz + v * l],
      [px + u * l, 8.35 * k, pz + v * l],
      [px - u * l, 8.35 * k, pz - v * l],
      0xffffff,
    )
  }
}
function car(batch, x, z, angle, color, model) {
  const [wx, hy, lz, roof, front, rear] = [
    [1, 1, 1.08, 1.47, -0.56, 1.04],
    [0.95, 1.01, 1.09, 1.46, -0.49, 0.99],
    [0.975, 0.98, 0.963, 1.47, -0.55, 1.53],
    [1.02, 0.99, 1.105, 1.43, -0.49, 0.88],
    [0.995, 0.99, 1.1, 1.435, -0.61, 0.9],
    [1.03, 1.06, 1.04, 1.61, -0.58, 1.65],
  ][model]
  const hatch = model === 2 || model === 5
  const c = Math.cos(angle),
    s = Math.sin(angle)
  function part(u, h, v, w, t, d, col) {
    batch.block(...at(u, h, v), w * wx, t * hy, d * lz, col, angle)
  }
  const at = (u, h, v) => [x + c * u * wx + s * v * lz, h * hy, z - s * u * wx + c * v * lz]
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
  band([0.85, 0.92, -1.25, hatch ? 1.95 : 1.64], [0.7, roof, front, rear], 0x263643)
  part(0, roof + 0.015, (front + rear) / 2, 1.43, 0.075, rear - front + 0.08, color)
  part(0, 0.785, -2.098, 1.25, 0.032, 0.036, 0xbac1c8)
  part(0, 0.77, -2.13, model === 0 ? 0.24 : 0.12, 0.098, 0.045, model === 1 ? 0xa41924 : 0xc6c5c3)
  if (model === 3) part(0, 0.75, 2.116, 1.44, 0.062, 0.04, 0xbb1113)
  if (model === 4) part(0, 0.81, 2.08, 1.33, 0.048, 0.07, 0x141823)
  for (const k of [-1, 1]) {
    if (model === 5) {
      part(k * 0.59, 1.72, 0.5, 0.07, 0.09, 2.2, 0x474a4f)
      part(k * 0.88, 0.36, 0, 0.13, 0.24, 3.78, 0x363639)
    }
    if (hatch) part(k * 0.67, 1.04, 1.92, 0.135, 0.34, 0.12, 0xb31a11)
    if (model === 1) part(k * 0.79, 0.83, 2.06, 0.13, 0.26, 0.11, 0xd61214)
    for (const j of [-0.04, 1]) part(k * 0.904, 0.815, j, 0.04, 0.042, 0.23, 0x77797c)
  }

  part(0, 0.63, -2.08, 0.94, 0.28, 0.05, 0x1f2429)
  part(0, 0.42, 2.079, 1.68, 0.085, 0.045, 0x303135)
  part(0, 0.63, 2.102, 0.53, 0.13, 0.025, 0xfbf5e6)
  part(0, roof - 0.07, rear + 0.09, 0.42, 0.052, 0.04, 0xad1216)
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
function buildRoad(ground, side, decor, road, index, tile, paving) {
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
      const count = Math.ceil((b - a) / 5)
      for (let j = 0; j < count; j++) {
        const u = a + ((b - a) * j) / count,
          v = a + ((b - a) * (j + 1)) / count
        batch.strip(x + ux * u, z + uz * u, x + ux * v, z + uz * v, w, h, col, offset)
      }
    }
    if (mode === 2) {
      strip(side, width, -0.028, 0xcbb9a4)
      continue
    }
    // Keep each pavement on its side of the road. Narrow ribbons also follow
    // the height grid at crests without projecting a wide slab over the asphalt.
    for (const sign of [-1, 1]) strip(paving, 2.76, -0.044, 0xd5d1c7, sign * (width / 2 + 1.32))
    const lanes = Math.ceil(width / 4)
    for (let i = 0; i < lanes; i++) {
      const offset = width * ((i + 0.5) / lanes - 0.5)
      strip(ground, width / lanes, 0, 0x64676a, offset, -width * 0.22, length + width * 0.22)
    }
    if (width < 5) continue
    for (const s of [-1, 1]) {
      if (length > 9) strip(side, 0.105, 0.042, 0xfff1ce, s * (width / 2 - 0.18), 3, length - 3)
      for (let d = 9; d < length - 6; d += 13) {
        const seed = Math.floor(random(x * 3 + z + d + s) * 2001)

        const px = x + ux * d,
          pz = z + uz * d

        const carOffset = s * (width / 2 - 0.93)
        const cx = px + uz * carOffset,
          cz = pz - ux * carOffset
        if (
          config.traffic &&
          seed % 8 < config.traffic &&
          width >= 9 &&
          !places.some((p) => distance(p.curb, point(cx, cz)) < 6)
        )
          tile(cx, cz).parked.push([
            cx,
            cz,
            Math.atan2(-ux, -uz),
            [0xf7f2dc, 0xef3821, 0x677383, 0x226293, 0xe8e5dc, 0xffbf08][seed % 6],
            config.car < 0 ? Math.floor(seed / 7) % 6 : config.car,
          ])
      }
    }
    if ((!mode && width > 6) || width > 9 || name.includes('Aşkabat')) {
      for (let d = 6; d < length - 7; d += 7) strip(side, 0.13, 0.043, 0xffefc5, 0, d, d + 3)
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
  g.position.set(p.x, height(p.x, p.y), p.y)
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
  const lanes = []
  data.roads.forEach(([, width, mode, line], id) => {
    if (mode === 2 || width < 5.6) return
    for (const forward of mode === 1 ? [true] : [true, false]) {
      const route = forward ? line : line.slice().reverse(),
        parts = []
      let length = 0
      for (let i = 1; i < route.length; i++) {
        const a = point(...route[i - 1]),
          b = point(...route[i]),
          d = distance(a, b)
        if (!d) continue
        parts.push({ a, start: length, end: length + d, h: bearing(a, b) })
        length += d
      }
      if (length < 36) return
      const xs = route.map((a) => a[0]),
        ys = route.map((a) => a[1])
      lanes.push({
        parts,
        length,
        minX: Math.min(...xs) - 130,
        maxX: Math.max(...xs) + 130,
        minY: Math.min(...ys) - 130,
        maxY: Math.max(...ys) + 130,
        seed: id * 2 + Number(forward),
        offset: mode === 1 ? 0.52 : width * 0.18,
      })
    }
  })
  const pool = Array.from({ length: 6 }, (_, i) => {
    const batch = new Batch()
    car(batch, 0, 0, 0, 0xffffff, i)
    const model = batch.build(parent, mat, true, false)
    parent.remove(model)
    const instances = new T.InstancedMesh(model.geometry, mat, 40)
    instances.frustumCulled = false
    instances.castShadow = instances.receiveShadow = true
    parent.add(instances)
    return instances
  })
  const colors = [0xecece7, 0x334456, 0xd3d5d5, 0x862525, 0x52575c, 0xe3e3dd, 0xe7a41d, 0x192330].map(
    (c) => new T.Color(c),
  )
  const obj = new T.Object3D()
  const movements = new Map()
  return (s, time) => {
    for (const car of pool) car.count = 0
    const candidates = []
    for (const l of lanes) {
      if (!config.traffic || s.x < l.minX || s.x > l.maxX || s.y < l.minY || s.y > l.maxY) continue
      const n = Math.ceil(l.length / [Infinity, 74, 43, 26][config.traffic])
      const period = l.length + 18
      const clock = time * (0.006 + 0.003 * random(l.seed)) + random(l.seed + 29) * period
      for (let i = 0; i < n; i++) {
        const id = l.seed * 1024 + i
        const car = movements.get(id)
        const t =
          (!car || time - car.time > 500
            ? clock + (i * period) / n
            : car.t + car.speed * (time - car.time)) % period
        movements.delete(id)
        if (t > l.length) {
          if (car) movements.set(id, { time, t, speed: 0.008 })
          continue
        }
        const part = l.parts.find((a) => a.end >= t)
        const h = part.h,
          p = ahead(ahead(part.a, h, t - part.start), h + Math.PI / 2, l.offset)
        const range = distance(p, s)
        if (range > 122 || obstructed(p.x, p.y, 0.91)) continue
        // Brake when the courier or the parked scooter is ahead in this lane.
        let speed = 0.006 + 0.003 * random(l.seed)
        let visible = true
        for (const q of s.riding ? [s] : [s, s.park]) {
          const dx = q.x - p.x,
            dz = q.y - p.y
          const lateral = Math.abs(dx * Math.cos(h) + dz * Math.sin(h))
          const forward = dx * Math.sin(h) - dz * Math.cos(h)
          if (lateral < 1.67 && forward >= 0) speed *= Math.min(1, Math.max(0, (forward - 4.25) / 6))
          if (lateral < 1.55 && Math.abs(forward) < 3.2) visible = false
        }
        movements.set(id, { time, t, speed })
        if (visible) candidates.push({ p, h, range, id: l.seed * 19 + i })
      }
    }
    const shown = []
    for (const { p, h, id } of candidates.sort((a, b) => a.range - b.range)) {
      if (shown.length >= config.traffic * 12) break
      if (shown.some((v) => distance(p, v) < 4.7)) continue
      const type = config.car < 0 ? id % 6 : config.car
      const vehicle = pool[type]
      obj.position.set(p.x, height(p.x, p.y) + 0.018, p.y)
      obj.rotation.set(Math.atan(grade(p.x, p.y, h)), -h, 0, 'YXZ')
      obj.updateMatrix()
      vehicle.setMatrixAt(vehicle.count, obj.matrix)
      vehicle.setColorAt(vehicle.count++, colors[Math.floor(random(id) * colors.length)])
      shown.push(p)
    }
    for (const vehicle of pool) {
      vehicle.visible = !!vehicle.count
      if (vehicle.count) {
        vehicle.instanceMatrix.needsUpdate = true
        vehicle.instanceColor.needsUpdate = true
      }
    }
  }
}

function pedestrians(parent) {
  // Walk along the two sidewalks, keeping clear of storefronts, trunks and crossings.
  const lanes = []
  for (const [, width, mode, line] of data.roads) {
    if (mode !== 2 && width < 5) continue
    for (let i = 1; i < line.length; i++) {
      const a = point(...line[i - 1]),
        b = point(...line[i]),
        len = distance(a, b),
        h = bearing(a, b)
      if (len < 12) continue
      for (const k of mode === 2 ? [0] : [-1, 1]) {
        const p = ahead(a, h + Math.PI / 2, k * (width / 2 + 0.71))
        for (let j = 3; j < len - 9; j += 24) {
          const d = Math.min(23, len - j - 3)
          const first = ahead(p, h, j)
          const mid = ahead(first, h, d * 0.5)
          if (obstructed(mid.x, mid.y, 0.4)) continue
          lanes.push({ first, mid, d, h, seed: lanes.length + 1 })
        }
      }
    }
  }
  // One batch for the animated crowd, sharing the same rounded limb geometry.
  const shape = new T.SphereGeometry(1, 9, 7)
  const people = new T.InstancedMesh(shape, new T.MeshLambertMaterial(), 48 * 16)
  people.frustumCulled = false
  people.castShadow = people.receiveShadow = true
  parent.add(people)
  const temp = new T.Object3D(),
    color = new T.Color()
  const coats = [0x35485c, 0x764236, 0x2e6055, 0xc1a785, 0xf4e2d0, 0xafa636, 0x182235, 0x753449]
  let nearby = [],
    previous = null,
    density = -1
  return (s, time) => {
    if (!previous || density !== config.crowd || distance(s, previous) > 8) {
      density = config.crowd
      previous = point(s.x, s.y)
      nearby = lanes.filter(
        (l) => distance(l.mid, s) < 100 && random(l.seed) < [0, 0.27, 0.55, 0.92][config.crowd],
      )
    }
    people.count = 0
    for (const { first, mid, h, d, seed } of nearby
      .slice()
      .sort((a, b) => distance(a.mid, s) - distance(b.mid, s))) {
      if (people.count >= config.crowd * 16 * 14 || distance(mid, s) > 80) break
      const phase = ((time * 0.001 * (1.06 + random(seed) * 0.6)) / d + seed * 0.793) % 2
      const p = ahead(first, h, d * (1 - Math.abs(phase - 1)))
      if (
        distance(p, s) < 1.25 ||
        distance(p, s.park) < 1.25 ||
        streetObstacle(p.x, p.y, 0.19) ||
        obstructed(p.x, p.y, 0.22)
      )
        continue
      const a = phase < 1 ? h : h + Math.PI,
        cs = Math.cos(a),
        sn = Math.sin(a)
      const k = 0.9 + random(seed + 12) * 0.17,
        ground = height(p.x, p.y),
        step = Math.sin(time * 0.007 + seed)
      const jacket = coats[seed % 8],
        trouser = seed % 3 ? 0x283246 : 0x57514c,
        skin = seed % 2 ? 0xd6a381 : 0xbd805e
      function part(x, y, z, w, l, r, col, tilt = 0) {
        temp.position.set(p.x + k * (cs * x - sn * z), ground + y * k, p.y + k * (cs * z + sn * x))
        temp.rotation.set(tilt, -a, 0, 'YXZ')
        temp.scale.set(w * k, l * k, r * k)
        temp.updateMatrix()
        people.setMatrixAt(people.count, temp.matrix)
        people.setColorAt(people.count++, color.set(col))
      }
      part(0, 1.17, 0, 0.246, 0.4, 0.15, jacket)
      part(0, 1.61, 0, 0.136, 0.18, 0.135, skin)
      part(0, 1.71, 0.018, 0.145, 0.105, 0.145, 0x2b211c)
      if (seed % 4 === 0) part(0, 1.31, 0.165, 0.185, 0.232, 0.086, 0x353c40)
      for (const side of [-1, 1]) {
        const f = step * side
        part(side * 0.109, 0.48, f * 0.15, 0.093, 0.45, 0.096, trouser, -0.36 * f)
        part(
          side * 0.109,
          0.076 + Math.max(0, f) * 0.06,
          f * 0.295 - 0.04,
          0.095,
          0.073,
          0.156,
          0x211f26,
        )
        part(side * 0.241, 1.164, -f * 0.1, 0.074, 0.305, 0.076, jacket, 0.35 * f)
        part(side * 0.244, 0.875, -f * 0.195, 0.06, 0.085, 0.062, skin)
      }
    }
    people.visible = !!people.count
    people.instanceMatrix.needsUpdate = true
    if (people.instanceColor) people.instanceColor.needsUpdate = true
  }
}

function outskirts(city, facade, mat) {
  const tiles = new Map()
  for (const [id, ring] of land.perimeter.entries()) {
    const [x, z] = ring[0],
      key = Math.floor(x / 175) + Math.floor(z / 175) * 100
    if (!tiles.has(key)) tiles.set(key, { x, z, ringList: [] })
    tiles.get(key).ringList.push([ring, id])
  }
  return (s) => {
    for (const t of tiles.values()) {
      const near = Math.hypot(s.x - t.x, s.y - t.z) < 490
      if (near && !t.root) {
        t.root = group(city)
        const b = new Batch(),
          tops = new Batch()
        for (const [ring, id] of t.ringList) {
          const floors = 3 + (id % 4),
            h = floors * 3.18
          tops.polygon(ring, h, 0x87756a)
          for (let i = 0; i < ring.length; i++) {
            const [x, z] = ring[i],
              [u, v] = ring[(i + 1) % ring.length]
            b.quad(
              [u, -1, v],
              [x, -1, z],
              [x, h, z],
              [u, h, v],
              plaster[id % 8],
              Math.max(1, Math.round(Math.hypot(x - u, z - v) / 3)) / 4,
              floors / 4,
            )
          }
        }
        b.build(t.root, facade, false)
        tops.build(t.root, mat, false)
      }
      if (t.root) t.root.visible = near
    }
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
      tiles.set(id, {
        detail: new Batch(),
        foliage: new Batch(),
        houses: [],
        stops: [],
        items: [],
        parked: [],
      })
    return tiles.get(id)
  }
  const detail = (x, z) => tile(x, z).detail

  const trees = new T.MeshBasicMaterial({
    map: photo('cinar.webp'),
    side: T.DoubleSide,
    alphaTest: 0.5,
    color: 0xddddce,
  })
  const paintFronts = streetDetails()
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const facade = new T.MeshLambertMaterial({ map: photo('pencere.webp'), vertexColors: true })
  if (config.trees) {
    const grove = new Batch()
    for (const [x, z] of land.grove) plant(grove, x, z, 0.84 + random(x) * 0.8, random(z) * Math.PI)
    grove.build(city, trees, false)
  }
  const showGround = landscape(city),
    outer = outskirts(city, facade, mat)
  if (config.landmark) landmark(city, mat)
  for (const p of scenery) tile(p.x, p.y).items.push(p)
  data.roads.forEach((road, index) => buildRoad(ground, side, detail, road, index, tile, paving))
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
  ;[...data.houses, ...infill].forEach(([ring, levels, kind], id) => {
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
  const roadMat = new T.MeshLambertMaterial({ map: roadTex, vertexColors: true, side: T.DoubleSide })
  ground.build(city, roadMat, false)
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
      showGround(s)
      outer(s)
      const snowy = s.weather === 'snow'
      trees.color.set(snowy ? 0xe3ecfe : 0xddddce)
      roadMat.color.set(snowy ? 0xffffff : s.weather === 'rain' ? 0x9bb1c7 : 0xffffff)
      roadMat.emissive.set(snowy ? 0x838b94 : 0)
      mat.emissive.set(snowy ? 0x252933 : 0)
      crowd(s, time)
      drive(s, time)
      for (const sector of sectors) {
        const { root, x, z, t } = sector
        const range = Math.hypot(x - s.x, z - s.y)
        root.visible = range < 198
        if (root.visible && t.detail) {
          for (const p of t.items) furniture(t.detail, t.foliage, plant, p)
          for (const args of t.parked) car(t.detail, ...args)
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
