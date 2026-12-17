import { apartments, bankElevation } from './frontage.js?v=9'
import data from './ankara.js?v=3'
import { config } from './settings.js?v=12'
import { frame } from './streets.js?v=12'

// Index all driveable street segments. Check the facade normal against the
// closest point so courtyard walls keep their cheaper finish.
const axis = new Map()
for (const [name, , mode, line] of data.roads) {
  if (mode === 2) continue
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      [u, v] = line[i],
      dx = u - x,
      dz = v - z,
      sq = dx * dx + dz * dz
    if (!sq) continue
    const reach = name.includes('Aşkabat') ? 35 : 22
    const seg = { x, z, dx, dz, sq, reach }
    for (
      let a = Math.floor((Math.min(x, u) - reach) / 32);
      a <= Math.floor((Math.max(x, u) + reach) / 32);
      a++
    )
      for (
        let b = Math.floor((Math.min(z, v) - reach) / 32);
        b <= Math.floor((Math.max(z, v) + reach) / 32);
        b++
      ) {
        const k = a + b * 1000
        if (!axis.has(k)) axis.set(k, [])
        axis.get(k).push(seg)
      }
  }
}
const shops = new Set([...data.fronts, ...data.shops].map((f) => f[2] * 1000 + f[3]))
const palette = [
  [0xf0e7d1, 0x47494a, 0xb78e54],
  [0xf7f1e0, 0x323f44, 0x944f32],
  [0xcebaa1, 0x574333, 0x694939],
  [0xe2dfd7, 0x495263, 0x394b5c],
  [0xf7f2e7, 0x443b32, 0xca9348],
  [0xe4ded4, 0x4c4745, 0x797466],
]
// Use the surveyed street centerline and the outward face of each footprint.
function alongAvenue(x, z, nx, nz) {
  return axis.get(Math.floor(x / 32) + Math.floor(z / 32) * 1000)?.some((a) => {
    const t = Math.max(0, Math.min(1, ((x - a.x) * a.dx + (z - a.z) * a.dz) / a.sq))
    const u = a.x + a.dx * t - x,
      v = a.z + a.dz * t - z
    return u * u + v * v < a.reach * a.reach && nx * u + nz * v > 0.7 * Math.hypot(u, v)
  })
}

