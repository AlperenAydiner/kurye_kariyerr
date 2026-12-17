import * as T from './three/three.module.min.js'
import { group, box, ball, tube, sign, Batch, texture, mesh } from './geometry.js?v=12'
import { car } from './city.js?v=12'
import { person } from './models.js?v=12'
import { walkers } from './walkers.js?v=12'
import { floorHeight } from './surfaces.js?v=12'
import { durations } from './incidents.js?v=12'

const white = 0xf5f5ee,
  navy = 0x152949,
  red = 0xe32831,
  blue = 0x125cb8
const ease = (x) => {
  x = Math.max(0, Math.min(x, 1))
  return x * x * (3 - 2 * x)
}
export function vehicle(parent, ambulance) {
  const root = group(parent)
  const b = new Batch()
  car(b, 0, 0, 0, white, ambulance ? 6 : 0)
  b.build(root, new T.MeshPhongMaterial({ vertexColors: true, side: T.DoubleSide }), true, false)
  const stripe = ambulance ? red : blue
  const label = ambulance ? 'AMBULANS' : 'POLİS'
  const top = ambulance ? 2.56 : 1.54
  if (ambulance) {
    box(root, white, 0, 1.65, 0.79, 1.94, 1.8, 2.99)
    box(root, white, 0, 2.03, -0.29, 1.75, 0.46, 1.36)
    for (const side of [-1, 1]) {
      box(root, navy, 0.48 * side, 1.55, 2.29, 0.83, 0.65, 0.05)
      box(root, red, 0.48 * side, 0.78, 2.29, 0.95, 0.24, 0.05)
    }
    sign(root, '112 ACİL', 0, 2.2, 2.31, 1.5, 0.35, '#df1931', '#ffffff')
  }
  for (const k of [-1, 1]) {
    box(root, stripe, 0.92 * k, 0.675, -0.06, 0.04, 0.25, 2.18)
    if (ambulance) {
      box(root, red, 0.973 * k, 1.08, 0.8, 0.03, 0.28, 2.99)
      sign(root, '112', 0.99 * k, 2.19, 0.9, 1.25, 0.45, '#fff', '#d3192a').rotation.y =
        (k * Math.PI) / 2
    }
    sign(
      root,
      label,
      (ambulance ? 0.984 : 0.95) * k,
      ambulance ? 1.59 : 0.68,
      ambulance ? 0.78 : 0,
      1.84,
      ambulance ? 0.45 : 0.29,
      ambulance ? '#d51f32' : '#1258ad',
      '#fff',
    ).rotation.y = (k * Math.PI) / 2
  }
  sign(
    root,
    label,
    0,
    0.958,
    -1.72,
    1.12,
    0.31,
    '#ffffff',
    ambulance ? '#dc1428' : '#1258ad',
  ).rotation.x = -Math.PI / 2
  box(root, navy, 0, top + 0.04, 0, 1.34, 0.085, 0.28)
  const lamps = [0x107aff, 0xff283d].map((color, i) => {
    const mat = new T.MeshBasicMaterial({ color })
    box(root, mat, i ? 0.37 : -0.37, top + 0.145, 0, 0.61, 0.14, 0.245)
    return { mat, color }
  })
  return {
    root,
    flash(time) {
      lamps.forEach(({ mat, color }, i) =>
        mat.color.set(color).multiplyScalar((Math.floor(time / 310) + i) % 2 ? 2.3 : 0.25),
      )
    },
  }
}
function responder(parent, medic) {
  const model = person(parent, medic ? 0xe72c30 : navy)
  const { head, torso } = model
  if (!medic) {
    tube(head, navy, 0, 0.153, 0, 0.188, 0.112)
    ball(head, navy, 0, 0.101, -0.114, 0.153, 0.018, 0.133)
    box(head, 0xeab844, 0, 0.16, -0.189, 0.054, 0.055, 0.013)
    box(torso, 0x302f36, 0, 0.094, 0, 0.46, 0.086, 0.304)
  }
  for (const k of [-1, 1]) {
    box(torso, medic ? white : 0xc8dd47, 0, k * 0.105 + 0.324, 0, 0.44, 0.041, 0.296)
    sign(
      torso,
      medic ? '112' : 'POLİS',
      0,
      0.33,
      0.171 * k,
      0.319,
      0.106,
      medic ? '#db2331' : '#18386d',
      '#fff',
    ).rotation.y = k < 0 ? Math.PI : 0
  }
  return model
}

