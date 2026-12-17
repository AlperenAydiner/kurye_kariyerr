import * as T from './three/three.module.min.js'
import { texture, Batch } from './geometry.js?v=12'
import { height } from './terrain.js?v=12'
import { frame } from './streets.js?v=12'
import { signs, phase } from './rules.js?v=12'

function symbols() {
  return texture(1024, 256, (g) => {
    const polygon = (n, r, a, col) => {
      g.beginPath()
      for (let i = 0; i < n; i++)
        g.lineTo(
          80 + r * Math.cos(a + (i * 2 * Math.PI) / n),
          128 + r * Math.sin(a + (i * 2 * Math.PI) / n),
        )
      g.closePath()
      g.fillStyle = col
      g.fill()
    }
    const red = '#c61921',
      white = '#f7f6f3'
    for (const [i, kind] of ['stop', 'yield', 'entry', 30, 50, 'cross'].entries()) {
      g.save()
      g.translate(i * 168, 0)
      const n = kind === 'stop' ? 8 : kind === 'yield' ? 3 : kind === 'cross' ? 4 : 48
      const a = n === 3 ? Math.PI / 2 : n === 4 ? Math.PI / 4 : Math.PI / 8
      const r = n === 4 ? 106 : n === 3 ? 88 : 77
      polygon(n, r, a, white)
      polygon(n, r - 4, a, kind === 'cross' ? '#155295' : red)
      if (kind === 'entry') {
        g.fillStyle = white
        g.fillRect(25, 112, 110, 32)
      } else if (n === 3) polygon(3, 60, a, white)
      else if (n === 4) {
        polygon(3, 75, -Math.PI / 2, white)
        g.strokeStyle = '#13171c'
        g.lineWidth = 7
        g.beginPath()
        g.arc(77, 105, 5, 0, 7)
        g.moveTo(75, 116)
        g.lineTo(72, 138)
        g.lineTo(56, 156)
        g.moveTo(73, 138)
        g.lineTo(93, 155)
        g.moveTo(53, 132)
        g.lineTo(74, 119)
        g.lineTo(95, 134)
        g.stroke()
        for (let i = 0; i < 5; i++) g.fillRect(29 + i * 22, 159, 15, 6)
      } else {
        if (n !== 8) polygon(n, r - 18, a, white)
        g.fillStyle = n === 8 ? white : '#161818'
        g.font = n === 8 ? 'bold 51px Arial' : 'bold 82px Arial'
        g.textAlign = 'center'
        g.textBaseline = 'middle'
        g.fillText(n === 8 ? 'DUR' : kind, 80, 132, 114)
      }
      g.restore()
    }
  })
}
export function trafficSigns(city, detail, side) {
  const panels = new Batch(),
    lights = []
  for (const sign of signs) {
    if (!sign.post) continue
    const {
      post: [x, y],
      kind,
      limit,
      h,
      width,
    } = sign
    const tall = kind === 'signal'
    const { block, face } = frame(detail(x, y), x, y, -h)
    block(0, 1.44, 0, 0.074, 2.96, 0.076, 0x848889)
    if (tall) {
      block(0, 3.06, 0, 0.426, 1.19, 0.28, 0x1e2326)
      for (let i = 0; i < 3; i++) block(0, 3.55 - i * 0.35, 0.212, 0.33, 0.041, 0.287, 0x25272a)
      lights.push(sign)
    } else {
      const idx = ['stop', 'yield', 'entry', 30, 50, 'cross'].indexOf(kind === 'speed' ? limit : kind)
      const points = face(0, 2.63, 0.053, 0.852, 1.3)
      for (const i of [0, 1, 2, 0, 2, 3])
        panels.vertex(
          points[i],
          0xffffff,
          (idx * 168 + (i === 1 || i === 2 ? 160 : 0)) / 1024,
          i > 1 ? 1 : 0,
        )
    }
    if (tall || kind === 'stop' || kind === 'yield') {
      const w = width > 7 ? width * 0.79 : width * 0.45
      const line = (u, v) => {
        const x = sign.x - sign.dx * 2,
          y = sign.y - sign.dy * 2
        const a = width / 2 - u,
          b = width / 2 - v
        side.strip(
          x - sign.dy * a,
          y + sign.dx * a,
          x - sign.dy * b,
          y + sign.dx * b,
          0.235,
          0.051,
          0xe2e1d6,
        )
      }
      if (kind === 'yield') {
        for (let j = 0.23; j < w; j += 0.7) line(j, j + 0.39)
      } else line(0.23, w)
    }
  }
  const plate = new T.MeshBasicMaterial({ map: symbols(), alphaTest: 0.51, side: T.DoubleSide })
  plate.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      'if(!gl_FrontFacing)outgoingLight=vec3(.19,.2,.21);\n#include <opaque_fragment>',
    )
  }
  const board = panels.build(city, plate, false)
  board.castShadow = false
  const lamps = new T.InstancedMesh(
    new T.SphereGeometry(0.14, 10, 6),
    new T.MeshBasicMaterial(),
    lights.length * 3,
  )
  lamps.frustumCulled = false
  city.add(lamps)
  const obj = new T.Object3D(),
    color = new T.Color()
  return (s, time) => {
    lamps.count = 0
    for (const sign of lights) {
      const [x, y] = sign.post
      if (Math.hypot(s.x - x, s.y - y) > 115) continue
      const lit = phase(sign, time)
      for (let i = 0; i < 3; i++) {
        obj.position.set(x - sign.dx * 0.162, height(x, y) + 3.41 - i * 0.35, y - sign.dy * 0.162)
        obj.rotation.y = -sign.h
        obj.scale.z = 0.46
        obj.updateMatrix()
        lamps.setMatrixAt(lamps.count, obj.matrix)
        lamps.setColorAt(
          lamps.count++,
          color.set(
            lit === ['red', 'amber', 'green'][i] ? [0xff2422, 0xffba18, 0x24ff86][i] : 0x383334,
          ),
        )
      }
    }
    lamps.instanceMatrix.needsUpdate = true
    if (lamps.instanceColor) lamps.instanceColor.needsUpdate = true
  }
}
