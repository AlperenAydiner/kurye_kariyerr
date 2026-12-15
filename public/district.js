import * as T from './three/three.module.min.js'
import { Batch, mesh, group, texture } from './geometry.js?v=6'
import { height, bend } from './terrain.js?v=6'
import { config } from './settings.js?v=6'
import data from './ankara.js?v=3'
import land from './relief.js?v=4'

// The same terrain surface continues beyond the playable polygon.
export function landscape(city) {
  const groundMap = texture(2048, 2048, (g) => {
    g.fillStyle = '#b7b1a6'
    g.fillRect(0, 0, 2048, 2048)
    g.scale(2048 / 3600, 2048 / 3600)
    g.translate(950, 1600)
    for (const ring of [...land.wood, ...data.parks.map((p) => p[0])]) {
      g.beginPath()
      for (const [x, z] of ring) g.lineTo(x, z)
      g.fillStyle = '#788d56'
      g.fill()
    }
  })
  const material = new T.MeshLambertMaterial({ map: groundMap })
  const chunks = []
  for (let i = 0; i < 12; i++)
    for (let j = 0; j < 12; j++) {
      const x = -800 + 300 * i,
        z = -1450 + 300 * j
      const geo = new T.PlaneGeometry(300, 300, 32, 32)
      geo.rotateX(-Math.PI / 2)
      geo.translate(x, -0.155, z)
      const p = geo.attributes.position
      for (let k = 0; k < p.count; k++)
        geo.attributes.uv.setXY(k, (p.getX(k) + 950) / 3600, 1 - (p.getZ(k) + 1600) / 3600)
      bend(geo)
      const m = mesh(city, geo, material, 0, 0, 0)
      m.castShadow = false
      chunks.push({ x, z, m })
    }
  return (s) => {
    for (const { x, z, m } of chunks) m.visible = Math.hypot(x - s.x, z - s.y) < 850
  }
}

export function landmark(city, mat) {
  // OSM way 28241512. Width ~62 m. The front overlooks the ceremonial plaza.
  const root = group(city, 1540, height(1540, 40), 40)
  root.rotation.y = -0.913
  const m = new Batch(),
    stone = 0xe5c693,
    shadow = 0x84603b,
    light = 0xf6dca9
  const block = (...args) => m.block(...args)
  block(0, -3, 0, 76, 13, 68, 0xb49269)
  block(0, 3.8, 0, 68, 1, 58, light)
  block(0, 4.9, 0, 64, 1.5, 54, stone)
  block(0, 12, 0, 46, 14, 35, shadow)
  for (const k of [-1, 1]) {
    for (let i = -4; i <= 4; i++) block(i * 7.35, 12.55, 24.2 * k, 2.4, 14.2, 2.4, light)
    for (let i = -3; i <= 3; i++) block(29.4 * k, 12.55, 6.97 * i, 2.4, 14.2, 2.4, light)
    block(k * 26, 4, 34, 12, 4, 14, stone)
  }
  for (let i = 0; i < 24; i++) block(0, 5.55 - i * 0.235, 27 + i * 0.7, 39, 0.32, 0.79, light)
  block(0, 20.5, 0, 62, 2.7, 52, stone)
  block(0, 22.1, 0, 62.5, 0.63, 52.6, light)
  block(0, 22.95, 0, 59, 1.2, 49, 0xc9a578)
  block(0, -2.55, 106, 102, 5, 127, 0xd0b894)
  for (let i = 0; i < 15; i++) block(0, 0.02, 48 + i * 8, 100, 0.06, 0.48, 0xa59788)
  for (const k of [-1, 1]) {
    block(49 * k, 2.9, 103, 10, 6, 126, 0x9c805a)
    block(46 * k, 6.6, 103, 15, 1.5, 126, light)
    for (let j = 0; j < 24; j++) block(40 * k, 3, 45 + 5 * j, 1.5, 6, 1.5, stone)
    for (const z of [45, 161]) block(46 * k, 4.3, z, 16, 9, 15, stone)
  }
  block(0, 16, 165, 0.52, 32, 0.52, 0xeeeeee)
  block(4.4, 29, 165, 8.8, 5.6, 0.18, 0xc52331)
  m.build(root, mat, false, false)
  const flag = texture(192, 128, (g) => {
    g.fillStyle = '#d51d30'
    g.fillRect(0, 0, 192, 128)
    for (const [x, r, c] of [
      [69, 32, 'white'],
      [77, 26, '#d51d30'],
    ]) {
      g.fillStyle = c
      g.beginPath()
      g.arc(x, 64, r, 0, Math.PI * 2)
      g.fill()
    }
    g.fillStyle = 'white'
    g.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = (Math.PI * i) / 5,
        r = i % 2 ? 7 : 17
      g.lineTo(109 + Math.cos(a) * r, 64 + Math.sin(a) * r)
    }
    g.fill()
  })
  mesh(
    root,
    new T.PlaneGeometry(8.8, 5.6),
    new T.MeshBasicMaterial({ map: flag, side: T.DoubleSide }),
    4.4,
    29,
    165.13,
  ).castShadow = false
  const walk = new Batch()
  for (let i = 0; i < 56; i++) {
    const a = i / 56,
      b = (i + 1) / 56
    walk.strip(1254 + 172 * a, -136 + 222 * a, 1254 + 172 * b, -136 + 222 * b, 12, 0.04, 0xd7c2a0)
    if (i % 5 === 0)
      for (const side of [-1, 1])
        walk.block(
          1254 + 172 * a + side * 5,
          0.63,
          -136 + 222 * a - side * 3.9,
          1.55,
          1.25,
          2.25,
          stone,
          0.66,
        )
  }
  walk.build(city, mat, false)
  return root
}

