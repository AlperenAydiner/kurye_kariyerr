import { wildlife } from './wildlife.js?v=7'
import { leaves, plant } from './trees.js?v=7'
import { trafficSigns } from './signals.js?v=7'
import { instruction, permitted, laneOffset, crossings } from './rules.js?v=7'
import { parked, nearby as actors, body, bikeHit, hits, parkedAt } from './contacts.js?v=7'
import { floorHeight } from './surfaces.js?v=7'
import { streetscape, utility } from './streetlife.js?v=7'
import { decorations, avenueLamp } from './boulevard.js?v=7'
import { streetWall } from './avenue.js?v=7'
import { finish, quality } from './lighting.js?v=7'
import { photo, streetDetails, signals } from './streets.js?v=7'
import * as T from './three/three.module.min.js'
import data from './ankara.js?v=3'
import { config, cars } from './settings.js?v=7'
import land from './relief.js?v=4'
import { height, grade } from './terrain.js?v=7'
import { landscape, furniture, landmark } from './district.js?v=7'
import { scenery, infill, streetObstacle } from './world.js?v=7'
import { Batch, group, box, sign, texture } from './geometry.js?v=7'
import { places, obstructed, point, distance, bearing, ahead } from './world.js?v=7'

const plaster = [0xffd8a6, 0xfff0d9, 0xf2b89d, 0xe0e2d7, 0xfdcf83, 0xb8d4c8, 0xe8c8ba, 0xfaf3e2]
const paint = [0xb54528, 0x868c77, 0x98402d, 0x95382b, 0x45475a]
const random = (n) => Math.abs(Math.sin(n * 33.827) * 5382.52) % 1
function car(batch, x, z, angle, color, model) {
  const [wx, hy, lz, roof, front, rear] = [
    [1, 1, 1.08, 1.47, -0.56, 1.04],
    [0.95, 1.01, 1.09, 1.46, -0.49, 0.99],
    [0.975, 0.98, 0.963, 1.47, -0.55, 1.53],
    [1.02, 0.99, 1.105, 1.43, -0.49, 0.88],
    [0.995, 0.99, 1.1, 1.435, -0.61, 0.9],
    [1.03, 1.06, 1.04, 1.61, -0.58, 1.65],
    [1, 1.035, 1.026, 1.769, -0.78, 1.87],
    [1, 1, 1.08, 1.47, -0.56, 1.04],
  ][model]
  const van = model === 6,
    taxi = model === 7
  const hatch = model === 2 || model === 5 || van
  const c = Math.cos(angle),
    s = Math.sin(angle)
  function part(u, h, v, w, t, d, col) {
    batch.block(...at(u, h, v), w * wx, t * hy, d * lz, col, angle)
  }
  const at = (u, h, v) => [x + c * u * wx + s * v * lz, h * hy, z - s * u * wx + c * v * lz]
  // Octagonal panels keep the bumpers, sail panels and hood from reading as boxes.
  const hull = ([w, y, f, r, b]) => [
    at(-w + b, y, f),
    at(w - b, y, f),
    at(w, y, f + b),
    at(w, y, r - b),
    at(w - b, y, r),
    at(-w + b, y, r),
    at(-w, y, r - b),
    at(-w, y, f + b),
  ]
  function band(a, b, col) {
    const lo = hull(a),
      hi = hull(b)
    for (let i = 0; i < 8; i++) {
      const j = (i + 1) % 8
      batch.quad(lo[j], lo[i], hi[i], hi[j], col)
    }
  }
  const base = [0.821, 0.216, -2.03, 2.025, 0.17],
    bumper = [0.895, 0.38, -2.126, 2.12, 0.18]
  const belt = [0.914, 0.704, -2.07, 2.09, 0.127],
    hood = [0.864, 0.913, -1.886, 1.993, 0.165]
  const sill = [0.834, 0.943, -1.253, hatch ? 1.939 : 1.644, 0.087]
  const top = [0.683, roof, front, rear, 0.107]
  const glass = 0x1a2934
  band(base, bumper, model === 5 ? 0x2a2c31 : color)
  band(bumper, belt, color)
  band(belt, hood, color)
  band(hood, sill, color)
  band(sill, top, glass)
  band(top, [0.582, roof + 0.044, front + 0.08, rear - 0.08, 0.065], color)
  part(0, roof + 0.042, (front + rear) * 0.5, 1.104, 0.013, rear - front - 0.156, color)
  for (const k of [-1, 1]) {
    const pillar = (a, b, w) => {
      batch.quad(
        at(k * 0.843, 0.94, a - w),
        at(k * 0.843, 0.94, a + w),
        at(k * 0.689, roof, b + w),
        at(k * 0.689, roof, b - w),
        color,
      )
    }
    pillar(-1.162, front + 0.093, 0.052)
    pillar(0.198, 0.211, 0.07)
    pillar(sill[3] - 0.089, rear - 0.09, hatch ? 0.108 : 0.145)
    part(k * 0.842, 0.945, (sill[3] - 1.24) * 0.5, 0.032, 0.029, sill[3] + 1.1, 0xafb9ba)
    part(k * 0.906, 0.311, 0, 0.071, 0.12, 1.99, 0x242932)
    part(k * 0.908, 0.45, 0.133, 0.012, 0.407, 0.014, 0x252834)
    part(k * 0.536, 0.33, 2.087, 0.231, 0.04, 0.069, 0xac1a1c)
    part(k * 0.68, 0.693, 2.08, 0.354, 0.131, 0.063, 0x951118)
    part(k * 0.677, 0.72, 2.118, 0.317, 0.029, 0.021, 0xff4632)
    part(k * 0.572, 0.659, 2.116, 0.104, 0.034, 0.019, 0xffdfab)
    part(k * 0.614, 0.748, -2.049, 0.356, 0.135, 0.112, 0xfbe9b6)
    part(k * 0.618, 0.799, -2.103, 0.317, 0.018, 0.025, 0xfffef4)
  }
  part(0, 0.481, -2.122, 1.19, 0.166, 0.034, 0x131920)
  for (let i = 0; i < 3; i++) part(0, 0.635 + i * 0.047, -2.098, 0.881, 0.014, 0.048, 0x818a94)
  part(0, 0.288, 2.09, 1.44, 0.105, 0.054, 0x20232a)
  part(0, 0.764, 2.058, 0.125, 0.076, 0.041, 0xc4c6c8)
  part(0, 0.525, 2.124, 0.566, 0.173, 0.041, 0x1f242b)
  // The last row of the shared plate texture carries the taxi roof sign.
  function lettering(points, row) {
    for (const j of [0, 1, 2, 0, 2, 3])
      batch.vertex(
        points[j],
        0xfbfdfc,
        2 + (j === 1 || j === 2 ? 0.995 : 0.005),
        1 - (row + (j > 1 ? 0.03 : 0.97)) / 9,
      )
  }
  for (const dir of [-1, 1]) {
    const points = [
      at(-dir * 0.26, 0.465, dir * 2.15),
      at(dir * 0.26, 0.465, dir * 2.15),
      at(dir * 0.26, 0.585, dir * 2.15),
      at(-dir * 0.26, 0.585, dir * 2.15),
    ]
    lettering(points, model)
  }
  if (van) {
    part(0, 1.344, 1.94, 0.04, 0.84, 0.089, color)
    part(0, 1.72, 1.895, 1.33, 0.08, 0.119, color)
    part(0, 0.91, 2.015, 1.46, 0.076, 0.054, 0x20232a)
    for (const k of [-1, 1]) {
      part(k * 0.905, 0.565, 0.041, 0.046, 0.091, 2.14, 0x23262b)
      part(k * 0.708, 1.305, 1.928, 0.116, 0.726, 0.071, 0xaa1821)
      part(k * 0.708, 1.443, 1.931, 0.12, 0.086, 0.075, 0xe8dfcf)
      part(k * 0.563, roof + 0.077, 0.56, 0.073, 0.071, 2.26, 0x393938)
    }
  }
  if (taxi) {
    part(0, roof + 0.07, 0.04, 0.53, 0.051, 0.229, 0x2a2620)
    part(0, roof + 0.153, 0.04, 0.467, 0.135, 0.194, 0xffbf16)
    for (const k of [-1, 1]) {
      for (let i = 0; i < 14; i++)
        part(k * 0.918, 0.692 + (i % 2) * 0.061, -0.83 + i * 0.128, 0.022, 0.057, 0.122, 0x212129)
      const corner = (u, v) => at(k * u, roof + v, 0.04 + k * 0.102)
      lettering([corner(-0.22, 0.093), corner(0.22, 0.093), corner(0.22, 0.21), corner(-0.22, 0.21)], 8)
    }
  }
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

  part(0, 0.63, -2.055, 0.94, 0.28, 0.05, 0x1f2429)
  part(0, 0.42, 2.079, 1.39, 0.085, 0.045, 0x303135)
  part(0, roof - 0.07, rear + 0.09, 0.42, 0.052, 0.04, 0xad1216)
  for (const k of [-1, 1]) {
    part(k * 0.926, 1.025, -0.88, 0.21, 0.124, 0.22, color)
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
function buildRoad(ground, side, decor, road) {
  const [name, width, mode, line] = road
  const avenue = name.includes('Aşkabat')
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
    const lanes = Math.ceil(width / 4)
    for (let i = 0; i < lanes; i++) {
      const offset = width * ((i + 0.5) / lanes - 0.5)
      strip(
        ground,
        width / lanes,
        0,
        avenue ? 0xe2e6ed : 0xd5dbe3,
        offset,
        -width * 0.22,
        length + width * 0.22,
      )
    }
    if (width < 5) continue
    for (const s of [-1, 1]) {
      if (!avenue && length > 9)
        strip(side, 0.105, 0.042, 0xe7dcbe, s * (width / 2 - 0.18), 3, length - 3)
    }
    if (!avenue && mode === 1 && width >= 7.9) {
      for (let d = 4; d < length - 4; d += 3.8)
        strip(side, 0.085, 0.036, 0xf1bc54, width / 2 - 2.16, d, d + 1.86)
    }
    if ((!mode && width > 5.6) || width > 9 || name.includes('Aşkabat')) {
      for (let d = 5; d < length - 6; d += 7)
        strip(
          side,
          avenue ? 0.103 : 0.13,
          0.043,
          avenue ? 0xbab8a8 : 0xffefc5,
          avenue ? 1 : 0,
          d,
          d + 3,
        )
    }
    if (length > 24 && width > 6.5 && config.quality > 0) {
      const d = length * 0.55,
        u = x + ux * d + uz * 1.38,
        v = z + uz * d - ux * 1.38
      const cover = decor(u, v)
      const circle = (radius) =>
        Array.from({ length: 16 }, (_, i) => [
          u + radius * Math.cos((i * Math.PI) / 8),
          v + radius * Math.sin((i * Math.PI) / 8),
        ])
      cover.polygon(circle(0.377), 0.031, 0x29282a)
      cover.polygon(circle(0.338), 0.037, 0x55534f)
      for (let i = -3; i <= 3; i++)
        cover.strip(u - 0.184, v + i * 0.065, u + 0.184, v + i * 0.065, 0.024, 0.042, 0x313131)
    }
  }
}
function building(build, wall, glass, ring, levels, kind, id) {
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
    if (streetWall(build, glass, id, j, mx, mz, dx, dz, len, floors)) continue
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
  box(g, 0x474749, 0, 1.38, 0, 0.09, 2.8, 0.09)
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
function contactShadows(parent) {
  const map = texture(128, 128, (g) => {
    const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    fade.addColorStop(0, '#0d0b10ee')
    fade.addColorStop(0.57, '#100c13c7')
    fade.addColorStop(0.85, '#1a151d45')
    fade.addColorStop(1, '#16141c00')
    g.fillStyle = fade
    g.fillRect(0, 0, 128, 128)
  })
  const plane = new T.PlaneGeometry(3.65, 7.24).rotateX(-Math.PI / 2)
  const mesh = new T.InstancedMesh(
    plane,
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.72, depthWrite: false, map }),
    320,
  )
  mesh.frustumCulled = false
  parent.add(mesh)
  const obj = new T.Object3D()
  return {
    mesh,
    stamp(x, z, h, w = 1, d = 1) {
      if (mesh.count >= 320) return
      obj.scale.set(w, 1, d)
      obj.position.set(x, floorHeight(x, z) + 0.055, z)
      obj.rotation.set(Math.atan(grade(x, z, h)), -h, Math.atan(grade(x, z, h + Math.PI / 2)), 'YXZ')
      obj.updateMatrix()
      mesh.setMatrixAt(mesh.count++, obj.matrix)
    },
  }
}
function traffic(parent, mat, shadows) {
  const lanes = []
  data.roads.forEach(([name, width, mode, line], id) => {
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
        avenue: name.includes('Aşkabat'),
        offset: laneOffset(width, mode === 1, name.includes('Aşkabat')),
        limit: width >= 9 ? 50 : 30,
      })
    }
  })
  const pool = Array.from({ length: cars.length }, (_, i) => {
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
  const colors = [0xecece7, 0x334456, 0xd3d5d5, 0x862525, 0x52575c, 0xe3e3dd, 0xffae0b, 0x192330].map(
    (c) => new T.Color(c),
  )
  const obj = new T.Object3D()
  const movements = new Map()
  let previousCars = []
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
        let t =
          (!car || time - car.time > 500
            ? clock + (i * period) / n
            : car.t + car.speed * (time - car.time)) % period
        movements.delete(id)
        if (t > l.length) {
          if (car) movements.set(id, { time, t, speed: 0.008 })
          continue
        }
        const part = l.parts.find((a) => a.end >= t)
        let h = part.h,
          p = ahead(ahead(part.a, h, t - part.start), h + Math.PI / 2, l.offset)
        let range = distance(p, s)
        if (range > 122 || obstructed(p.x, p.y, 0.91)) continue
        // Brake when the courier or the parked scooter is ahead in this lane.
        let speed = 0.006 + 0.003 * random(l.seed)
        const overlaps = (p, h) => {
          const shape = body(p.x, p.y, h, 0)
          const test = (x, y, r) => hits(shape, x, y, r)
          return (
            actors.some((b) => b.radius && test(b.x, b.y, b.radius)) ||
            (s.riding
              ? bikeHit(test, s.x, s.y, s.heading)
              : test(s.x, s.y, 0.34) || bikeHit(test, s.park.x, s.park.y, s.parkAngle))
          )
        }
        if ((range < 26 || (!s.riding && distance(p, s.park) < 5)) && overlaps(p, h)) {
          if (!car?.p || overlaps(car.p, car.h)) continue
          ;({ p, h, t } = car)
          speed = 0
          range = distance(p, s)
        }
        for (const q of s.riding ? [s] : [s, s.park]) {
          const dx = q.x - p.x,
            dz = q.y - p.y
          const lateral = Math.abs(dx * Math.cos(h) + dz * Math.sin(h))
          const forward = dx * Math.sin(h) - dz * Math.cos(h)
          const follow = q === s && s.riding && s.camera < 2 && Math.cos(s.heading - h) > 0.7
          const gap = follow ? (s.camera === 1 ? 11.6 : 8.6) : 4.25
          if (lateral < 1.67 && forward >= 0) speed *= Math.min(1, Math.max(0, (forward - gap) / 6))
        }
        for (const other of previousCars) {
          if (other.id === id) continue
          const x = other.x - p.x,
            y = other.y - p.y,
            gap = Math.sin(h) * x - Math.cos(h) * y
          if (gap > 0 && gap < 13 && Math.abs(x * Math.cos(h) + y * Math.sin(h)) < 1.95)
            speed *= Math.min(1, Math.max(0, (gap - 5.15) / 5))
        }
        const memory = car?.memory || {}
        const rule = instruction(memory, p.x, p.y, h, time, (car?.speed ?? speed) * 1000, actors, 2.35)
        speed = Math.min(speed, permitted(rule, l.limit / 3.6) * 0.001)
        movements.set(id, { time, t, speed, p, h, memory })
        if (!bikeHit(parkedAt, p.x, p.y, h))
          candidates.push({ p, h, range, avenue: l.avenue, id: l.seed * 19 + i, track: id })
      }
    }
    const shown = []
    for (const { p, h, id, avenue, track } of candidates.sort((a, b) => a.range - b.range)) {
      if (shown.length >= config.traffic * 12) break
      if (shown.some((v) => distance(p, v) < 4.8 && hits(v, p.x, p.y, 1.04))) continue
      const type =
        config.car >= 0 ? config.car : avenue && id % 3 === 1 ? 7 : avenue && id % 3 === 0 ? 6 : id % 6
      if (distance(p, s) < 38) actors.push(body(p.x, p.y, h, type))
      const vehicle = pool[type]
      obj.position.set(p.x, height(p.x, p.y) + 0.018, p.y)
      obj.rotation.set(Math.atan(grade(p.x, p.y, h)), -h, 0, 'YXZ')
      obj.updateMatrix()
      vehicle.setMatrixAt(vehicle.count, obj.matrix)
      vehicle.setColorAt(
        vehicle.count++,
        type === 7 ? colors[6] : type === 6 ? colors[0] : colors[Math.floor(random(id) * 6)],
      )
      shadows.stamp(p.x, p.y, h)
      shown.push({ ...body(p.x, p.y, h, type), id: track })
    }
    previousCars = shown
    for (const vehicle of pool) {
      vehicle.visible = !!vehicle.count
      if (vehicle.count) {
        vehicle.instanceMatrix.needsUpdate = true
        vehicle.instanceColor.needsUpdate = true
      }
    }
  }
}

