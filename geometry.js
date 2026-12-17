import { bend } from './terrain.js?v=12'
import * as T from './three/three.module.min.js'
const boxGeometry = new T.BoxGeometry()
const roundGeometry = new T.SphereGeometry(1, 16, 12)
const cylinder = new T.CylinderGeometry(1, 1, 1, 16)
const materials = new Map()
export function surface(color) {
  if (typeof color === 'object') return color
  if (!materials.has(color))
    materials.set(color, new T.MeshStandardMaterial({ color, roughness: 0.73 }))
  return materials.get(color)
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export function mesh(parent, geometry, mat, x, y, z) {
  const m = new T.Mesh(geometry, surface(mat))
  m.position.set(x, y, z)
  m.castShadow = true
  m.receiveShadow = true
  parent.add(m)
  return m
}
export function box(parent, color, x, y, z, w, h, d) {
  const m = mesh(parent, boxGeometry, color, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function ball(parent, color, x, y, z, w, h, d) {
  const m = mesh(parent, roundGeometry, color, x, y, z)
  m.scale.set(w, h, d)
  return m
}
export function tube(parent, color, x, y, z, r, h) {
  const m = mesh(parent, cylinder, color, x, y, z)
  m.scale.set(r, h, r)
  return m
}
export function link(parent, color, from, to, r) {
  const a = new T.Vector3(...from),
    b = new T.Vector3(...to)
  const center = a.clone().lerp(b, 0.5)
  const m = tube(parent, color, center.x, center.y, center.z, r, a.distanceTo(b))
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), b.sub(a).normalize())
  return m
}
export function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new T.CanvasTexture(c)
  t.colorSpace = T.SRGBColorSpace
  t.anisotropy = 4
  return t
}
export function sign(parent, text, x, y, z, w, h, bg = '#162439', fg = '#fff1cd') {
  const map = texture(512, 128, (ctx, width, height) => {
    ctx.fillStyle = bg
    ctx.fillRect(0, 0, width, height)
    ctx.fillStyle = fg
    ctx.font = '78px Race, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(text, width / 2, height / 2, width - 18)
  })
  return box(parent, new T.MeshBasicMaterial({ map }), x, y, z, w, h, 0.035)
}

// One geometry per tile and material keeps the neighbourhood inexpensive to draw.
const colors = new Map()
const crown = new T.DodecahedronGeometry(1, 0).getAttribute('position')
export class Batch {
  pos = []
  rgb = []
  uv = []
  vertex(p, color, u = 0, v = 0) {
    if (!colors.has(color)) colors.set(color, new T.Color(color))
    const c = colors.get(color)
    this.pos.push(...p)
    this.rgb.push(c.r, c.g, c.b)
    this.uv.push(u, v)
  }
  quad(a, b, c, d, color, repeat = 1, height = 1) {
    this.vertex(a, color)
    this.vertex(b, color, repeat)
    this.vertex(c, color, repeat, height)
    this.vertex(a, color)
    this.vertex(c, color, repeat, height)
    this.vertex(d, color, 0, height)
  }
  strip(x, z, x2, z2, width, y, color, offset = 0) {
    const len = Math.hypot(x2 - x, z2 - z) || 1
    const u = (z2 - z) / len,
      v = (x - x2) / len
    const l = offset - width / 2,
      r = offset + width / 2
    this.quad(
      [x + u * l, y, z + v * l],
      [x2 + u * l, y, z2 + v * l],
      [x2 + u * r, y, z2 + v * r],
      [x + u * r, y, z + v * r],
      color,
    )
  }
  block(x, y, z, w, h, d, color, angle = 0) {
    const c = Math.cos(angle),
      s = Math.sin(angle)
    const pts = [
      [-w, -d],
      [w, -d],
      [w, d],
      [-w, d],
    ].map(([u, v]) => [x + (u * c + v * s) / 2, y - h / 2, z + (v * c - u * s) / 2])
    const top = pts.map(([a, b, k]) => [a, b + h, k])
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      this.quad(pts[j], pts[i], top[i], top[j], color)
    }
    this.quad(top[3], top[2], top[1], top[0], color)
    this.quad(...pts, color)
  }
  polygon(ring, y, color) {
    const triangles = T.ShapeUtils.triangulateShape(
      ring.map((p) => new T.Vector2(...p)),
      [],
    )
    for (const tri of triangles)
      for (const i of tri.reverse()) this.vertex([ring[i][0], y, ring[i][1]], color)
  }
  tree(x, z, k) {
    this.block(x, 1.5 * k, z, 0.28 * k, 3 * k, 0.28 * k, 0x73513a)
    for (const [dx, dy, dz, r, col] of [
      [0, 4.2, 0, 2, 0x46783f],
      [1.1, 4, 0.3, 1.4, 0x689638],
      [-1, 4.4, -0.3, 1.53, 0x83ab44],
      [0, 5.6, 0.2, 1.55, 0x98b744],
    ]) {
      for (let i = 0; i < crown.count; i++)
        this.vertex(
          [
            x + k * (dx + r * crown.getX(i)),
            k * (dy + r * crown.getY(i)),
            z + k * (dz + r * crown.getZ(i)),
          ],
          col,
        )
    }
  }
  build(parent, material, shadow = true, terrain = true) {
    if (!this.pos.length) return
    const g = new T.BufferGeometry()
    for (const [n, arr, size] of [
      ['position', this.pos, 3],
      ['color', this.rgb, 3],
      ['uv', this.uv, 2],
    ])
      g.setAttribute(n, new T.Float32BufferAttribute(arr, size))
    if (terrain) bend(g)
    else g.computeVertexNormals()
    const m = mesh(parent, g, material, 0, 0, 0)
    m.castShadow = shadow
    return m
  }
}
