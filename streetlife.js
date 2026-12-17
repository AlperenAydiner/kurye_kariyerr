import { litSurface } from './night.js?v=13'
import * as T from './three/three.module.min.js'
import { Batch } from './geometry.js?v=12'
import { fences, islands, paving, kerb } from './surfaces.js?v=12'
import { wires } from './world.js?v=13'
import { frame } from './streets.js?v=13'

// The backing wall closes the full gap. Caps and metal rails follow the slope.
function fence(batch, [x, z, u, v]) {
  const length = Math.hypot(u - x, v - z)
  const { block, at } = frame(batch, (x + u) / 2, (z + v) / 2, Math.atan2(z - v, u - x))
  const dark = 0x333c44,
    stone = [0x968f84, 0x96817b, 0xb1ab9d][Math.abs(Math.floor(x)) % 3]
  block(0, 0.29, 0, length + 0.08, 1.08, 0.22, stone)
  block(0, 0.86, 0, length + 0.08, 0.086, 0.276, 0xd3cfc4)
  block(0, 1.43, 0, length, 0.063, 0.08, dark)
  const posts = Math.ceil(length / 0.224)
  for (let i = 0; i <= posts; i++) {
    const a = (i / posts - 0.5) * length
    if (i % 10 === 0 || i === posts) block(a, 1.19, 0, 0.076, 0.696, 0.076, dark)
    else
      batch.quad(
        at(a - 0.019, 0.89, 0),
        at(a + 0.019, 0.89, 0),
        at(a + 0.019, 1.42, 0),
        at(a - 0.019, 1.42, 0),
        dark,
      )
  }
}

function island(batch, ring) {
  const x = ring.reduce((n, p) => n + p[0], 0) / ring.length
  const z = ring.reduce((n, p) => n + p[1], 0) / ring.length
  // Stay inside an irregular island even at the narrow end.
  const r = Math.min(...ring.map((p) => Math.hypot(x - p[0], z - p[1]))) * 0.68
  const pt = (i, y, scale = 1) => [
    x + Math.cos((i * Math.PI) / 24) * r * scale,
    y,
    z + Math.sin((i * Math.PI) / 24) * r * scale,
  ]
  for (let i = 0; i < 48; i++) {
    const j = i + 1
    batch.quad(pt(i, 0.14), pt(j, 0.14), pt(j, 0.38), pt(i, 0.38), 0x848785)
    batch.quad(pt(i, 0.38), pt(j, 0.38), pt(j, 0.38, 0.966), pt(i, 0.38, 0.966), 0xd2d2ce)
    batch.quad(pt(i, 0.36, 0.966), pt(j, 0.36, 0.966), pt(j, 0.5, 0.54), pt(i, 0.5, 0.54), 0x63803c)
    batch.quad(pt(i, 0.5, 0.54), pt(j, 0.5, 0.54), [x, 0.65, z], [x, 0.65, z], 0x6d893e)
    for (const k of [0.76, 0.81]) {
      const p = pt(i, 0.475, k)
      batch.block(
        ...p,
        0.39,
        0.13 + 0.078 * Math.cos(i),
        0.34,
        i % 8 < 4 ? 0xc74649 : 0xf6eee0,
        (-i * Math.PI) / 24,
      )
    }
  }
}

function span(batch, [a, b]) {
  for (const d of [-0.55, 0, 0.55]) {
    const point = (t, y) => [
      a.x + (b.x - a.x) * t + Math.sin(a.h) * d,
      7.94 - 2.95 * t * (1 - t) + y,
      a.y + (b.y - a.y) * t - Math.cos(a.h) * d,
    ]
    for (let i = 0; i < 10; i++)
      batch.quad(
        point(i / 10, 0),
        point((i + 1) / 10, 0),
        point((i + 1) / 10, 0.027),
        point(i / 10, 0.027),
        0x292933,
      )
  }
}

