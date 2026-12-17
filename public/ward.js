import * as T from './three/three.module.min.js'
import { Batch, box, group, sign } from './geometry.js?v=12'
import { crew, inmateAt, bunks, tables, wardStart } from './crew.js?v=13'
import { companyCast } from './cast.js?v=13'

export function ward() {
  const scene = new T.Scene()
  scene.background = new T.Color(0x8298a2)
  const fill = new T.HemisphereLight(0xf7fbff, 0x84989e, 1.96)
  const key = new T.DirectionalLight(0xffefd7, 1.64)
  key.position.set(4, 8, -3)
  scene.add(fill, key)
  const batch = new Batch()
  const slab = (...a) => batch.block(...a)
  const enamel = 0x3a696d,
    plaster = 0xd3d7d0,
    metal = 0x263c47,
    linen = 0xe0e4d8,
    oak = 0x976648
  slab(0, -0.07, 0, 14, 0.14, 16, 0x65757c)
  slab(0, 4.37, 0, 14, 0.14, 16, 0xb6c1bd)
  for (let j = -7; j <= 7; j++) slab(j, 0.002, 0, 0.015, 0.004, 16, 0x465862)
  for (let i = -7; i <= 7; i++) slab(0, 0.002, i, 14, 0.004, 0.015, 0x465862)
  const glow = new T.MeshBasicMaterial({ color: 0xfffcde })
  const glass = new T.MeshBasicMaterial({ color: 0xc1e4f9 })
  for (const k of [-1, 1]) {
    for (const [y, h, c] of [
      [2.9, 2.8, plaster],
      [0.75, 1.5, enamel],
      [1.48, 0.08, metal],
      [0.07, 0.14, metal],
    ]) {
      slab(k * 7, y, 0, 0.19, h, 16, c)
      slab(0, y, k * 8, 14, h, 0.2, c)
    }
    for (const z of bunks) {
      const x = k * 6.05
      for (const y of [0.39, 1.84]) {
        slab(x, y, z, 1.27, 0.13, 2.44, metal)
        slab(x, y + 0.14, z, 1.23, 0.18, 2.4, linen)
        slab(x, y + 0.26, z + 0.36, 1.23, 0.09, 1.69, k === 1 ? 0x345576 : 0x547072)
        slab(x, y + 0.32, z - 0.88, 0.9, 0.2, 0.39, 0xf4eedc)
        slab(x, y + 0.32, z + 1.17, 1.26, 0.07, 0.07, metal)
      }
      for (const i of [-1, 1])
        for (const j of [-1, 1]) slab(x + i * 0.61, 1.26, z + j * 1.19, 0.075, 2.52, 0.075, metal)
      for (let n = 0; n < 5; n++)
        slab(x - k * 0.648, 0.37 + n * 0.34, z + 0.93, 0.08, 0.052, 0.5, metal)
      slab(x - k * 0.64, 1.16, z + 0.68, 0.062, 2.32, 0.06, metal)
      slab(x, 2.43, z - 1.2, 1.24, 0.06, 0.08, metal)
      slab(k * 6.88, 3.33, z, 0.12, 1.23, 3.14, metal)
      box(scene, glass, k * 6.8, 3.33, z, 0.035, 1.06, 2.93)
      for (let j = -5; j <= 5; j++) slab(k * 6.74, 3.33, z + j * 0.268, 0.05, 1.08, 0.04, metal)
      slab(k * 6.74, 3.33, z, 0.05, 0.048, 3, metal)
      slab(k * 2.32, 4.19, z, 0.55, 0.2, 2.65, metal)
      box(scene, glow, k * 2.32, 4.06, z, 0.47, 0.086, 2.47)
    }
    for (let j = 0; j < 4; j++) {
      const x = k * (4.29 + 0.66 * j)
      slab(x, 1.02, 7.48, 0.65, 2.04, 0.77, 0x637986)
      slab(x - 0.19, 1, 7.07, 0.057, 0.25, 0.06, metal)
      for (let d = 0; d < 4; d++) slab(x, 1.86 - d * 0.075, 7.07, 0.39, 0.034, 0.026, metal)
    }
    slab(k * 3.79, 2.34, -7.82, 2.67, 1.53, 0.07, metal)
    box(scene, glass, k * 3.79, 2.34, -7.75, 2.48, 1.38, 0.04)
    for (let j = -4; j <= 4; j++) slab(k * 3.79 + j * 0.27, 2.34, -7.69, 0.044, 1.42, 0.05, metal)
    slab(k * 3.79, 2.34, -7.685, 2.54, 0.047, 0.045, metal)
    slab(k * 1.48, 1.49, -7.69, 1.18, 2.98, 0.19, 0x42515c)
    for (let j = 0; j < 3; j++) slab(k * 1.56, 1.19 + j * 0.4, -7.56, 0.76, 0.035, 0.02, 0x1d333b)
  }
  for (const x of tables) {
    slab(x, 0.82, 0, 1.94, 0.11, 1.66, oak)
    for (const k of [-1, 1]) {
      slab(x, 0.43, 1.54 * k, 1.92, 0.12, 0.43, oak)
      for (const j of [-1, 1]) {
        slab(x + 0.74 * j, 0.23, 1.54 * k, 0.12, 0.46, 0.35, metal)
        slab(x + 0.78 * j, 0.4, 0.62 * k, 0.13, 0.8, 0.13, metal)
      }
      slab(x + 0.42 * k, 0.97, k * 0.57, 0.12, 0.2, 0.12, 0xbae3ef)
    }
    for (let i = -4; i < 4; i++)
      for (let j = -4; j < 4; j++)
        slab(x + i * 0.084, 0.884, j * 0.084, 0.084, 0.012, 0.084, (i + j) % 2 ? 0x28221f : linen)
  }
  const door = group(scene, 0, 0, -7.58)
  slab(0, 1.55, -7.845, 1.95, 3.1, 0.06, 0x131d26)
  for (let i = -5; i <= 5; i++) box(door, metal, i * 0.167, 1.47, 0, 0.049, 2.94, 0.063)
  for (const h of [0.07, 0.98, 2.1, 2.91]) box(door, metal, 0, h, 0, 1.88, 0.12, 0.09)
  sign(scene, 'B-12   /   KOĞUŞ', 0, 3.38, -7.49, 2.53, 0.57)
  sign(scene, 'B-12', 0, 2.49, 7.83, 1.67, 0.51).rotation.y = Math.PI
  batch.build(
    scene,
    new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide }),
    false,
    false,
  )
  const cast = companyCast(scene)
  let opened = null
  function update(c, camera, yaw, pitch, time) {
    const release = c.phase === 'release'
    const t = c.wardMs || 0
    if (!release) opened = null
    else opened ??= time
    door.position.x = release ? Math.min(1.9, (time - opened) * 0.0018) : 0
    camera.fov = camera.aspect < 1 ? 95 : 68
    camera.position.set(
      release ? 0 : (c.x ?? wardStart.x),
      1.64,
      release ? -3.8 : (c.z ?? wardStart.z),
    )
    camera.rotation.set(-0.08 - pitch, -yaw, 0, 'YXZ')
    camera.updateProjectionMatrix()
    const forward = camera.getWorldDirection(new T.Vector3())
    let talk = null,
      best = -1
    cast.actors.forEach((a, i) => {
      const p = inmateAt(i, c.pacing?.[i] ?? t)
      a.root.position.set(p.x, p.seated ? -0.36 : 0, p.z)
      a.root.rotation.y = -p.heading
      a.stride(
        (c.pacing?.[i] ?? t) + i * 124,
        p.walking && Math.hypot(p.x - camera.position.x, p.z - camera.position.z) > 0.64,
      )
      if (p.seated) {
        a.torso.position.y = 0.88
        a.torso.rotation.x = -0.13
        for (const l of a.limbs) {
          l.leg.rotation.x = 1.52
          l.shin.rotation.x = -1.51
          l.arm.rotation.x = 0.35
          l.forearm.rotation.x = 1.17 + 0.17 * Math.sin(i + t * 0.002)
        }
      }
      a.head.rotation.y = 0.26 * Math.sin(i + t * 0.0019)
      const x = p.x - camera.position.x,
        z = p.z - camera.position.z
      const dist = Math.hypot(x, z),
        cos = (x * forward.x + z * forward.z) / dist
      const score = cos - 0.06 * dist
      if (!release && dist < 5.6 && dist > 1 && cos > 0.78 && score > best) {
        talk = [a.head, crew[i].name, crew[i].line]
        best = score
      }
    })
    cast.sync()
    return talk
  }
  return { scene, update }
}