export function streetWall(batch, glass, id, j, x, z, dx, dz, len, floors) {
  if (id === 1336) {
    bankElevation(batch, glass, frame(batch, x, z, Math.atan2(dz, -dx)), j, len, floors * 3.2)
    return true
  }
  if (len < 4 || len > 55 || floors < 2) return false
  const shop = (id === 934 && j === 4) || shops.has(id * 1000 + j)
  const avenue = alongAvenue(x, z, dz / len, -dx / len)
  if (!avenue && (!shop || config.quality === 0)) return false
  const angle = Math.atan2(dz, -dx)
  const { block, face } = frame(batch, x, z, angle)
  const quad = (u, y, d, w, h, color) => batch.quad(...face(u, y, d, w, h), color)
  const pane = (u, y, d, w, h, tint) => glass.quad(...face(u, y, d, w, h), tint)
  const old = apartments[id]
  const [plaster, trim, accent] = old ? [old[0], 0x887f73, old[1]] : palette[id % palette.length]
  const high = floors * 3.2
  const modern = !old && (id + j) % 4 === 1
  const n = Math.max(1, Math.round(len / (modern ? 4.1 : 3.24)))
  const step = len / n
  const metal = 0x32373a
  const rim = modern ? metal : 0xf3efe7
  const detail = !!old || config.quality >= 1
  quad(0, high * 0.5 - 0.1, 0, len, high + 0.2, plaster)
  quad(0, 1.54, 0.012, len, 3.22, shop ? trim : 0xb3a99a)
  block(0, high + 0.15, 0.17, len + 0.38, 0.37, 0.84, trim)
  block(0, high - 0.12, 0.26, len + 0.31, 0.12, 0.68, plaster)
  for (let level = 0; level < floors; level++) {
    const y = level * 3.2
    if (level > 0) {
      block(
        0,
        y + 0.1,
        0.09,
        len + 0.07,
        old ? 0.105 : modern ? 0.42 : 0.23,
        0.34,
        old ? plaster : accent,
      )
      quad(0, y - 0.083, 0.028, len, 0.15, trim)
    }
    if (level === 0 && shop) continue
    for (let i = 0; i < n; i++) {
      const u = -len / 2 + (i + 0.5) * step
      const balcony = detail && !modern && level > 0 && n > 2 && i === (id % 2 ? n - 1 : 0)
      if (old) {
        quad(u, y + 1.6, 0.024, step * 0.81, 3.18, accent)
        if (id === 613) {
          for (let k = 0; k < 19; k++)
            quad(
              u,
              y + 0.083 + k * 0.167,
              0.026,
              step * 0.78,
              0.132,
              [0xb1a796, 0xafa190, 0xb8b2a2][(i + k) % 3],
            )
        }
      }
      const w = step * (modern ? 0.93 : balcony ? 0.78 : 0.68)
      const h = modern ? 2.47 : balcony ? 2.5 : old ? 1.88 : 1.67
      const center = y + 2.79 - h * 0.5
      // Deep reveals, lighter inner frames, and a dark recess behind the glass.
      quad(u, center, 0.034, w + 0.22, h + 0.22, trim)
      quad(u, center, 0.053, w + 0.12, h + 0.13, rim)
      const paneStart = glass.uv.length
      pane(
        u,
        center,
        0.074,
        w,
        h,
        modern ? 0x27455b : [0x324354, 0x1c2934, 0x3c5058, 0x253444][(i + id + level) % 4],
      )
      // Stable window identities keep the same rooms lit across tile reloads.
      const room = Math.abs(Math.sin(id * 89 + level * 29 + i * 11 + j * 17) * 438.21) % 1
      if (room > 0.65)
        for (let k = paneStart; k < glass.uv.length; k += 2) glass.uv[k] += room > 0.94 ? 4 : 2
      quad(u + w * 0.1, center, 0.092, 0.062, h, rim)
      if (modern || step > 3.6) quad(u, center + h * 0.26, 0.096, w, 0.048, rim)
      if (detail && config.quality >= 2) {
        block(u, center - h / 2 - 0.074, 0.119, w + 0.28, 0.095, 0.29, rim)
        if ((id + level + i) % 4 === 1 && !modern) {
          const drop = h * 0.26
          quad(u, center + h * 0.5 - drop / 2, 0.089, w, drop, 0xb3b1a2)
          for (let l = 1; l < 4; l++)
            quad(u, center + h / 2 - (drop * l) / 4, 0.091, w, 0.018, 0x74746e)
        }
      }
      if (old) {
        quad(u - w * 0.25, center, 0.089, 0.061, h, rim)
        quad(u, center + 0.51, 0.104, w, 0.063, rim)
        if (id === 613 && i === 0 && level > 0) {
          block(u, y + 0.1, 0.81, step, 0.19, 1.75, plaster)
          pane(u, y + 1.49, 1.608, step - 0.08, 2.74, 0x637e86)
          for (let k = -2; k <= 2; k++)
            block(u + k * step * 0.24, y + 1.55, 1.645, 0.045, 2.84, 0.061, 0xe2dfd8)
          block(u, y + 1.05, 1.649, step, 0.089, 0.072, rim)
        }
      }
      if (balcony && !(id === 613 && i === 0)) {
        block(u, y + 0.16, 0.55, step, 0.21, 1.25, plaster)
        block(u, y + 0.8, 1.12, step, 0.94, 0.055, 0x3f4b52)
        if (old) block(u, y + 0.75, 1.164, step - 0.03, 0.87, 0.102, accent)
        else pane(u, y + 0.8, 1.159, step - 0.09, 0.81, 0x4b6873)
        for (const k of [-1, 1]) {
          block(u + k * (step / 2 - 0.04), y + 0.79, 0.58, 0.068, 1.03, 1.16, trim)
          block(u + k * step * 0.24, y + 0.8, 1.18, 0.039, 1, 0.048, metal)
        }
        block(u, y + 1.32, 1.14, step, 0.062, 0.13, metal)
        if (config.quality >= 2 && (id + level) % 2) {
          block(u, y + 1.39, 1.18, 0.89, 0.18, 0.2, 0x8b432d)
          for (let k = -2; k < 3; k++)
            block(
              u + 0.16 * k,
              y + 1.51,
              1.18,
              0.18,
              0.16 + (k % 2) * 0.09,
              0.18,
              k % 2 ? 0x516c35 : 0x70854a,
            )
        }
      }
    }
  }
  if (len > 8 && detail) {
    for (const k of [-1, 1])
      block(k * (len * 0.5 - 0.12), high / 2 + 1.6, 0.069, 0.24, high - 3.2, 0.19, trim)
    if (modern)
      for (let i = 1; i < n; i++)
        block(-len / 2 + step * i, high / 2 + 1.65, 0.14, 0.125, high - 3.3, 0.3, metal)
  }
  return true
}