export function furniture(batch, foliage, plant, p) {
  const { x, y: z, h, kind, seed } = p
  if (kind === 'tree') {
    if (z > 350 && z < 800 && Math.abs(x - 608.92 - 0.3 * (z - 708.53)) < 8) {
      batch.block(x, -0.029, z, 1.07, 0.037, 1.19, 0x94806a, -h)
      batch.block(x, -0.003, z, 0.933, 0.028, 1.058, 0x574c3a, -h)
    }
    plant(foliage, x, z, 0.86 + (seed % 13) * 0.025, h)
    return
  }
  if (kind === 'lamp') {
    batch.block(x, 3.4, z, 0.12, 6.8, 0.12, 0x414654)
    batch.block(x, 6.9, z, 0.64, 0.2, 0.48, 0x333946)
    batch.block(x, 6.77, z, 0.49, 0.085, 0.39, 0xffefc7)
    return
  }
  const c = Math.cos(h),
    s = Math.sin(h)
  const block = (u, y, v, w, t, d, col) =>
    batch.block(x + c * u - s * v, y, z + s * u + c * v, w, t, d, col, -h)
  const color = [0xb42119, 0xb42119, 0x257463, 0xe89823][seed % 4]
  block(0, 0.58, 0, 1.65, 0.72, 0.85, color)
  block(0, 0.95, 0, 1.82, 0.09, 0.98, 0xebd3a9)
  for (const k of [-1, 1]) {
    block(k * 0.59, 0.22, 0, 0.15, 0.44, 0.49, 0x222327)
    for (const side of [-1, 1]) block(k * 0.79, 1.38, side * 0.38, 0.055, 1.03, 0.055, color)
    block(k * 0.79, 1.9, 0, 0.12, 0.86, 0.13, 0x503829)
  }
  for (let j = 0; j < 9; j++) {
    const shade = j % 2 ? 0xfff0d4 : color
    block((j - 4) * 0.23, 2.29, 0, 0.232, 0.12, 1.44, shade)
    block((j - 4) * 0.23, 2.17, 0.68, 0.232, 0.23, 0.083, shade)
  }
  // Vendor behind the trays, with a cap and apron.
  block(0, 1.69, 0, 1.66, 0.1, 0.9, color)
  block(0, 1.16, -0.64, 0.42, 0.59, 0.28, 0xefe3d2)
  block(0, 1.12, -0.49, 0.31, 0.52, 0.04, color)
  block(0, 1.59, -0.65, 0.25, 0.31, 0.235, 0xd5a580)
  block(0, 1.76, -0.64, 0.29, 0.084, 0.286, color)
  block(0, 1.73, -0.47, 0.31, 0.035, 0.12, color)
  for (const k of [-1, 1]) {
    block(k * 0.113, 0.47, -0.65, 0.162, 0.9, 0.19, 0x303344)
    block(k * 0.25, 1.21, -0.64, 0.121, 0.372, 0.162, 0xe6dfd2)
    block(k * 0.25, 1.087, -0.44, 0.125, 0.134, 0.35, 0xd5a580)
  }
  block(0, 1.29, 0, 1.62, 0.048, 0.78, 0xc49055)
  for (let i = -2; i <= 2; i++)
    for (const row of [1.04, 1.36]) {
      if (seed % 4 < 2) {
        for (let n = 0; n < 8; n++) {
          const a = (n * Math.PI) / 4
          block(
            0.29 * i + 0.099 * Math.cos(a),
            row + 0.04 + 0.097 * Math.sin(a),
            0.23,
            0.082,
            0.077,
            0.14,
            n % 2 ? 0xca7228 : 0xe7a340,
          )
        }
      } else block(i * 0.293, row + 0.04, 0.2, 0.23, 0.15, 0.26, i % 2 ? 0xebc137 : 0xe4782a)
    }
}
