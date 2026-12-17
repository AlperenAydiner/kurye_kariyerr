import blocks from './blocks.js?v=9'
import { config } from './settings.js?v=12'
import { height } from './terrain.js?v=12'

export const kerb = 0.17
export const fences = blocks.fences.filter((f) => config.infill || !f[4])
export const islands = blocks.islands
export const paving = blocks
const { xy, faces } = blocks
for (const pt of xy) {
  pt[0] /= 100
  pt[1] /= 100
}

// Use the same centimetre-precision triangles to place feet, shadows and wheels.
const cells = new Map()
function index(a, b, c, i, type, pad) {
  const x0 = Math.floor((Math.min(a[0], b[0], c[0]) - pad) / 8)
  const y0 = Math.floor((Math.min(a[1], b[1], c[1]) - pad) / 8)
  const x1 = Math.floor((Math.max(a[0], b[0], c[0]) + pad) / 8)
  const y1 = Math.floor((Math.max(a[1], b[1], c[1]) + pad) / 8)
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++) {
      const k = x + y * 1000
      if (!cells.has(k)) cells.set(k, { walls: [], floor: [] })
      cells.get(k)[type].push(i)
    }
}
for (let i = 0; i < faces.length; i += 3)
  index(xy[faces[i]], xy[faces[i + 1]], xy[faces[i + 2]], i, 'floor', 0)
for (const [x, y, u, v] of fences)
  index([x, y], [u, v], [x, y], [x, y, u - x, v - y, 1 / ((u - x) ** 2 + (v - y) ** 2)], 'walls', 1.6)
const cell = (x, y) => cells.get(Math.floor(x / 8) + Math.floor(y / 8) * 1000)
export function blockedGap(x, y, r) {
  const walls = cell(x, y)?.walls
  if (walls)
    for (const [a, b, u, v, inv] of walls) {
      const t = Math.max(0, Math.min(1, ((x - a) * u + (y - b) * v) * inv))
      if ((x - a - u * t) ** 2 + (y - b - v * t) ** 2 < (r + 0.115) ** 2) return true
    }
  return false
}
const cross = (x, y, a, b) => (b[0] - a[0]) * (y - a[1]) - (b[1] - a[1]) * (x - a[0])
export function raised(x, y) {
  const tris = cell(x, y)?.floor
  if (tris)
    for (const i of tris) {
      const a = xy[faces[i]],
        b = xy[faces[i + 1]],
        c = xy[faces[i + 2]]
      const j = cross(x, y, a, b),
        k = cross(x, y, b, c),
        l = cross(x, y, c, a)
      if ((j <= 0 && k <= 0 && l <= 0) || (j >= 0 && k >= 0 && l >= 0)) return kerb
    }
  return 0
}
export function floorHeight(x, y) {
  return height(x, y) + raised(x, y)
}
