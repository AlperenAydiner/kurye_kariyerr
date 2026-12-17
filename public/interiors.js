import { box, ball, group, tube, sign } from './geometry.js?v=12'
import { person } from './models.js?v=13'
import { doors } from './world.js?v=13'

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
function apartment(g) {
  const teal = 0x23666c,
    sheet = 0xfff7e5,
    oak = 0x884d32
  // Bed, stitched quilt, pillows and bedside lamps
  box(g, oak, 0, 0.76, -3.78, 2.55, 1.5, 0.18)
  box(g, oak, 0, 0.19, -2.66, 2.4, 0.36, 2.1)
  box(g, sheet, 0, 0.46, -2.66, 2.35, 0.25, 2.08)
  box(g, teal, 0, 0.56, -2.31, 2.46, 0.26, 1.47)
  box(g, 0x5aa6a5, 0, 0.71, -2.93, 2.47, 0.07, 0.25)
  for (const side of [-1, 1]) {
    ball(g, sheet, side * 0.58, 0.68, -3.37, 0.52, 0.14, 0.25)
    const x = side * 1.64
    box(g, oak, x, 0.3, -3.33, 0.66, 0.6, 0.64)
    box(g, cream, x, 0.39, -3, 0.56, 0.21, 0.05)
    tube(g, trim, x, 0.79, -3.33, 0.05, 0.4)
    tube(g, 0xffc369, x, 1.09, -3.33, 0.23, 0.35)
  }
  box(g, 0xb35337, 0, 0.014, 0.57, 4.72, 0.025, 3.4)
  box(g, 0xf7c785, 0, 0.03, 0.57, 4.5, 0.01, 3.15)
  box(g, 0xa04032, 0, 0.04, 0.57, 4.38, 0.01, 3.03)
  for (const x of [-1.28, 0, 1.28]) {
    box(g, 0xf4b972, x, 0.053, 0.57, 0.82, 0.01, 0.82).rotation.y = Math.PI / 4
    box(g, teal, x, 0.064, 0.57, 0.57, 0.01, 0.57).rotation.y = Math.PI / 4
  }
  // A framed Ankara skyline
  box(g, trim, 0, 2.49, -3.92, 2.75, 1.28, 0.09)
  box(g, 0xf29c62, 0, 2.49, -3.85, 2.56, 1.12, 0.05)
  ball(g, cream, 0.6, 2.69, -3.8, 0.23, 0.23, 0.02)
  for (let i = -6; i <= 6; i++) {
    const h = 0.14 + ((i * i) % 7) * 0.07
    box(g, trim, i * 0.19, 1.93 + h / 2, -3.77, 0.19, h, 0.04)
  }
  box(g, trim, -0.21, 2.4, -3.74, 0.06, 0.94, 0.035)
  box(g, trim, -0.21, 2.63, -3.74, 0.33, 0.13, 0.035)
  // Wardrobe, reading nook and plants
  for (const side of [-1, 1]) {
    plant(g, side * 3.95, -3.28)
    box(g, oak, -4.31, 1.28, side * 0.75, 1.14, 2.56, 1.48)
    box(g, 0xd9a274, -3.72, 1.29, side * 0.75, 0.07, 2.34, 1.36)
    box(g, trim, -3.66, 1.29, side * 0.2, 0.1, 0.42, 0.065)
    box(g, teal, 4.08, 0.52, side * 1.28, 1.4, 1, 0.25)
    box(g, 0x57a4a2, 4.12, 0.47, side * 0.57, 1.28, 0.26, 1.12)
    box(g, cream, 4.36, 0.88, side * 0.83, 0.21, 0.55, 0.54).rotation.z = -0.2
  }
  box(g, teal, 4.15, 0.22, 0, 1.41, 0.4, 2.65)
  box(g, teal, 4.7, 0.88, 0, 0.3, 0.86, 2.65)
}
export function interiors(parent) {
  const rooms = {}
  for (const id of ['shop', 'lobby', 'floor', 'flat']) rooms[id] = base(parent, id)
  shop(rooms.shop)
  apartment(rooms.flat)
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
