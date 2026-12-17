import * as T from './three/three.module.min.js'
import { config } from './settings.js?v=12'

const coats = [0x35485c, 0x843931, 0x2e6055, 0xc1a785, 0xf4e2d0, 0xc68f23, 0x182235, 0x753449]
const hair = [0x241b19, 0x583629, 0x392824, 0x241d1b, 0x726453, 0xa58253]
const skins = [0xe2ac88, 0xc98b65, 0xa87252, 0xefbc91, 0xd39771]
const dark = 0x251f23
// The sidewalk and the incident use the same seeded clothes, proportions and face.
// Reuse one instance buffer for all joints, with lower detail at a distance.
export function walkers(parent, capacity = 48) {
  const low = config.quality === 0 && capacity > 1
  const shape = new T.SphereGeometry(1, low ? 7 : 10, low ? 5 : 8)
  const people = new T.InstancedMesh(shape, new T.MeshLambertMaterial(), capacity * 60)
  people.frustumCulled = false
  people.castShadow = people.receiveShadow = true
  parent.add(people)
  const root = new T.Object3D(),
    temp = new T.Object3D(),
    matrix = new T.Matrix4()
  const color = new T.Color()
  function draw(seed, x, ground, z, a, time, close, fall = 0, limb = null) {
    const k = 0.91 + ((seed * 41) % 17) / 100
    const width = 0.93 + ((seed * 23) % 16) / 100
    const phase = time * (0.0053 + (seed % 5) * 0.00037) + seed
    const step = Math.sin(phase) * (1 - fall)
    const bounce = Math.abs(step) * 0.033
    const jacket = coats[seed % coats.length],
      pants = seed % 3 ? 0x283246 : 0x57514c
    const skin = skins[seed % skins.length],
      style = hair[seed % hair.length]
    const long = seed % 3 === 0,
      bag = seed % 4 === 0
    const white = 0xe5dfd4
    root.position.set(x, ground + 0.18 * fall, z - fall * 0.89 * k)
    root.rotation.set((fall * Math.PI) / 2, -a, 0, 'YXZ')
    root.scale.set(k * width, k, k)
    root.updateMatrix()
    function part(u, v, w, rx, ry, rz, col, tilt = 0, roll = 0) {
      temp.position.set(u, v, w)
      temp.rotation.set(tilt, 0, roll)
      temp.scale.set(rx, ry, rz)
      temp.updateMatrix()
      people.setMatrixAt(people.count, matrix.multiplyMatrices(root.matrix, temp.matrix))
      people.setColorAt(people.count++, color.set(col))
    }
    // Each segment is joined at its two end points in the sagittal plane.
    function bone(u, y, z, Y, Z, r, col) {
      part(
        u,
        (y + Y) / 2,
        (z + Z) / 2,
        r,
        Math.hypot(Y - y, Z - z) / 2 + r * 0.57,
        r * 1.07,
        col,
        Math.atan2(z - Z, y - Y),
      )
    }
    const hip = 0.865 + bounce
    const neck = hip + 0.6
    const face = neck + 0.145
    part(0, hip + 0.274, 0, 0.218, 0.33, 0.145, jacket)
    part(0, hip + 0.04, 0, 0.206, 0.138, 0.148, pants)
    part(0, hip + 0.46, -0.008, 0.254, 0.119, 0.131, jacket)
    part(0, neck, 0, 0.071, 0.106, 0.077, skin)
    part(0, face, -0.022, 0.114, 0.156, 0.121, skin)
    part(0, face + 0.086, -0.005, 0.127, 0.099, 0.136, style)
    part(0, face + 0.011, 0.056, 0.124, long ? 0.213 : 0.107, 0.085, style)
    if (long) part(0, face - 0.12, 0.113, 0.148, 0.183, 0.077, style, -0.25)
    if (bag) part(0, hip + 0.32, 0.166, 0.179, 0.223, 0.093, 0x393432)
    if (close) {
      part(0, face - 0.02, -0.143, 0.019, 0.036, 0.023, skin)
      part(0, face - 0.073, -0.129, 0.036, 0.007, 0.006, 0x874e42)
      part(0, hip + 0.08, 0, 0.22, 0.081, 0.15, jacket)
      part(0, hip + 0.29, -0.147, 0.007, 0.23, 0.005, 0x737277)
      for (const side of [-1, 1]) {
        part(side * 0.112, face - 0.018, -0.016, 0.017, 0.032, 0.023, skin)
        part(side * 0.045, face + 0.006, -0.136, 0.019, 0.01, 0.008, white)
        part(side * 0.045, face + 0.006, -0.142, 0.009, 0.01, 0.006, dark)
        part(side * 0.046, face + 0.034, -0.136, 0.026, 0.006, 0.007, style)
        part(side * 0.06, neck - 0.04, -0.088, 0.064, 0.039, 0.041, jacket, 0, -side * 0.51)
        if (bag) part(side * 0.15, hip + 0.4, -0.102, 0.021, 0.169, 0.023, 0x393432)
        if (seed % 5 === 1) part(side * 0.053, face + 0.01, -0.147, 0.049, 0.032, 0.01, 0x272635)
      }
    }
    for (const side of [-1, 1]) {
      const f = step * side
      const bend = Math.max(0, Math.cos(phase) * side) * (1 - fall)
      // Stylised separation is confined to the severe-injury animation.
      const split = side === 1 ? fall ** 2 : 0
      const dx = limb === 'leg' ? split * 0.62 : 0
      const ax = limb === 'arm' ? split * 0.65 : 0
      const leg = side * (0.105 + fall * 0.053) + dx
      const knee = hip - 0.396 + 0.031 * f * f
      const ankle = 0.086 + bend * 0.123
      const kz = 0.145 * f - 0.1 * bend - 0.042 * fall
      const az = 0.282 * f + 0.093 * bend
      bone(leg, hip, 0, knee, kz, 0.102, pants)
      bone(leg, knee, kz, ankle, az, 0.078, pants)
      part(leg, ankle - 0.005, az - 0.044, 0.087, 0.072, 0.147, dark)
      if (close) part(leg, ankle - 0.051, az - 0.044, 0.089, 0.029, 0.15, seed % 2 ? white : dark)
      const arm = side * (0.233 + fall * 0.085) + ax
      const elbow = hip + 0.187
      const ez = -f * 0.102 + 0.036
      const hz = -f * 0.204 - 0.079
      bone(arm, hip + 0.464, 0, elbow, ez, 0.078, jacket)
      bone(arm, elbow, ez, hip - 0.054, hz, 0.06, seed % 6 === 2 ? skin : jacket)
      part(arm, hip - 0.099, hz - 0.016, 0.052, 0.084, 0.055, skin)
    }
  }
  return {
    draw,
    begin() {
      people.count = 0
    },
    finish() {
      people.visible = !!people.count
      people.instanceMatrix.needsUpdate = true
      if (people.instanceColor) people.instanceColor.needsUpdate = true
    },
  }
}
