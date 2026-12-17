// Keep each courier's jacket, name and place in the group across all three scenes.
export const crew = [
  ['Deniz', 0xff752e, 'Daha ilk pakette düştük buraya.'],
  ['Eren', 0x7852cf, 'Oğlum, şu kapıya bakıp durma.'],
  ['Seda', 0x14978a, 'Çay koydum, isteyen var mı?'],
  ['Can', 0x3584e5, 'Motorları kim alacak şimdi?'],
  ['Ozan', 0xe1b629, 'O beş yüz lira da gitti.'],
  ['Ali', 0x358359, 'Biraz dolaşayım bari.'],
  ['İpek', 0xbd407a, 'Adam hastanedeymiş. Geçmiş olsun.'],
  ['Emre', 0xb73e29, 'Kaç saniye kaldı?'],
  ['Mert', 0x16a8cf, 'Kaskım güvenlikte kaldı ya!'],
  ['Yiğit', 0xc66439, 'Bir dahakine arayıp konuşalım.'],
].map(([name, color, line]) => ({ name, color, line }))
export const count = crew.length + 1
export const arrivalMs = 5300
export const arrivalDelay = (i) => Math.floor(i / 2) * 390 + (i % 2) * 160
export const arrivalProgress = (i, ms) =>
  Math.max(0, Math.min(1, (ms - arrivalDelay(i)) / (arrivalMs - arrivalDelay(crew.length - 1))))
export const arrived = (ms) => crew.filter((_, i) => arrivalProgress(i, ms) >= 1).length

export const bunks = [-5.35, 0, 5.35]
export const tables = [-3.5, 3.5]
export const wardStart = { x: 0, z: 5.7 }
export function inmateAt(i, time) {
  const k = i % 2 ? 1 : -1
  const t = time * 0.001
  if (i < 2) {
    const phase = t * 0.39 + i * 2.55
    return {
      x: k * 1.88,
      z: -0.6 + Math.sin(phase) * 4.4,
      heading: Math.PI / 2 + Math.atan(8 * Math.cos(phase)),
      walking: Math.abs(Math.cos(phase)) > 0.12,
    }
  }
  if (i < 4) return { x: k * 3.5, z: -1.56, heading: Math.PI, seated: true }
  if (i < 6) return { x: k * 3.5, z: 1.56, heading: 0, seated: true }
  if (i < 8) return { x: k * 4.34, z: -4.9, heading: k * 1.94 }
  return { x: k * 3.82, z: 4.62, heading: k * 1.12 }
}
// Either pacing courier stops when the player blocks their aisle.
export function pace(c, dt) {
  c.pacing ??= [0, 0]
  for (let i = 0; i < c.pacing.length; i++) {
    const t = c.pacing[i] + dt * 1000
    const p = inmateAt(i, t)
    if (Math.hypot(p.x - c.x, p.z - c.z) > 0.61) c.pacing[i] = t
  }
}
export function wardClear(x, z, pacing) {
  if (Math.abs(x) > 6.63 || Math.abs(z) > 7.46) return false
  if (Math.abs(x) > 5.02 && bunks.some((k) => Math.abs(z - k) < 1.64)) return false
  if (tables.some((k) => Math.abs(x - k) < 1.4 && Math.abs(z) < 2.12)) return false
  if (Math.abs(x) > 3.8 && z > 6.54) return false
  return !crew.some((_, i) => {
    const p = inmateAt(i, pacing[i] || 0)
    return (x - p.x) ** 2 + (z - p.z) ** 2 < 0.36
  })
}