export function utility(batch, p) {
  const { block, at } = frame(batch, p.x, p.y, Math.PI - p.h)
  if (p.kind === 'pole') {
    block(0, 3.96, 0, 0.169, 8.27, 0.19, 0xa09d92)
    block(0, 0.48, 0, 0.29, 1.09, 0.29, 0x757773)
    block(0, 7.68, 0, 0.109, 0.117, 1.47, 0x4c5053)
    for (const d of [-0.55, 0, 0.55]) {
      block(0, 7.82, d, 0.062, 0.275, 0.057, 0x373c38)
      for (let i = 0; i < 3; i++) block(0, 7.79 + 0.051 * i, d, 0.119, 0.029, 0.116, 0x6b877e)
    }
    block(0, 2.2, 0.14, 0.26, 0.41, 0.187, 0xc5c2b6)
    block(0, 1.86, 0, 0.181, 0.098, 0.212, 0xe2be42)
  } else {
    block(0, 0.209, 0, 1.22, 0.36, 0.6, 0x797976)
    block(0, 0.911, 0, 1.096, 1.09, 0.51, 0x9a9e9d)
    block(0, 1.48, 0, 1.165, 0.07, 0.581, 0x646f71)
    for (const k of [-1, 1]) {
      block(0.261 * k, 0.919, 0.26, 0.49, 1.036, 0.042, 0xc4c6c1)
      block(0.062 * k, 0.911, 0.289, 0.04, 0.164, 0.038, 0x464649)
      for (let i = 0; i < 5; i++)
        block(0.269 * k, 0.49 + i * 0.043, 0.284, 0.306, 0.021, 0.012, 0x5a5e5c)
    }
    const face = (a, b, c, col) => batch.quad(at(...a), at(...b), at(...c), at(...a), col)
    face([-0.404, 1, 0.29], [-0.114, 1, 0.29], [-0.26, 1.269, 0.29], 0x302e28)
    face([-0.375, 1.018, 0.292], [-0.143, 1.018, 0.292], [-0.26, 1.238, 0.292], 0xf3ce22)
    face([-0.246, 1.19, 0.296], [-0.294, 1.086, 0.296], [-0.246, 1.095, 0.296], 0x241e1d)
    face([-0.262, 1.046, 0.296], [-0.221, 1.125, 0.296], [-0.272, 1.117, 0.296], 0x241e1d)
  }
}

export function streetscape(map, tile) {
  const { xy, faces, kerbs } = paving
  const material = new T.MeshLambertMaterial({
    map,
    side: T.DoubleSide,
    color: new T.Color(1.25, 1.62, 2.26),
  })
  litSurface(material)
  function add(p, field, i) {
    const t = tile(...p)
    ;(t[field] ??= []).push(i)
  }
  for (let i = 0; i < faces.length; i += 3) add(xy[faces[i]], 'slabs', i)
  for (let i = 0; i < kerbs.length; i += 2) add(xy[kerbs[i]], 'kerbs', i)
  for (const f of fences) add(f, 'fences', f)
  for (const ring of islands) add(ring[0], 'islands', ring)
  for (const w of wires) add([w[0].x, w[0].y], 'wires', w)
  return (root, t, masonry) => {
    const deck = new Batch()
    for (const i of t.slabs || []) {
      for (let j = 0; j < 3; j++) {
        const [x, z] = xy[faces[i + j]]
        deck.vertex(
          [x, kerb, z],
          0xffffff,
          (x * 0.955 - z * 0.298) / 3.21,
          (x * 0.298 + z * 0.955) / 3.21,
        )
      }
    }
    for (const i of t.kerbs || []) {
      const [x, z] = xy[kerbs[i]],
        [u, v] = xy[kerbs[i + 1]]
      masonry.quad([x, -0.22, z], [u, -0.22, v], [u, kerb, v], [x, kerb, z], 0x878687)
      const n = Math.ceil(Math.hypot(x - u, z - v) / 1.32)
      for (let j = 0; j < n; j++) {
        const a = j / n,
          b = (j + 1) / n
        masonry.strip(
          x + (u - x) * a,
          z + (v - z) * a,
          x + (u - x) * b,
          z + (v - z) * b,
          0.195,
          kerb + 0.009,
          (j + i / 2) % 2 ? 0xb7b8b9 : 0xc4c4c4,
          0.083,
        )
      }
    }
    for (const f of t.fences || []) fence(masonry, f)
    for (const ring of t.islands || []) island(masonry, ring)
    for (const w of t.wires || []) span(masonry, w)
    deck.build(root, material, false)
  }
}
