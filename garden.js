import * as T from './three/three.module.min.js'
import { group, box, sign, Batch } from './geometry.js?v=12'
import { person } from './models.js?v=12'
import { blocks, guard, slot } from './estate.js?v=12'

export function garden(scene) {
  const root = group(scene),
    b = new Batch()
  const slab = (...args) => b.block(...args)
  const navy = 0x233343,
    bronze = 0xbd7848,
    white = 0xf5efdd,
    glass = 0x396075
  slab(0, -0.24, 0, 600, 0.35, 600, 0x63804d)
  slab(0, -0.043, 12, 120, 0.08, 24, 0x515563)
  for (let j = -5; j <= 5; j++) {
    slab(j * 5, 0.012, 13, 2.4, 0.02, 0.13, white)
    slab(j * 4, -0.01, 35, 3.9, 0.05, 15, 0x9e9c94)
  }
  for (const side of [-1, 1]) {
    slab(slot.x + side * 1.29, 0.014, slot.y + 0.8, 0.09, 0.025, 4.4, 0xffcf56)
    slab(side * 24, 0.54, 0, 40, 1.08, 0.48, 0xd2bfa5)
    slab(side * 24, 1.85, 0, 40, 0.12, 0.14, navy)
    for (let i = 0; i < 106; i++) slab(side * (4 + i * 0.36), 1.45, 0, 0.065, 0.8, 0.06, navy)
    slab(side * 33, 1, -50, 0.4, 2, 100, 0xe0ccb7)
    for (let i = 0; i < 14; i++)
      b.tree(side * (28 + (i % 2) * 2), -7 - 6.5 * i, 1.1 + (i % 3) * 0.23)
    for (let j = 0; j < 8; j++) {
      const z = -10 - j * 10
      if (j !== 2 && j !== 6) {
        b.tree(side * 8, z, 0.86 + (j % 3) * 0.18)
        slab(side * 6, 0.34, z, 2, 0.67, 5.8, 0x416536)
        slab(side * 4, 1.83, z, 0.13, 3.67, 0.13, navy)
        slab(side * 4, 3.75, z, 0.35, 0.35, 0.35, 0xffe6a6)
        slab(side * 4, 3.99, z, 0.48, 0.1, 0.48, navy)
      }
    }
    for (let i = 0; i < 9; i++)
      slab(
        side * (20 + 13 * i),
        8 + i,
        26 + i * 0.9,
        10,
        16 + i * 2,
        9,
        i % 2 ? 0xb59884 : 0xddd1bf,
      )
  }
  slab(0, 1, -95, 66, 2, 0.42, white)
  // The ends of the paths look out onto the surrounding neighbourhood.
  for (let i = -5; i <= 5; i++) {
    const x = i * 14,
      z = -113 - Math.abs(i % 4) * 6,
      floors = 5 + (((i + 5) * 5) % 7)
    slab(x, floors * 1.5, z, 13, floors * 3, 14, i % 2 ? 0xc8b8a5 : 0x9f8e82)
    for (let f = 0; f < floors; f++)
      for (let n = -2; n <= 2; n++)
        slab(x + n * 2.43, f * 3 + 1.68, z + 7.03, 1.58, 1.73, 0.08, glass)
    b.tree(x * 0.52, -88 + (i % 3) * 2, 1.5 + (i % 2) * 0.32)
  }
  for (const [index, z] of [-24, -62].entries()) {
    slab(3.95, 1.14, z, 0.1, 2.28, 0.1, navy)
    sign(root, index ? 'C BLOK  ‹' : 'A BLOK  ‹', 3.95, 2.08, z + 0.09, 1.8, 0.44, '#18463b')
    sign(root, index ? 'D BLOK  ›' : 'B BLOK  ›', 3.95, 1.59, z + 0.09, 1.8, 0.44, '#18463b')
    for (const side of [-1, 1]) {
      for (const offset of [-0.9, 0.9]) slab(side * 4.18, 0.26, z + offset, 0.55, 0.52, 0.12, navy)
      for (const offset of [-0.21, 0, 0.21])
        slab(side * (4.18 + offset), 0.55, z, 0.18, 0.07, 2.16, bronze)
      slab(side * 4.46, 0.85, z, 0.08, 0.43, 2.16, bronze)
    }
  }
  function path(x, z, w, d) {
    slab(x, -0.031, z, w, 0.06, d, 0xc7bfb2)
    for (let i = 0; i < d; i += 1.5) slab(x, 0.001, z - d / 2 + i, w, 0.004, 0.026, 0x858885)
  }
  path(0, -40, 7.2, 80)
  path(0, -30, 48, 8.9)
  path(0, -68, 48, 8.9)
  for (const [i, t] of blocks.entries()) {
    const x = t.x,
      z = t.y - 8.8
    const trim = [0xaf5538, 0x337574, 0x995243, 0x365977][i]
    slab(x, 37.5, z, 16, 75, 15, 0xe5dacc)
    slab(x, 75.25, z, 16.7, 0.5, 15.7, navy)
    slab(x, 76, z, 7, 2.1, 8, 0xa3978a)
    for (const side of [-1, 1]) {
      slab(x + side * 4.8, 37.6, z + 7.55, 2.1, 75, 0.2, trim)
      slab(x + side * 7.92, 37.5, z, 0.36, 75, 3.7, trim)
      slab(x + side * 1.68, 1.47, z + 7.74, 0.26, 2.94, 0.6, navy)
      slab(x + side * 0.8, 1.35, z + 7.81, 1.53, 2.7, 0.13, glass)
      slab(x + side * 0.15, 1.24, z + 7.9, 0.04, 0.57, 0.09, white)
      for (let j = 0; j < t.floors; j++) {
        const y = 1.52 + j * 3
        for (const u of [3, 6.5]) {
          slab(x + side * u, y, z + 7.55, 1.76, 1.86, 0.18, navy)
          slab(
            x + side * u,
            y,
            z + 7.66,
            1.56,
            1.64,
            0.06,
            (i + j + u * 2) % 6 === 1 ? 0xffd995 : glass,
          )
          slab(x + side * u, y, z + 7.72, 0.055, 1.7, 0.065, white)
          slab(x + side * 8.08, y, z + u - 4, 0.19, 1.8, 1.59, glass)
        }
        if (j > 0) {
          slab(x + side * 0.92, y, z + 7.59, 1.69, 2.32, 0.19, glass)
          slab(x + side * 1.01, y - 1.4, z + 8.15, 2.02, 0.21, 1.49, white)
          slab(x + side * 1.01, y - 0.84, z + 8.86, 2.02, 0.94, 0.08, 0x456273)
          slab(x + side * 1.01, y - 0.33, z + 8.9, 2.02, 0.07, 0.09, navy)
        }
      }
    }
    slab(x, 2.96, z + 8.54, 5, 0.26, 2.35, navy)
    sign(root, t.name + ' BLOK', x, 3.2, z + 9.78, 3, 0.72)
    sign(root, '01  –  25', x + 2.33, 1.45, z + 7.95, 0.95, 0.33)
  }
  // Security booth and raised pedestrian canopy
  for (const side of [-1, 1]) slab(3.8 * side, 2.26, -0.82, 0.62, 4.52, 1, bronze)
  slab(0, 4.45, -0.84, 12.7, 0.48, 3, navy)
  slab(0, 4.18, 0.51, 12.6, 0.06, 0.1, 0xffcb77)
  sign(root, 'VADİ  PARK', 0, 4.41, 0.71, 4.9, 0.92, '#182c37', '#ffe8ae')
  slab(4.87, 1.05, -1.92, 4.7, 2.1, 3.91, 0xd5c8b0)
  slab(4.87, 2.03, -1.92, 4.72, 1.48, 3.95, glass)
  slab(4.87, 3.05, -1.92, 5.11, 0.55, 4.47, navy)
  for (let i = 0; i < 5; i++) slab(2.55 + 1.16 * i, 2, 0.09, 0.08, 1.58, 0.09, white)
  sign(root, 'GÜVENLİK', 4.87, 3.01, 0.36, 2.4, 0.47)
  sign(root, 'P', -4.7, 1.77, 0.46, 0.73, 0.79, '#144884')
  sign(root, 'KURYE', -4.7, 1.06, 0.46, 1.31, 0.43)
  slab(-4.7, 0.98, 0.36, 0.09, 1.96, 0.09, navy)
  slab(-2.7, 0.62, 0.18, 0.43, 1.24, 0.49, 0xf9ab20)
  const boom = group(root, -2.69, 1.1, 0.18)
  for (let i = 0; i < 12; i++)
    box(boom, i % 2 ? white : 0xc73727, 0.21 + 0.42 * i, 0, 0, 0.42, 0.155, 0.13)
  b.build(root, new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide }), true, false)
  const shadowMaterial = new T.MeshBasicMaterial({
    color: 0x131425,
    transparent: true,
    opacity: 0.27,
    depthWrite: false,
  })
  const shadowGeometry = new T.CircleGeometry(0.43, 20)
  function shadow(parent) {
    const disc = new T.Mesh(shadowGeometry, shadowMaterial)
    parent.add(disc)
    disc.rotation.x = -Math.PI / 2
    disc.position.y = 0.017
    return disc
  }
  const selfShadow = shadow(root)
  const officer = person(root, navy)
  shadow(officer.root)
  officer.root.position.set(guard.x, 0, guard.y)
  box(officer.head, navy, 0, 0.158, -0.038, 0.34, 0.11, 0.34)
  box(officer.head, navy, 0, 0.115, -0.169, 0.31, 0.03, 0.23)
  for (const k of [-1, 1]) box(officer.torso, 0xe5db44, k * 0.164, 0.36, -0.125, 0.064, 0.4, 0.057)
  sign(officer.torso, 'ÖZEL GÜVENLİK', 0, 0.23, -0.185, 0.41, 0.089)
  const friends = [0xff5429, 0x673dcc].map((color) => person(root, color, 'walk'))
  for (const m of friends) shadow(m.root)
  function update(s, walker, time) {
    selfShadow.visible = !s.riding
    selfShadow.position.set(s.x, 0.015, s.y)
    const site = s.site,
      f = site.fight
    boom.rotation.z = site.allowed ? 1.48 : 0
    officer.root.rotation.y = Math.atan2(guard.x - s.x, guard.y - s.y)
    officer.stride(time, false)
    officer.torso.rotation.x = 0
    if (f) {
      const recoil = Math.max(0, 1 - (f.time - f.punch) / 340)
      const raised = f.time - f.cover < 620
      officer.torso.rotation.x = 0.43 * recoil
      officer.limbs[0].arm.rotation.x =
        f.next - f.time < 540 ? 0.87 : f.time - f.hit < 330 ? 1.64 : 0
      walker.root.rotation.y = Math.atan2(s.x - guard.x, s.y - guard.y)
      for (const arm of walker.limbs)
        arm.arm.rotation.x = raised
          ? 2.42
          : arm.side === (f.guard % 2 ? 1 : -1)
            ? 1.73 * recoil
            : 0.38
    }
    for (const [i, m] of friends.entries()) {
      m.root.visible = !!site.called
      if (!m.root.visible) continue
      const progress = Math.min(1, site.arrival / 3000),
        k = i ? 1 : -1
      const x = guard.x + k * (1.17 + 2.1 * (1 - progress)),
        y = guard.y + 0.65 + (1 - progress) * 14
      m.root.position.set(x, 0, y)
      m.root.rotation.y = Math.atan2(x - guard.x, y - guard.y)
      m.stride(time, progress < 1)
      if (f) m.limbs[i].arm.rotation.x = 0.85 + 0.82 * Math.sin(0.011 * time + i * 3)
    }
  }
  return { root, update }
}
