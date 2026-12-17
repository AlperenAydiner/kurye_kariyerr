import { companyCast } from './cast.js?v=13'
import { ward } from './ward.js?v=13'
import { speak } from './speech.js?v=13'
import * as T from './three/three.module.min.js'
import { group, box, tube, ball, sign, texture } from './geometry.js?v=12'
import { person } from './models.js?v=13'

const dark = 0x1c2732,
  steel = 0x414e56,
  gold = 0xd3aa55
const wood = 0x733f2d,
  oak = 0xa76038,
  trim = 0x442e27
const lamp = new T.MeshBasicMaterial({ color: 0xfff8df })
function room(cell) {
  const scene = new T.Scene()
  scene.background = new T.Color(0x263747)
  const key = new T.DirectionalLight(cell ? 0xc5eeff : 0xffe1bb, 2.05)
  key.position.set(3, 5, 2)
  scene.add(key, new T.HemisphereLight(0xfff6ea, cell ? 0x798a98 : 0xb88368, 1.68))
  const r = cell ? 2.65 : 5.6
  const wall = cell ? 0x99a9ad : 0xe3cdb3
  box(scene, wall, 0, 2, -r, 2 * r, 4, 0.12)
  box(scene, wall, 0, 2, r, 2 * r, 4, 0.12)
  for (const k of [-1, 1]) box(scene, wall, k * r, 2, 0, 0.13, 4, 2 * r)
  box(scene, 0xc6cbd1, 0, 4, 0, 2 * r, 0.11, 2 * r)
  box(scene, cell ? 0x586774 : 0x604034, 0, -0.08, 0, 2 * r, 0.15, 2 * r)
  for (let i = -r; i < r; i += 0.74) {
    box(scene, cell ? 0x444e55 : 0x44271f, i, 0, 0, 0.012, 0.01, 2 * r)
    if (cell) box(scene, 0x444e55, 0, 0, i, 2 * r, 0.01, 0.012)
  }
  box(scene, lamp, 0, 3.91, 0, 0.5, 0.06, 2.3)
  return scene
}
function courtroom() {
  const scene = room(false)
  for (let i = -14; i <= 14; i++) {
    box(scene, i % 2 ? wood : oak, i * 0.39, 1.97, -5.44, 0.38, 3.97, 0.13)
  }
  box(scene, trim, 0, 2.96, -5.33, 3.68, 0.51, 0.09)
  sign(scene, 'ADALET MÜLKÜN TEMELİDİR', 0, 2.97, -5.25, 3.54, 0.43, '#35241d', '#ffdb83')
  const flag = texture(256, 384, (ctx, w, h) => {
    ctx.fillStyle = '#ce132d'
    ctx.fillRect(0, 0, w, h)
    const circle = (x, y, r, c) => {
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fillStyle = c
      ctx.fill()
    }
    circle(102, 164, 65, 'white')
    circle(118, 164, 52, '#ce132d')
    ctx.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = (i * Math.PI) / 5 - Math.PI / 2,
        r = i % 2 ? 13 : 29
      ctx.lineTo(179 + Math.cos(a) * r, 164 + Math.sin(a) * r)
    }
    ctx.fillStyle = 'white'
    ctx.fill()
  })
  for (const side of [-1, 1]) {
    box(scene, new T.MeshBasicMaterial({ map: flag }), side * 1.64, 1.61, -4.47, 0.85, 1.62, 0.04)
    tube(scene, gold, side * 2.11, 1.32, -4.5, 0.025, 2.64)
    ball(scene, gold, side * 2.11, 2.68, -4.5, 0.07, 0.07, 0.07)
  }
  box(scene, wood, 0, 0.15, -3.7, 6.8, 0.3, 3.3)
  box(scene, trim, 0, 1.4, -4.52, 0.93, 1.8, 0.28)
  const judge = person(scene, 0x201c22)
  judge.root.position.set(0, 0.32, -4.02)
  judge.root.rotation.y = Math.PI
  for (const k of [-1, 1])
    box(judge.torso, 0x9c2428, k * 0.075, 0.36, -0.151, 0.052, 0.39, 0.036).rotation.z = k * -0.23
  box(judge.torso, 0xfffbee, 0, 0.46, -0.159, 0.065, 0.22, 0.028)
  function bench(x, y, z, width) {
    box(scene, wood, x, y / 2, z, width, y, 0.75)
    box(scene, trim, x, y, z, width + 0.1, 0.08, 0.85)
    for (const k of [-1, 1]) {
      box(scene, oak, x + k * (width / 2 - 0.113), y / 2, z + 0.39, 0.15, y, 0.065)
      box(scene, gold, x, y * 0.5 + k * y * 0.39, z + 0.38, width, 0.025, 0.035)
    }
    box(scene, 0xffefd5, x - 0.24, y + 0.056, z, 0.31, 0.019, 0.42).rotation.y = 0.23
    tube(scene, dark, x + 0.24, y + 0.17, z, 0.018, 0.34)
    ball(scene, dark, x + 0.24, y + 0.35, z, 0.038, 0.063, 0.038)
  }
  bench(0, 1.54, -3.31, 4.46)
  sign(scene, 'HÂKİM', 0, 1.48, -2.89, 0.68, 0.18, '#281b17', '#ffd877')
  bench(0, 1.01, -0.52, 1.56)
  for (const k of [-1, 1]) {
    const clerk = person(scene, k === 1 ? 0x263852 : 0x2b2d26)
    clerk.root.position.set(k * 2.21, -0.18, -1.67)
    clerk.root.rotation.y = -k * 2.76
    bench(k * 2.21, 1.02, -1.2, 1.36)
  }
  const defendants = companyCast(scene, false, true)
  const rows = [4, 4, 3]
  let n = 0
  rows.forEach((size, index) => {
    for (let i = 0; i < size; i++) {
      const actor = defendants.actors[n++]
      const x = (i - (size - 1) / 2) * 0.99 + (index === 1 ? 0.2 : 0)
      actor.root.position.set(x, 0, 0.28 + index * 1.12)
      actor.root.rotation.y = x * 0.14
    }
  })
  defendants.sync()
  return { scene, judge, defendants }
}
function prison() {
  const scene = room(true)
  const pale = 0xbcccca
  for (const k of [-1, 1]) {
    box(scene, 0x426268, k * 2.54, 0.71, 0, 0.12, 1.42, 5.22)
    box(scene, 0x426268, 0, 0.71, k * 2.54, 5.22, 1.42, 0.12)
  }
  for (const h of [0.42, 1.78]) {
    box(scene, steel, -1.84, h, 0.49, 1.13, 0.12, 2.29)
    box(scene, pale, -1.84, h + 0.12, 0.49, 1.1, 0.17, 2.25)
    box(scene, 0x3d5262, -1.84, h + 0.216, 0.85, 1.12, 0.055, 1.5)
    ball(scene, 0xdbe0db, -1.84, h + 0.235, -0.39, 0.445, 0.109, 0.214)
    for (const k of [-1, 1])
      tube(scene, steel, -1.84 + k * 0.529, 1.14, h === 0.42 ? -0.64 : 1.62, 0.043, 2.28)
  }
  for (let i = 0; i < 5; i++) box(scene, steel, -1.295, 0.34 + i * 0.36, 1.37, 0.062, 0.05, 0.52)
  tube(scene, steel, -1.29, 1, 1.12, 0.036, 2)
  box(scene, 0x856841, 1.81, 0.83, 0.05, 1.16, 0.085, 0.83)
  for (const k of [-1, 1]) box(scene, steel, 1.81 + k * 0.5, 0.42, 0.05, 0.054, 0.84, 0.73)
  tube(scene, pale, 1.67, 0.956, 0.06, 0.077, 0.17)
  box(scene, 0x293b45, 1.96, 0.913, 0.13, 0.27, 0.08, 0.37)
  const door = group(scene)
  for (const k of [-1, 1]) box(scene, steel, k * 1.66, 1.44, -2.08, 1.91, 0.15, 0.13)
  box(door, steel, 0, 1.44, -1.98, 1.38, 0.15, 0.13)
  for (let i = -11; i <= 11; i++) {
    if (Math.abs(i) > 3) tube(scene, dark, i * 0.227, 1.92, -2.08, 0.034, 3.85)
    else {
      tube(scene, dark, i * 0.227, 3.28, -2.08, 0.034, 1.14)
      tube(door, dark, i * 0.227, 1.4, -1.98, 0.034, 2.61)
    }
  }
  for (const y of [0.09, 2.71, 3.6]) box(scene, steel, 0, y, -2.08, 5.22, 0.1, 0.12)
  for (const x of [-0.68, 0.68]) box(door, dark, x, 1.39, -2.01, 0.106, 2.77, 0.13)
  box(door, dark, 0.55, 1.22, -1.95, 0.24, 0.38, 0.12)
  ball(door, gold, 0.52, 1.2, -1.866, 0.044, 0.044, 0.044)
  sign(door, 'B - 12', 0, 2.34, -1.91, 0.96, 0.39, '#17222d', '#f0eddd')
  box(scene, lamp, 0, 2.3, -2.53, 3.46, 1.49, 0.035)
  for (let i = -5; i <= 5; i++) {
    box(scene, 0x354553, i * 0.29, 2.3, -2.49, 0.034, 1.51, 0.04)
    box(scene, 0x83949b, i * 0.23, 0.006, -1.16, 0.139, 0.009, 1.86).rotation.y = -0.32
  }
  const light = new T.PointLight(0xb2e9ff, 8, 5)
  light.position.set(0, 2.3, -1.9)
  scene.add(light)
  sign(scene, 'B BLOK', 0, 2, 2.52, 1.2, 0.32, '#273844', '#e3f4f8').rotation.y = Math.PI
  return { scene, door }
}
export function justice() {
  let court, cell, opened, shared
  return (renderer, camera, incident, time, yaw, pitch, color) => {
    const { phase } = incident
    const portrait = camera.aspect < 1
    const groupCase = incident.kind === 'group'
    if (phase === 'cell' || phase === 'release') {
      if (groupCase) {
        shared ??= ward()
        const speech = shared.update(incident, camera, yaw, pitch, time)
        speak(camera, speech)
        renderer.render(shared.scene, camera)
        return
      }
      speak(camera, null)
      cell ??= prison()
      camera.fov = portrait ? 89 : 68
      camera.position.set(
        phase === 'cell' ? (incident.x ?? 0) : 0,
        1.58,
        phase === 'cell' ? (incident.z ?? 1.62) : 1.62,
      )
      camera.rotation.set(-0.13 - pitch, -yaw, 0, 'YXZ')
      camera.updateProjectionMatrix()
      if (phase === 'cell') opened = null
      else opened ??= time
      cell.door.position.x = opened == null ? 0 : 1.53 * Math.min(1, (time - opened) / 1100)
      renderer.render(cell.scene, camera)
    } else {
      court ??= courtroom()
      speak(camera, null)
      court.defendants.root.visible = groupCase
      if (groupCase && court.color !== color) {
        court.defendants.colorPlayer(color)
        court.color = color
      }
      court.judge.head.rotation.y = 0.12 * Math.sin(time * 0.002)
      const close = phase === 'verdict' && incident.kind !== 'group'
      camera.fov = portrait ? 65 : 43
      camera.position.set(0, 1.73, close ? (portrait ? 2.51 : 0.58) : portrait ? 4.25 : 2.24)
      camera.lookAt(portrait ? 0 : 1.17, portrait ? 1.42 : 1.52, -3.7)
      camera.updateProjectionMatrix()
      if (groupCase) {
        camera.position.set(0, 3.84, 5.34)
        camera.lookAt(0, 1.32, 0.16)
        camera.fov = portrait
          ? Math.max(79, (2 * Math.atan(0.49 / camera.aspect) * 180) / Math.PI)
          : 59
        camera.updateProjectionMatrix()
        const side = innerHeight <= 540 && !portrait
        camera.projectionMatrix.elements[8] = side ? 0.38 : 0
        camera.projectionMatrix.elements[9] = side ? 0 : -0.27
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert()
      }
      renderer.render(court.scene, camera)
    }
  }
}
