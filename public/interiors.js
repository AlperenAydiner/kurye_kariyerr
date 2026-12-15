import { box, ball, group, tube, sign } from './geometry.js?v=8'
import { person } from './models.js?v=8'
import { doors } from './world.js?v=8'

const wood = 0x99513a,
  trim = 0x372936,
  cream = 0xffe5bb,
  metal = 0x94b1bb
function plant(g, x, z) {
  tube(g, 0xdf6739, x, 0.21, z, 0.207, 0.42)
  for (let i = -1; i <= 1; i++)
    ball(g, i === 1 ? 0x37794e : 0x6c9f47, x + i * 0.12, 0.72, z, 0.127, 0.412, 0.165).rotation.z =
      -i * 0.47
}
function base(parent, type) {
  const g = group(parent)
  for (let x = 0; x < 10; x++)
    for (let y = 0; y < 8; y++)
      box(g, (x + y) % 2 ? 0xe4cdae : 0xf5e7d2, x - 4.5, -0.067, y - 3.5, 0.999, 0.12, 0.999)
  const wall = type === 'shop' ? 0x38837f : 0xeac69b
  box(g, wall, 0, 1.85, -4.12, 10.24, 3.72, 0.24)
  box(g, trim, 0, 0.124, -3.96, 10, 0.25, 0.11)
  for (const s of [-1, 1]) {
    box(g, wall, s * 5.1, 1.75, 0, 0.21, 3.5, 8.2)
    box(g, wood, s * 4.98, 0.38, 0, 0.08, 0.76, 8.2)
    plant(g, s * 4.45, 3.5)
  }
  box(g, wood, 0, 0.016, 3.42, 2.4, 0.031, 1.08)
  const exit = sign(g, type === 'floor' ? 'ASANSÖR' : 'ÇIKIŞ', 0, 0.048, 3.48, 1.8, 0.68)
  exit.rotation.x = -Math.PI / 2
  return g
}
function shop(g) {
  box(g, wood, 0, 0.52, -2.36, 7, 1, 0.781)
  box(g, cream, 0, 1.045, -2.36, 7.13, 0.14, 0.842)
  box(g, trim, 0, 0.89, -1.958, 7, 0.069, 0.041)
  sign(g, 'SİPARİŞ TESLİM', 0, 0.57, -1.934, 2.1, 0.47)
  box(g, trim, 1.28, 1.34, -2.5, 0.54, 0.44, 0.1)
  box(g, metal, 1.28, 1.37, -2.44, 0.468, 0.29, 0.02)
  sign(g, 'SICAK  •  TAZE', 0, 2.83, -3.93, 3.39, 0.63, '#e8502c')
  const staff = person(g, cream, 'chef')
  staff.root.position.set(-0.22, 0, -3.06)
  staff.root.rotation.y = Math.PI
  const cashier = person(g, 0xd43824)
  cashier.root.position.set(1.4, 0, -3.07)
  cashier.root.rotation.y = Math.PI
  for (const s of [-1, 1]) {
    for (let i = 0; i < 3; i++) {
      box(g, wood, s * 3.23, 0.86 + i * 0.65, -3.77, 2.47, 0.105, 0.4)
      for (let n = 0; n < 8; n++)
        tube(
          g,
          [cream, 0xff8c39, 0xd23829, 0x348d81][(i + n) % 4],
          s * 3.22 - 0.9 + n * 0.26,
          1.1 + i * 0.65,
          -3.75,
          0.081,
          0.37,
        )
    }
    const x = s * 3
    tube(g, wood, x, 0.83, 0.9, 0.741, 0.105)
    tube(g, trim, x, 0.43, 0.9, 0.124, 0.82)
    tube(g, cream, x, 0.91, 0.9, 0.33, 0.05)
    ball(g, 0xd99a4f, x, 0.985, 0.9, 0.21, 0.098, 0.2)
    for (const side of [-1, 1]) {
      const diner = person(g, side === 1 ? 0xaa4450 : 0x4363ae)
      diner.root.position.set(x + side * 0.95, -0.23, 0.9)
      diner.root.rotation.y = (side * Math.PI) / 2
      for (const { leg } of diner.limbs) leg.rotation.x = 1.25
      box(g, wood, x + side * 1.011, 0.42, 0.9, 0.56, 0.86, 0.62)
    }
  }
}
export function interiors(parent) {
  const rooms = {}
  for (const id of ['shop', 'lobby', 'floor']) rooms[id] = base(parent, id)
  shop(rooms.shop)
  const lobby = rooms.lobby
  for (const s of [-1, 1]) {
    box(lobby, metal, s * 0.61, 1.3, -3.88, 1.18, 2.6, 0.2)
    box(lobby, trim, s * 1.28, 1.35, -3.8, 0.16, 2.71, 0.24)
    box(lobby, 0x318891, s * 4.36, 0.35, 0, 1.16, 0.7, 3.7)
    box(lobby, 0x26707a, s * 4.89, 0.87, 0, 0.186, 1.1, 3.8)
    plant(lobby, s * 2.3, -3.45)
  }
  sign(lobby, '↑   ASANSÖR   ↑', 0, 2.94, -3.84, 2.6, 0.55)
  const panels = doors.map((d) => {
    box(rooms.floor, trim, d.x, 1.34, -3.89, 1.82, 2.68, 0.25)
    box(rooms.floor, wood, d.x, 1.25, -3.73, 1.58, 2.5, 0.13)
    box(rooms.floor, 0xeabb40, d.x + 0.59, 1.1, -3.59, 0.24, 0.07, 0.15)
    box(rooms.floor, 0x78432a, d.x, 0.023, -3.11, 1.62, 0.046, 0.89)
    return sign(rooms.floor, '', d.x, 1.89, -3.64, 0.71, 0.34)
  })
  box(rooms.floor, 0x933f36, 0, 0.011, 0.57, 9.75, 0.02, 1.65)
  const customer = person(rooms.floor, 0x9271ba)
  customer.root.rotation.y = Math.PI
  const cab = group(parent)
  box(cab, metal, 0, 1.46, -1.37, 3.22, 3, 0.065)
  box(cab, trim, 0, -0.055, 0, 3.3, 0.11, 2.74)
  const slides = [-1, 1].map((s) => box(cab, metal, s * 0.8, 1.45, 1.36, 1.573, 2.92, 0.07))
  const number = sign(cab, '0', 0, 3.11, 1.43, 0.94, 0.41)
  let lastFloor = -1,
    lastDigit = -1
  function digit(sign, n) {
    const map = sign.material.map,
      c = map.image.getContext('2d')
    c.fillStyle = '#201c24'
    c.fillRect(0, 0, 512, 128)
    c.fillStyle = '#ffe086'
    c.font = '114px Race'
    c.fillText(String(n), 256, 66)
    map.needsUpdate = true
  }
  return (s, anim) => {
    cab.visible = anim?.kind === 'lift'
    for (const name in rooms) rooms[name].visible = !cab.visible && name === s.scene
    if (cab.visible) {
      const t = anim.progress
      slides.forEach(
        (m, i) =>
          (m.position.x = (i ? 1 : -1) * (0.8 + Math.max(0, 1 - Math.min(t, 1 - t) * 5) * 1.52)),
      )
      const n = Math.round(anim.floor * (anim.up ? t : 1 - t))
      if (lastDigit !== n) {
        digit(number, n)
        lastDigit = n
      }
    }
    if (s.scene !== 'floor') return
    if (lastFloor !== s.order.floor) {
      lastFloor = s.order.floor
      panels.forEach((p, i) => digit(p, lastFloor * 3 - 2 + i))
    }
    customer.root.visible = s.stage === 'return' || anim?.kind === 'give'
    customer.root.position.set(doors[s.order.door].x + 0.39, 0, -3.28)
  }
}
