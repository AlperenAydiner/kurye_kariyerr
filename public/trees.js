import { texture } from './geometry.js?v=12'
import { raised } from './surfaces.js?v=12'
import { config } from './settings.js?v=12'
import * as T from './three/three.module.min.js'

// Small leaf sprays rather than a photograph of a whole tree. Each tree has
// its own tapered limbs and overlapping crowns at different depths.
export function leaves() {
  let seed = 813
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const map = texture(1024, 512, (g) => {
    function twig(x, y, a, len, level, pine) {
      const u = x + len * Math.sin(a),
        v = y - len * Math.cos(a)
      g.strokeStyle = level > 1 ? '#96917f' : '#827c60'
      g.lineWidth = 0.9 + level * level * 0.19
      g.beginPath()
      g.moveTo(x, y)
      g.lineTo(u, v)
      g.stroke()
      if (level > 0) {
        for (let j = -1; j <= 1; j++) {
          const t = j ? 0.47 + rand() * 0.49 : 1
          twig(
            x + (u - x) * t,
            y + (v - y) * t,
            a + j * (0.44 + rand() * 0.58) + rand() * 0.29 - 0.145,
            len * (0.56 + rand() * 0.22),
            level - 1,
            pine,
          )
        }
      } else {
        for (let j = 0; j < (pine ? 23 : 13); j++) {
          const l = rand(),
            px = x + l * (u - x),
            py = y + l * (v - y)
          const dir = a + (j % 2 ? -1 : 1) * (0.45 + rand() * 0.92)
          const light = Math.floor(Math.min(255, 80 + (465 - py) * 0.19 + rand() * 119))
          g.fillStyle = 'rgb(' + light + ',' + light + ',' + Math.floor(light * 0.94) + ')'
          g.beginPath()
          g.ellipse(
            px + Math.sin(dir) * 6,
            py - Math.cos(dir) * 6,
            (pine ? 7 : 4) + rand() * 6,
            pine ? 1.8 : 3 + rand() * 3,
            dir - Math.PI / 2,
            0,
            Math.PI * 2,
          )
          g.fill()
        }
      }
    }
    for (let i = 0; i < 13; i++) {
      const a = (i - 6) * 0.41
      twig(256, 285, a, 62 + rand() * 28, 4, false)
    }
    for (let i = 0; i < 12; i++) {
      const side = i % 2 ? -1 : 1
      twig(768, 405 - 26 * i, side * (1 + rand() * 0.7), (12 - i) * 5.8 + 18, 4, true)
    }
    twig(768, 155, 0, 46, 3, true)
  })
  return new T.MeshBasicMaterial({ map, alphaTest: 0.41, side: T.DoubleSide, vertexColors: true })
}

const colors = [
  [0x50692e, 0x668838, 0x83a34a, 0x96ac56], // plane
  [0x3f6e41, 0x568050, 0x719850, 0x8ca951], // linden
  [0x435e2c, 0x6b8440, 0x7a9e43, 0x8bb341], // poplar
  [0x304c40, 0x375a48, 0x466956, 0x557666], // spruce
  [0x795723, 0xa1792c, 0xb2963d, 0xbfa34e], // autumn
]
const bark = [0x756856, 0x685b4e, 0x625b50, 0x716457, 0x635748, 0x615343]

export function plant(wood, crown, p) {
  const { x, y: z, h } = p
  let seed = Math.floor(x * 7919 + z * 3299)
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
  const kind = [0, 0, 0, 1, 1, 1, 2, 3, 3, 4][Math.floor(rand() * 10)]
  const pine = kind === 3,
    tall = kind === 2
  const k = 0.86 + rand() * 0.38,
    base = raised(x, z)
  const root = [x, base - 0.18, z]
  const pivot = [x + rand() * 0.29 - 0.14, base + 2.25 * k, z + rand() * 0.27 - 0.135]
  const top = [
    pivot[0] + rand() * 0.25 - 0.125,
    (pine ? 7.48 : tall ? 8.56 : 5.83) * k,
    pivot[2] + rand() * 0.25 - 0.125,
  ]
  const radius = (kind === 0 ? 0.209 : pine ? 0.145 : 0.17) * k
  const simple = config.quality === 0 || p.kind === 'grove'
  function limb(a, b, r, t, n) {
    const ring = (v, u, j) => [
      v[0] + u * Math.cos((j * 2 * Math.PI) / n),
      v[1],
      v[2] + u * Math.sin((j * 2 * Math.PI) / n),
    ]
    for (let i = 0; i < n; i++)
      wood.quad(ring(a, r, i), ring(b, t, i), ring(b, t, i + 1), ring(a, r, i + 1), bark[i % 6])
  }
  if (base && p.kind !== 'grove') {
    wood.block(x, base, z, 1.04, 0.035, 1.16, 0x706b61, -h)
    wood.block(x, base + 0.019, z, 0.93, 0.029, 1.05, 0x564732, -h)
  }
  if (simple) limb(root, pivot, 1.13 * radius, radius, 5)
  else {
    const knee = [x - 0.037, 0.62, z + 0.051]
    limb(root, knee, 1.49 * radius, 1.05 * radius, 9)
    limb(knee, pivot, 1.05 * radius, radius, 9)
  }
  limb(pivot, top, radius, 0.029, simple ? 4 : 6)
  function spray(c, a, w, l, tint) {
    const u = Math.cos(a) * w,
      v = Math.sin(a) * w,
      dx = Math.sin(a) * w * 0.26,
      dz = -Math.cos(a) * w * 0.26
    const at = (r, t) => [c[0] + r * u + t * dx, c[1] + t * l, c[2] + r * v + t * dz]
    const tone = colors[kind][tint]
    for (const [r, t] of [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, -1],
      [1, 1],
      [-1, 1],
    ])
      crown.vertex(at(r, t), tone, (pine ? 0.5 : 0) + (r > 0 ? 0.498 : 0.002), t > 0 ? 0.998 : 0.002)
  }
  const n = simple ? 6 : pine ? 13 : 11
  const angle = rand() * 6.28
  for (let i = 0; i < n; i++) {
    const t = i / n,
      a = angle + i * 2.39996
    const trunk = pivot.map((v, j) => v + (top[j] - v) * t)
    const spread =
      (pine ? 0.68 * (1 - t) : tall ? 0.59 : 1.57 * Math.sqrt(1 - t)) * (0.78 + 0.4 * rand()) * k
    const b = [
      trunk[0] + Math.cos(a) * spread,
      trunk[1] + (pine ? 0.29 : 1.36) * k,
      trunk[2] + Math.sin(a) * spread,
    ]
    if (!simple && !pine) limb(trunk, b, 0.086 * (1 - t * 0.62), 0.025, 4)
    const w = (pine ? 2.74 - 1.75 * t : tall ? 1.72 : 2.42) * k * (0.81 + rand() * 0.31)
    const l = (pine ? 2 : tall ? 2.85 : 2.03) * k * (0.76 + rand() * 0.37)
    const tone = Math.min(3, Math.floor(t * 2.97 + rand() * 1.31))
    spray(b, a + 0.24, w, l, tone)
    if (!simple) spray(b, a + 1.71, w * 0.88, l * 0.92, tone)
  }
}
