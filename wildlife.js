import * as T from './three/three.module.min.js'
import { scenery, obstructed, streetObstacle, point, distance, ahead } from './world.js?v=12'
import { height } from './terrain.js?v=12'
import { floorHeight, raised } from './surfaces.js?v=12'
import { config } from './settings.js?v=12'
import { contact } from './contacts.js?v=9'

const rand = (n) => Math.abs(Math.sin(n * 71.153) * 19373) % 1
const coats = [
  [0xc17e46, 0x773f26],
  [0x92897b, 0x393336],
  [0x22252b, 0x171821],
  [0xebe5d9, 0x805e46],
]
export function wildlife(city, shadows) {
  const material = new T.MeshLambertMaterial({ flatShading: true })
  function pool(geo, count) {
    const m = new T.InstancedMesh(geo, material, count)
    m.frustumCulled = false
    m.castShadow = m.receiveShadow = true
    city.add(m)
    return m
  }
  const balls = pool(new T.SphereGeometry(1, 8, 5), 460)
  const tips = pool(new T.ConeGeometry(1, 1, 5), 96)
  const obj = new T.Object3D(),
    color = new T.Color()
  function pose(x, y, z, h, k) {
    const c = Math.cos(h),
      s = Math.sin(h)
    return (u, v, d, w, r, l, tint, tilt = 0, roll = 0, m = balls) => {
      if (m.count >= m.instanceMatrix.count) return
      obj.position.set(x + (c * u - s * d) * k, y + v * k, z + (s * u + c * d) * k)
      obj.rotation.set(tilt, -h, roll, 'YXZ')
      obj.scale.set(w * k, r * k, l * k)
      obj.updateMatrix()
      m.setMatrixAt(m.count, obj.matrix)
      m.setColorAt(m.count++, color.set(tint))
    }
  }
  function cat(p, h, id, t, walking) {
    const k = 1.12 + 0.22 * rand(id),
      part = pose(p.x, floorHeight(p.x, p.y), p.y, h, k)
    const [fur, pattern] = coats[id % 4]
    const bib = id % 3 ? 0xf0e3d6 : fur
    const step = walking ? Math.sin(t * 9) : 0
    const bob = 0.012 * Math.abs(step)
    part(0, 0.251 + bob, 0, 0.108, 0.122, 0.265, fur)
    part(0, 0.26, -0.176, 0.101, 0.137, 0.1, bib)
    part(0, 0.373 + bob, -0.232, 0.118, 0.108, 0.108, fur)
    part(0, 0.339, -0.315, 0.073, 0.05, 0.049, bib)
    part(0, 0.366, -0.362, 0.024, 0.014, 0.013, 0x754846)
    for (let i = -1; i <= 1; i++) part(0, 0.31, 0.014 + i * 0.084, 0.098, 0.071, 0.025, pattern)
    for (const a of [-1, 1]) {
      part(a * 0.075, 0.469 + bob, -0.22, 0.057, 0.128, 0.045, fur, -0.23, -a * 0.21, tips)
      part(a * 0.075, 0.469 + bob, -0.241, 0.031, 0.089, 0.03, 0xb37367, -0.23, -a * 0.21, tips)
      part(a * 0.056, 0.391 + bob, -0.324, 0.021, 0.019, 0.013, 0xb7b850)
      part(a * 0.056, 0.391 + bob, -0.334, 0.009, 0.016, 0.009, 0x1c1c19)
      for (const b of [-1, 1]) {
        const f = step * a * b
        part(a * 0.057, 0.15, b * 0.158 + 0.044 * f, 0.041, 0.146, 0.048, fur, -0.39 * f)
        part(
          a * 0.057,
          0.036 + Math.max(0, f) * 0.041,
          b * 0.158 + 0.082 * f - 0.02,
          0.039,
          0.032,
          0.066,
          bib,
        )
      }
    }
    for (let j = 0; j < 8; j++)
      part(
        (0.06 * Math.sin(t * 2 + j * 0.41) * j) / 7,
        0.273 + j * 0.047,
        0.199 + 0.038 * j - 0.002 * j * j,
        0.026,
        0.043,
        0.03,
        j % 3 === 1 ? pattern : fur,
        0.45,
      )
    shadows.stamp(p.x, p.y, h, 0.139, 0.113)
  }
  function pigeon(p, h, y, t, fly, scale) {
    const part = pose(p.x, y, p.y, h, scale)
    part(0, 0.145, 0, 0.085, 0.094, 0.16, 0x777e8a, -0.33)
    part(0, 0.223, -0.089, 0.057, 0.089, 0.065, 0x365c5a, -0.37)
    part(0, 0.291, -0.115, 0.061, 0.062, 0.067, 0x49505f)
    part(0, 0.288, -0.181, 0.023, 0.023, 0.045, 0xb69474)
    part(0, 0.13, 0.175, 0.069, 0.019, 0.117, 0x333947)
    for (const s of [-1, 1]) {
      part(0.045 * s, 0.3, -0.15, 0.011, 0.011, 0.013, 0xd99b46)
      if (fly) {
        const f = Math.sin(t * 17) * 0.93
        part(
          0.161 * s * Math.cos(f),
          0.178 + 0.161 * Math.sin(f),
          0.03,
          0.198,
          0.025,
          0.11,
          0x89929e,
          0,
          f * s,
        )
        part(
          0.322 * s * Math.cos(f),
          0.178 + 0.322 * Math.sin(f),
          0.083,
          0.157,
          0.018,
          0.086,
          0x424552,
          0,
          f * s,
        )
      } else {
        part(s * 0.062, 0.154, 0.035, 0.04, 0.086, 0.132, 0x636978, -0.27)
        part(s * 0.04, 0.048, 0, 0.012, 0.05, 0.015, 0xa15a48)
        part(s * 0.04, 0.014, -0.026, 0.016, 0.012, 0.052, 0xa15a48)
      }
    }
    if (!fly) shadows.stamp(p.x, p.y, h, 0.071, 0.056)
  }
  const spots = []
  for (const p of scenery) {
    if (!['pole', 'lamp', 'arc', 'cabinet', 'tree'].includes(p.kind)) continue
    const id = Math.abs(Math.floor(p.x * 23 + p.y * 37))
    const h = p.h + Math.PI / 2
    const q = ahead(p, h, 1.64)
    if (!raised(q.x, q.y) || obstructed(q.x, q.y, 0.51) || streetObstacle(q.x, q.y, 0.29)) continue
    spots.push({ ...q, h, id, cat: id % 3 !== 1 })
  }
  let list = [],
    last = null,
    centre = null
  return (s, time) => {
    const t = time * 0.001
    balls.count = tips.count = 0
    if (!last || distance(last, s) > 5) {
      last = point(s.x, s.y)
      if (!centre || distance(centre, s) > 120) centre = { ...last }
      list = spots.filter((p) => distance(s, p) < 51).sort((a, b) => distance(a, s) - distance(b, s))
    }
    let cats = 0,
      flocks = 0
    for (const a of list) {
      const { id, h } = a
      if (a.cat) {
        if (cats >= (config.quality ? 5 : 3) || distance(s, a) > 33) continue
        const walk = Math.sin(t * 0.64 + id)
        const p = ahead(a, h, 0.92 * walk)
        if (
          obstructed(p.x, p.y, 0.29) ||
          streetObstacle(p.x, p.y, 0.17) ||
          contact(p.x, p.y, 0.25) ||
          !raised(p.x, p.y)
        )
          continue
        const gap = distance(s, p)
        if (gap < 1.9) {
          const escape = ahead(p, h + (Math.cos(t * 0.64 + id) > 0 ? 0 : Math.PI), 1.9 - gap)
          if (
            !obstructed(escape.x, escape.y, 0.28) &&
            raised(escape.x, escape.y) &&
            !streetObstacle(escape.x, escape.y, 0.18)
          )
            Object.assign(p, escape)
        }
        cat(p, Math.cos(t * 0.64 + id) > 0 ? h : h + Math.PI, id, t, Math.abs(walk) < 0.9)
        cats++
      } else if (flocks < 3) {
        if (distance(a, s) < 4 && (!a.start || t - a.start > 10)) a.start = t
        const u = a.start ? t - a.start : 0
        if (u >= 2.8 && u < 10) continue
        for (let j = 0; j < 3; j++) {
          const fly = u > 0 && u < 2.8
          const p = ahead(a, h, j * 0.46 + (fly ? u * 3 : 0))
          const rise = fly ? u * 3.6 : 0
          pigeon(p, fly ? h : id + j * 2, floorHeight(p.x, p.y) + rise, t + j, fly, 1.12)
        }
        flocks++
      }
    }
    // Small flocks circle the district above the roofs.
    const shift = 1 - Math.exp(-Math.min(0.1, (time - (centre.last || time)) * 0.001) * 1.8)
    centre.last = time
    centre.x += (s.x - centre.x) * shift
    centre.y += (s.y - centre.y) * shift
    for (let i = 0; i < 6; i++) {
      const h = t * 0.24 + i * 0.047
      const p = ahead(point(0, 0), h, 26 + 3 * Math.sin(i * 7))

      p.x += centre.x
      p.y += centre.y
      pigeon(p, h + Math.PI / 2, height(centre.x, centre.y) + 22 + i * 0.4, t + i * 1.21, true, 1.47)
    }
    for (const m of [balls, tips]) {
      m.visible = m.count > 0
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  }
}
