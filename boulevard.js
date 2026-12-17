import * as T from './three/three.module.min.js'
import { Batch, texture } from './geometry.js?v=12'
import { config } from './settings.js?v=12'
import data from './ankara.js?v=3'

// Surveyed northbound section. Offset is positive to the rider's right.
const spine = data.roads.find(
  ([name, , , line]) => name.includes('Aşkabat') && line.some(([x, z]) => z === 642.33),
)[3]
export function avenuePoint(z, offset = 0) {
  const i = spine.findIndex((p, i) => i > 0 && p[1] <= z)
  const [u, v] = spine[i - 1],
    [a, b] = spine[i]
  const h = Math.atan2(a - u, v - b)
  return [u + ((a - u) * (z - v)) / (b - v) + offset * Math.cos(h), z + offset * Math.sin(h), h]
}

export function avenueLamp(batch, x, z, h) {
  // A curving tapered mast, swept towards the carriageway.
  const at = (t, a) => {
    const radius = 0.085 - 0.047 * t
    const side = Math.cos(a) * radius,
      d = 2.32 * t * t * t + Math.sin(a) * radius
    return [
      x + Math.cos(h) * side + Math.sin(h) * d,
      7.7 * t - 0.75 * t ** 6,
      z + Math.sin(h) * side - Math.cos(h) * d,
    ]
  }
  const quality = config.quality > 0 ? 10 : 5
  for (let j = 0; j < quality; j++)
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI * i) / 3,
        b = (Math.PI * (i + 1)) / 3,
        t = j / quality,
        r = (j + 1) / quality
      batch.quad(at(t, a), at(t, b), at(r, b), at(r, a), 0xd2d2d1)
    }
  batch.block(x, 0.47, z, 0.214, 0.94, 0.214, 0x999da2, -h)
  for (const [y, c] of [
    [6.99, 0x757d82],
    [6.922, 0xfffae1],
  ])
    batch.block(x + Math.sin(h) * 2.58, y, z - Math.cos(h) * 2.58, 0.209, 0.079, 0.735, c, -h)
}

function flagMap() {
  return texture(192, 128, (g) => {
    g.fillStyle = '#ca182c'
    g.fillRect(0, 0, 192, 128)
    for (const [x, r, c] of [
      [69, 32, '#fff'],
      [77, 26, '#ca182c'],
    ]) {
      g.beginPath()
      g.arc(x, 64, r, 0, Math.PI * 2)
      g.fillStyle = c
      g.fill()
    }
    g.fillStyle = 'white'
    g.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5,
        r = i % 2 ? 6.7 : 16
      g.lineTo(109 + Math.cos(a) * r, 64 + Math.sin(a) * r)
    }
    g.fill()
  })
}

export function decorations(city, mat) {
  const flags = new Batch(),
    cables = new Batch()
  for (const [z, slant] of [
    [630, 5],
    [614, -2],
    [596, 3],
    [573, -3],
    [546, 4],
  ]) {
    const position = (t, y = 0, wind = 0) => {
      const [x, v, h] = avenuePoint(z + (t - 0.5) * slant, (t - 0.5) * 19.6)
      return [x - Math.sin(h) * wind, 8.65 - 2.35 * Math.sin(t * Math.PI) + y, v + Math.cos(h) * wind]
    }
    for (const end of [0, 1]) {
      const [x, y, z] = position(end)
      cables.block(x, y / 2, z, 0.079, y + 0.21, 0.079, 0x5a5b60)
    }
    for (let i = 0; i < 28; i++) {
      const a = i / 28,
        b = (i + 1) / 28
      cables.quad(position(a), position(a, -0.032), position(b, -0.032), position(b), 0x393435)
      const l = a + 0.002,
        r = b - 0.002,
        f = 0.13 + 0.09 * Math.sin(i * 3 + z)
      // Rotate UVs so the flag hangs vertically from its short edge.
      flags.quad(
        position(l),
        position(l, -0.91, f),
        position(r, -0.91, f + 0.065),
        position(r),
        0xffffff,
      )
    }
  }
  const [x, z, h] = avenuePoint(656, 7.84)
  for (let i = 0; i < 3; i++) {
    const px = x + Math.sin(h) * i * 1.18,
      pz = z - Math.cos(h) * i * 1.18
    cables.block(px, 3.13, pz, 0.061, 6.3, 0.061, 0xe6e4de)
    const flag = [
      [px, 6.21, pz],
      [px - 0.42, 6.05, pz - 1.11],
      [px - 0.42, 5.21, pz - 1.11],
      [px, 5.37, pz],
    ]
    if (i === 1) flags.quad(...flag.reverse(), 0xffffff)
    else cables.quad(...flag, i ? 0xe7a42d : 0xfaf4e2)
  }
  // Enamel parking signs face the approaching traffic.
  for (const pos of [637, 704, 585]) {
    const [u, v, h] = avenuePoint(pos, 4.58)
    const panel = (x, y, z, w, t, c) =>
      cables.block(
        u + Math.cos(h) * x - Math.sin(h) * z,
        y,
        v + Math.sin(h) * x + Math.cos(h) * z,
        w,
        t,
        0.04,
        c,
        -h,
      )
    panel(0, 1.38, 0, 0.062, 2.76, 0x65696c)
    panel(0, 2.47, 0.038, 0.58, 0.687, 0xe8e8e5)
    panel(0, 2.47, 0.05, 0.526, 0.63, 0x215aac)
    for (const [x, y, w, t] of [
      [-0.085, 2.47, 0.071, 0.414],
      [0, 2.646, 0.195, 0.065],
      [0, 2.46, 0.191, 0.065],
      [0.089, 2.55, 0.07, 0.201],
    ])
      panel(x, y, 0.066, w, t, 0xffffff)
  }
  cables.build(city, mat, false)
  const cloth = new T.MeshLambertMaterial({ map: flagMap(), side: T.DoubleSide, emissive: 0x260305 })
  const phase = { value: 0 }
  cloth.onBeforeCompile = (shader) => {
    shader.uniforms.phase = phase
    shader.vertexShader =
      'uniform float phase;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
    #include <begin_vertex>
    transformed.z+=uv.x*.088*sin(phase+position.x*1.2+position.z*.8);
    transformed.y+=uv.x*.044*cos(phase*1.8+position.x);
   `,
      )
  }
  flags.build(city, cloth, false)
  return (time) => {
    phase.value = time * 0.002
  }
}

// Stops along the northbound carriageway. Keep the scooter pointing down the street
// while a side-facing camera frames a particular storefront.
export const tour = [
  ['Aşkabat Cd. 60', 751, -2.18, -0.117],
  ['Aşkabat Cd. 58', 709, -1.64, -0.035],
  ['Vodafone · D&P', 678, 1.2, -0.806],
  ['VakıfBank', 676, -2.27, 0.813],
  ['72. Sokak', 652, -1.64, 0.025],
  ['Bayraklı cadde', 636, -1.47, 0.045],
].map(([name, z, offset, pan]) => {
  const [x, y, heading] = avenuePoint(z, offset)
  return { name, x, y, heading, pan }
})