function pedestrians(parent, shadows) {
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
  for (const { x, y, a, width } of crossings) {
    const h = a + Math.PI
    const first = ahead(point(x, y), h, -width / 2 - 1)
    lanes.push({ first, mid: point(x, y), h, d: width + 2, seed: lanes.length + 1, crossing: true })
  }
  // One batch for the animated crowd, sharing the same rounded limb geometry.
  const shape = new T.SphereGeometry(1, config.quality === 0 ? 6 : 9, config.quality === 0 ? 4 : 7)
  const people = new T.InstancedMesh(shape, new T.MeshLambertMaterial(), 48 * 20)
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
        (l) =>
          distance(l.mid, s) < 100 &&
          random(l.seed) < (l.crossing ? [0, 0.38, 0.72, 1] : [0, 0.27, 0.55, 0.92])[config.crowd],
      )
    }
    people.count = 0
    for (const lane of nearby.slice().sort((a, b) => distance(a.mid, s) - distance(b.mid, s))) {
      const { first, mid, h, d, seed } = lane
      if (people.count >= config.crowd * 16 * 14 || distance(mid, s) > 80) break
      const speed = ((1.06 + random(seed) * 0.6) * 0.001) / d
      let phase =
        lane.last == null || time - lane.last > 500
          ? (time * speed + seed * 0.793) % 2
          : (lane.phase + (time - lane.last) * speed) % 2
      const pos = (t) => ahead(first, h, d * (1 - Math.abs(t - 1)))
      let p = pos(phase)
      function blocked(p) {
        const test = (x, y, r) => Math.hypot(p.x - x, p.y - y) < r + 0.31
        return (
          (s.riding
            ? bikeHit(test, s.x, s.y, s.heading)
            : test(s.x, s.y, 0.34) || bikeHit(test, s.park.x, s.park.y, s.parkAngle)) ||
          parkedAt(p.x, p.y, 0.29) ||
          actors.some((b) => hits(b, p.x, p.y, 0.28)) ||
          streetObstacle(p.x, p.y, 0.24) ||
          obstructed(p.x, p.y, 0.25)
        )
      }
      if (blocked(p)) {
        if (lane.last == null || time - lane.last > 500) continue
        phase = (2 - lane.phase) % 2
        p = pos(phase)
        if (blocked(p)) continue
      }
      lane.phase = phase
      lane.last = time
      if (distance(s, p) < 38) actors.push({ ...p, radius: 0.31 })
      const a = phase < 1 ? h : h + Math.PI,
        cs = Math.cos(a),
        sn = Math.sin(a)
      const k = 0.9 + random(seed + 12) * 0.17,
        ground = floorHeight(p.x, p.y),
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
      shadows.stamp(p.x, p.y, a, 0.23, 0.15)
      part(0, 1.17, 0, 0.23, 0.373, 0.15, jacket)
      if (distance(p, s) < 22) {
        part(0, 1.336, 0, 0.263, 0.122, 0.146, jacket)
        part(0, 1.51, 0, 0.073, 0.134, 0.086, skin)
        part(0, 1.68, 0.076, 0.136, 0.127, 0.104, 0x30231b)
        for (const k of [-1, 1]) part(k * 0.051, 1.609, -0.125, 0.015, 0.011, 0.014, 0x291f1c)
        part(0, 1.57, -0.134, 0.023, 0.038, 0.028, skin)
      }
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

// Share the original vertex buffers, but index complete triangles by city block.
// Each block gets its own frustum bounds and draw range; no extra copy of vertices.
function roadChunks(city, batch, material) {
  const source = batch.build(city, material, false)
  city.remove(source)
  const geo = source.geometry
  const pos = geo.attributes.position
  const tiles = new Map()
  for (let i = 0; i < pos.count; i += 3) {
    const x = Math.floor(pos.getX(i) / 170),
      z = Math.floor(pos.getZ(i) / 170)
    const key = x + 1000 * z
    if (!tiles.has(key)) tiles.set(key, { x: x * 170 + 85, z: z * 170 + 85, ids: [] })
    tiles.get(key).ids.push(i, i + 1, i + 2)
  }
  const chunks = Array.from(tiles.values())
  const index = new T.BufferAttribute(new Uint32Array(pos.count), 1)
  let cursor = 0
  for (const chunk of chunks) {
    const part = new T.BufferGeometry()
    part.attributes = geo.attributes
    index.array.set(chunk.ids, cursor)
    part.setIndex(index)
    part.setDrawRange(cursor, chunk.ids.length)
    cursor += chunk.ids.length
    chunk.ids = null
    part.boundingSphere = new T.Sphere(new T.Vector3(chunk.x, 0, chunk.z), 165)
    chunk.mesh = new T.Mesh(part, material)
    chunk.mesh.receiveShadow = true
    city.add(chunk.mesh)
  }
  return (s) => {
    for (const { x, z, mesh } of chunks)
      mesh.visible = Math.hypot(s.x - x, s.y - z) < quality.range + 115
  }
}
export function cityScene(parent) {
  const city = group(parent)
  const ground = new Batch(),
    side = new Batch(),
    tiles = new Map()
  function tile(x, z) {
    const id = Math.floor(x / 90) + 500 + 1000 * Math.floor(z / 90)
    if (!tiles.has(id))
      tiles.set(id, {
        detail: new Batch(),

        houses: [],
        stops: [],
        items: [],
        parked: [],
      })
    return tiles.get(id)
  }
  const detail = (x, z) => tile(x, z).detail

  const trees = config.trees ? leaves() : null
  const paintFronts = streetDetails()
  const glazing = new T.MeshPhongMaterial({ vertexColors: true, shininess: 65, specular: 0x777778 })
  finish(glazing, 'window')
  const mat = new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })
  const facade = new T.MeshLambertMaterial({ map: photo('pencere.webp'), vertexColors: true })
  if (config.trees) {
    for (const [x, z] of land.grove) tile(x, z).items.push({ x, y: z, h: 0, kind: 'grove' })
  }
  const showGround = landscape(city),
    outer = outskirts(city, facade, mat)
  if (config.landmark) landmark(city, mat)
  for (const p of scenery) tile(p.x, p.y).items.push(p)
  data.roads.forEach((road) => buildRoad(ground, side, detail, road))
  const wave = decorations(city, mat)
  const stone = streetscape(photo('kaldirim.webp'), tile)
  for (const car of parked) tile(car[0], car[1]).parked.push(car)
  signals(detail, side)
  const lamps = trafficSigns(city, detail, side)
  for (const stop of data.stops) tile(stop[0], stop[1]).stops.push(stop)
  ;[...data.houses, ...infill].forEach(([ring, levels, kind], id) => {
    tile(...ring[0]).houses.push([ring, levels, kind, id])
  })
  const roadTex = photo('asfalt.webp')
  ground.uv = ground.pos.flatMap((v, i) => (i % 3 === 1 ? [] : [v / 7.5]))
  const roadMat = new T.MeshPhongMaterial({
    map: roadTex,
    side: T.DoubleSide,
    vertexColors: true,
    shininess: 15,
    specular: 0x141313,
  })
  if (config.quality >= 2) {
    roadMat.normalMap = photo('asfalt-normal.webp')
    roadMat.normalMap.colorSpace = T.NoColorSpace
    roadMat.normalScale.set(0.52, 0.52)
  }
  const wet = finish(roadMat, 'asphalt')
  const roads = roadChunks(city, ground, roadMat),
    markings = roadChunks(city, side, mat)
  const sectors = []
  for (const [id, t] of tiles) {
    const root = group(city)

    const z = Math.floor(id / 1000),
      x = id - z * 1000 - 500
    sectors.push({ root, x: x * 90 + 45, z: z * 90 + 45, t })
  }
  const venues = streetSigns().map((p) => ({ p }))
  const autoPaint = new T.MeshPhongMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    shininess: 46,
    specular: 0x535763,
  })
  finish(autoPaint, 'cars')
  const shadows = contactShadows(city)
  const animals = wildlife(city, shadows)
  const crowd = pedestrians(city, shadows),
    drive = traffic(city, autoPaint, shadows)
  return {
    city,
    update(s, time) {
      showGround(s)
      roads(s)

      wave(time)
      lamps(s, time)
      markings(s)

      outer(s)
      const snowy = s.weather === 'snow'
      trees?.color.set(snowy ? 0xd2ddea : s.weather === 'rain' ? 0xbac5c8 : 0xffffff)
      wet.value = s.weather === 'rain' ? 1 : 0
      roadMat.color.set(snowy ? 0xffffff : s.weather === 'rain' ? 0x8896a2 : 0xffffff)
      roadMat.emissive.set(snowy ? 0x838b94 : 0)
      mat.emissive.set(snowy ? 0x252933 : 0)
      shadows.mesh.count = 0
      // Keep last frame's car footprints while the walkers choose their next step.
      const carsBefore = actors.filter((a) => !a.radius)
      actors.length = 0
      actors.push(...carsBefore)
      crowd(s, time)
      actors.splice(0, carsBefore.length)
      drive(s, time)
      animals(s, time)
      shadows.mesh.instanceMatrix.needsUpdate = true
      for (const sector of sectors) {
        const { root, x, z, t } = sector
        const range = Math.hypot(x - s.x, z - s.y)
        root.visible = range < quality.range
        if (!root.visible && range < quality.range + 182 && !sector.distant && t.houses.length) {
          const distant = new Batch()
          for (const [ring, levels, , id] of t.houses) {
            const floors = levels || 4
            for (let j = 0; j < ring.length; j++) {
              const [x, z] = ring[j],
                [u, v] = ring[(j + 1) % ring.length]
              const h = floors * 3.2
              distant.quad(
                [u, -0.8, v],
                [x, -0.8, z],
                [x, h, z],
                [u, h, v],
                plaster[id % 8],
                Math.max(1, Math.round(Math.hypot(x - u, z - v) / 3)) / 4,
                floors / 4,
              )
            }
          }
          sector.distant = distant.build(city, facade, false)
        }
        if (sector.distant) sector.distant.visible = !root.visible && range < quality.range + 182
        if (range < 125) for (const [x, z, a] of t.parked) shadows.stamp(x, z, -a)
        if (range < 95)
          for (const p of t.items) {
            if (p.kind === 'cart') shadows.stamp(p.x, p.y, -p.h, 0.76, 0.27)
            else if (p.kind === 'tree') shadows.stamp(p.x, p.y, p.h, 0.49, 0.27)
          }
        if (root.visible && t.detail) {
          for (const p of t.items) {
            if (['sign', 'tree', 'grove'].includes(p.kind)) continue
            if (p.kind === 'arc') avenueLamp(t.detail, p.x, p.y, p.h)
            else if (p.kind === 'pole' || p.kind === 'cabinet') utility(t.detail, p)
            else furniture(t.detail, p)
          }
          const parking = new Batch()
          for (const args of t.parked) car(parking, ...args)
          parking.build(root, autoPaint)
          sector.detail = t.detail.build(root, mat)

          sector.ids = t.houses.map((h) => h[3])
          t.detail = null
        }
        if (sector.detail) sector.detail.visible = range < quality.range
        if (root.visible && !sector.blocks) {
          sector.blocks = group(root)
          const shell = new Batch()
          stone(sector.blocks, t, shell)
          const canopy = new Batch()
          for (const p of t.items) if (p.kind === 'tree' || p.kind === 'grove') plant(shell, canopy, p)
          canopy.build(sector.blocks, trees)
          const walls = new Batch()
          const panes = new Batch()
          for (const house of t.houses) building(shell, walls, panes, ...house)
          panes.build(sector.blocks, glazing, false)
          shell.build(sector.blocks, mat)
          walls.build(sector.blocks, facade)
        }
        if (root.visible)
          for (const m of root.children) {
            if (m.isMesh) m.castShadow = range < 100
            else if (m === sector.blocks)
              for (const shell of m.children)
                shell.castShadow =
                  range < 100 &&
                  (shell.material === mat || shell.material === trees || shell.material === facade)
          }
        if (range > quality.range + 38 && sector.blocks) {
          for (const mesh of sector.blocks.children) mesh.geometry.dispose()
          root.remove(sector.blocks)
          sector.blocks = null
        }
        if (range < quality.detail && !sector.fronts) {
          sector.fronts = group(root)
          sector.windows = paintFronts(sector.fronts, sector.ids, t.stops, mat)
        }
        if (sector.fronts) {
          sector.fronts.visible = range < quality.detail
          if (range > quality.detail + 38) {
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