export function response(scene) {
  const root = group(scene)
  const shadowMat = new T.MeshBasicMaterial({
    transparent: true,
    depthWrite: false,
    map: texture(64, 64, (ctx) => {
      const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 32)
      g.addColorStop(0, '#0e0c19a8')
      g.addColorStop(1, '#0d091500')
      ctx.fillStyle = g
      ctx.fillRect(0, 0, 64, 64)
    }),
  })
  function shadow(parent, w, d) {
    const m = mesh(parent, new T.PlaneGeometry(w, d), shadowMat, 0, 0.049, 0)
    m.rotation.x = -Math.PI / 2
    m.castShadow = false
    return m
  }
  const fallenShadow = shadow(root, 1.6, 2.67)
  const casualty = walkers(root, 1)
  const patrol = vehicle(root, false)
  patrol.root.rotation.y = Math.PI
  const ambulance = vehicle(root, true)
  const officer = responder(root, false)
  const paramedic = responder(root, true)
  ambulance.root.rotation.y = Math.PI
  for (const v of [patrol, ambulance]) shadow(v.root, 3.65, 6.3)
  for (const m of [officer, paramedic]) shadow(m.root, 1.27, 0.89)
  const board = group(officer.torso, 0, 0.19, -0.38)
  board.rotation.x = 0.74
  box(board, 0x6e4224, 0, 0, 0, 0.32, 0.4, 0.024)
  box(board, white, 0, 0, 0.017, 0.28, 0.36, 0.008)
  const bed = group(root)
  box(bed, 0xe39219, 0, 0.52, 0, 0.68, 0.09, 2)
  box(bed, 0xbce0e6, 0, 0.59, 0, 0.63, 0.08, 1.96)
  for (const i of [-1, 1]) {
    box(bed, 0x858e9a, i * 0.31, 0.25, 0, 0.045, 0.46, 1.56)
    for (const j of [-1, 1]) ball(bed, navy, i * 0.31, 0.072, j * 0.7, 0.041, 0.081, 0.081)
  }
  const cones = group(root)
  for (const z of [-1.24, 1.24]) {
    box(cones, 0x26252a, 1.84, 0.04, z, 0.41, 0.08, 0.41)
    const cone = new T.Mesh(
      new T.CylinderGeometry(0.038, 0.165, 0.52, 10),
      new T.MeshStandardMaterial({ color: 0xff641c }),
    )
    cone.position.set(1.84, 0.321, z)
    cones.add(cone)
    tube(cones, white, 1.84, 0.35, z, 0.105, 0.086)
  }
  function update(c, camera, time) {
    const { victim: p, angle, phase, ms } = c
    root.position.set(p.x, floorHeight(p.x, p.y), p.y)
    root.rotation.y = -angle
    root.updateMatrixWorld(true)
    const local = (x, y, z) => new T.Vector3(x, y, z).applyMatrix4(root.matrixWorld)
    const ground = (x, z) => {
      const q = local(x, 0, z)
      return floorHeight(q.x, q.z) - root.position.y
    }
    const place = (obj, x, z) => obj.position.set(x, ground(x, z), z)
    const fall = phase === 'impact' ? ease(ms / 740) : 1
    const police = ['impact', 'call'].includes(phase)
      ? 0
      : phase === 'police'
        ? ms
        : durations.police
    const rescue = phase === 'dispatch' ? durations.rescue : phase === 'rescue' ? ms : 0
    const arrival = ease((police - 100) / 2730)
    const walk = ease((police - 2670) / 1760)
    const aid = ease((rescue - 2460) / 1400)
    const lift = ease((rescue - 4200) / 850)
    const roll = ease((rescue - 5230) / 1580)
    const pt = 1.11 + 1.76 * roll,
      z = 0.23 + 1.15 * roll
    patrol.root.visible = police > 0
    place(patrol.root, 1.81, -3.9 - (1 - arrival) * 12)
    ambulance.root.visible = rescue > 0
    place(
      ambulance.root,
      1.91,
      3.73 + (1 - ease(rescue / 2450)) * 11 + ease((rescue - 6880) / 1020) * 12,
    )
    patrol.flash(time)
    ambulance.flash(time + 310)
    cones.visible = walk > 0.85 && rescue < 4600
    officer.root.visible = walk > 0
    place(officer.root, rescue > 0 ? 2.14 : 0.91, -2.95 + walk * 2.02)
    officer.root.rotation.y = rescue > 0 ? 1.9 : 2.52
    officer.stride(time, walk < 1)
    officer.head.rotation.x = walk * 0.32
    board.visible = walk === 1
    for (const l of officer.limbs) l.arm.rotation.x += walk * (0.76 + 0.08 * Math.sin(time * 0.006))
    paramedic.root.visible = aid > 0 && roll < 1
    place(paramedic.root, pt, 3.2 * (1 - aid) + z)
    paramedic.root.rotation.y = 1.43 * aid
    paramedic.stride(time, aid < 1 || roll > 0)
    paramedic.torso.rotation.x = -0.64 * aid * (1 - lift)
    for (const l of paramedic.limbs) l.arm.rotation.x += 0.68 * aid
    fallenShadow.visible = roll < 1
    fallenShadow.position.set(roll * 1.91, ground(roll * 1.91, roll * 2.61) + 0.045, roll * 2.61)
    bed.visible = lift > 0 && roll < 1
    place(bed, roll * 1.91, roll * 2.61)
    bed.scale.y = lift
    casualty.begin()
    if (roll < 1)
      casualty.draw(
        p.seed ?? 13,
        bed.position.x,
        bed.position.y + lift * 0.635,
        bed.position.z,
        Math.atan2(Math.sin((p.a ?? angle) - angle), Math.cos((p.a ?? angle) - angle)) * (1 - fall),
        time,
        true,
        fall,
        c.limb,
      )
    casualty.finish()
    const portrait = camera.aspect < 1
    const zoom = ease(police / 2200)
    const offset = portrait ? 0 : 1.05
    if (rescue > 0) {
      camera.fov = portrait ? 74 : 53
      camera.position.copy(local(0.47, 2.16, -3.5))
      camera.lookAt(local(0.83 + roll * 0.35 - offset, 0.67, 0.2))
    } else {
      camera.fov = portrait ? 67 : 51
      camera.position.copy(local(3.52 - zoom * 2.32, 2.28, 1.3 + zoom * 3.3))
      camera.lookAt(local(0.79 * zoom + offset, 0.49, 0))
    }
    camera.updateProjectionMatrix()
  }
  return { root, update }
}
