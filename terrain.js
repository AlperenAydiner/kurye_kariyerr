import land from './relief.js?v=4'
import { config } from './settings.js?v=12'
// Bilinear interpolation of the smoothed 40 m grid. Work relative to 880 m.
export function height(x, z) {
  if (!config.hills) return 0
  const u = Math.min(74.99999, Math.max(0, (x + 500) / 40))
  const v = Math.min(76.99999, Math.max(0, (z + 1300) / 40))
  const i = Math.floor(u),
    j = Math.floor(v),
    a = land.grid[j],
    b = land.grid[j + 1]
  const t = u - i,
    f = v - j
  return ((a[i] * (1 - t) + a[i + 1] * t) * (1 - f) + (b[i] * (1 - t) + b[i + 1] * t) * f) * 0.1 - 880
}
export function grade(x, z, h) {
  const dx = Math.sin(h) * 2,
    dz = -Math.cos(h) * 2
  return (height(x + dx, z + dz) - height(x - dx, z - dz)) / 4
}
export function bend(geometry) {
  const attr = geometry.attributes.position
  for (let i = 0; i < attr.count; i++) attr.setY(i, attr.getY(i) + height(attr.getX(i), attr.getZ(i)))
  geometry.computeVertexNormals()
  geometry.computeBoundingSphere()
}
