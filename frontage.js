// Custom street-facing elevations for the 60–41 stretch. Coordinates are local
// to a municipal footprint edge, with +Z pointing onto the pavement.
export const apartments = {
  614: [0xf3e6cd, 0xda9071],
  1170: [0xf2e4d1, 0xe5a180],
  296: [0xbdb5ae, 0x9c806d],
  684: [0xa29d9e, 0x75564d],
  934: [0xd2cdd1, 0xa1929b],
  613: [0xc9bca5, 0x76685e],
  1006: [0xe5dfda, 0xb17b68],
  1007: [0xd8d4c5, 0xa46454],
}

export function bankElevation(batch, glass, origin, edge, w, h) {
  const { block, face } = origin
  const surface = (u, y, v, width, height, col) => batch.quad(...face(u, y, v, width, height), col)
  const panel = (u, y, v, width, height, col) => glass.quad(...face(u, y, v, width, height), col)
  surface(0, h / 2 - 0.15, 0, w, h + 0.3, 0x9a7966)
  const n = Math.ceil(w / 0.94)
  for (let i = 1; i < n; i++) surface(w * (i / n - 0.5), h / 2, 0.014, 0.018, h, 0x6c5349)
  for (let i = 1; i < 14; i++) surface(0, (h * i) / 14, 0.016, w, 0.018, 0x71594e)
  if (edge !== 10) return
  const span = w - 3.3
  panel(0, 4.9, 0.09, span, 9.8, 0x1e3439)
  block(0, 11.38, 0.33, span + 0.6, 3.05, 0.79, 0x37434a)
  for (let i = 0; i < 10; i++) {
    const x = span * ((i + 0.5) / 10 - 0.5)
    panel(x, 11.41, 0.74, span / 10 - 0.035, 2.89, 0x71919e)
    surface(x, 11.44, 0.753, span / 10, 0.028, 0x575f61)
    block(x - span / 20, 4.86, 0.13, 0.055, 9.72, 0.092, 0xa6a8a5)
  }
  for (let i = 1; i < 6; i++) block(0, 1.57 * i, 0.128, span, 0.052, 0.112, 0xb7bbb9)
  for (const k of [-1, 1]) {
    block(k * (span / 2 + 0.18), 6.39, 0.24, 0.36, 12.8, 0.54, 0x775a4d)
    block(k * (span / 2 + 0.92), 1.49, 0.31, 0.89, 2.98, 0.69, 0xa17e6e)
  }
  // Projecting glazed crown and light advertising scrim.
  block(-3.87, 8.09, 0.652, 8.64, 9.51, 0.24, 0xc1cfd0)
  surface(-3.87, 8.09, 0.79, 8.55, 9.43, 0xdce4e2)
  block(2.88, 3.11, 0.568, 4.82, 0.858, 1.23, 0xef9b25)
  block(2.88, 1.32, 0.286, 4.44, 2.65, 0.28, 0xaaa7a5)
  panel(2.88, 1.21, 0.44, 2.37, 2.41, 0x293e44)
  for (let i = -1; i <= 1; i++) block(2.88 + 1.17 * i, 1.21, 0.48, 0.067, 2.45, 0.111, 0xc6c6c3)
  for (let i = 0; i < 3; i++)
    block(2.88, 0.05 + 0.065 * i, 1.09 - 0.26 * i, 4.54, 0.095, 0.58, 0xb4a29b)
  for (let i = 0; i < 5; i++) block(-3.87, 3.12 + i * 0.51, 0.786, 8.51, 0.014, 0.023, 0xb7c2c5)
}

function spruce(batch, { block, at }, u, z, h) {
  block(u, 0.96, z, 0.17, 1.91, 0.17, 0x674d38)
  const layers = 10
  for (let j = 0; j < layers; j++) {
    const y = 0.86 + ((h - 1) * j) / layers,
      r = (1 - j / layers) * h * 0.217 + 0.12
    const ring = (i) => {
      const a = (i * Math.PI) / 11 + j * 0.46,
        radius = r * (i % 2 ? 0.62 : 1)
      return at(u + Math.cos(a) * radius, y + (i % 2 ? 0.19 : 0), z + Math.sin(a) * radius)
    }
    for (let i = 0; i < 22; i++) {
      const a = ring(i),
        b = ring(i + 1),
        p = at(u, y + h * 0.25, z)
      const col = [0x345954, 0x49716a, 0x4b6960, 0x31544b][(i + j) % 4]
      batch.vertex(a, col)
      batch.vertex(b, col)
      batch.vertex(p, col)
    }
  }
}

function awning(batch, { at, block }, x, w, col) {
  const a = x - w / 2,
    b = x + w / 2
  batch.quad(at(a, 2.78, 0.38), at(b, 2.78, 0.38), at(b, 2.26, 2), at(a, 2.26, 2), col)
  block(x, 2.19, 1.99, w, 0.145, 0.055, col)
  for (const k of [-1, 1]) block(x + k * (w / 2 - 0.061), 2.24, 1.19, 0.036, 0.05, 1.63, 0x57595e)
}

function clothes({ block }, u, z) {
  const colors = [0xb72d27, 0x233f57, 0xd7b4ca, 0xede3d3, 0xb8c9da, 0x733548, 0x37588d]
  for (const k of [-1, 1]) {
    block(u + k * 0.76, 0.74, z, 0.038, 1.44, 0.038, 0x646970)
    block(u + k * 0.76, 0.055, z, 0.091, 0.075, 0.72, 0x47474a)
  }
  block(u, 1.46, z, 1.62, 0.044, 0.043, 0xdfdad6)
  for (let i = -6; i <= 6; i++) {
    const x = u + i * 0.11,
      col = colors[(i + 7) % 7]
    block(x, 1.38, z, 0.022, 0.17, 0.02, 0x3d3e46)
    block(x, 0.916, z, 0.102, 0.85 + Math.sin(i) * 0.14, 0.449, col)
    block(x, 1.16, z, 0.098, 0.272, 0.58, col)
  }
}

export function landmarks(batch, labels, origin, id, edge) {
  const { block, face, at } = origin
  const text = (u, y, v, w, h, label, bg, fg = '#fff') =>
    labels.push({ points: face(u, y, v, w, h), text: label, bg, fg })
  if (id === 1336 && edge === 10) {
    text(2.88, 3.11, 1.191, 4.81, 0.83, 'VakıfBank', '#ea9419')
    text(-3.96, 11.64, 0.809, 5.34, 0.88, 'VakıfBank', '#d7dedf', '#495e6a')
    text(-3.91, 8.48, 0.815, 7.53, 0.73, 'Hayallerinizi bizimle paylaşın.', '#d7dedf', '#516272')
    for (let i = 0; i < 9; i++) {
      const h = 1.3 + Math.sin(i * 1.51) * 0.88
      block(
        -7.2 + i * 0.79,
        3.54 + h / 2,
        0.81,
        0.693,
        h,
        0.034,
        [0x83adaf, 0xeca143, 0x738fa4, 0x93b9bf][i % 4],
      )
    }
    for (const [u, h] of [
      [-6.39, 6.82],
      [7.47, 4.88],
    ]) {
      block(u, 0.185, 2.35, 3.01, 0.41, 2.2, 0x955d50)
      block(u, 0.41, 2.35, 3.13, 0.1, 2.31, 0xc7b7a0)
      block(u, 0.5, 2.35, 2.89, 0.14, 2.09, 0x5c7837)
      spruce(batch, origin, u, 2.35, h)
      for (let i = -6; i <= 6; i++) block(u + i * 0.239, 0.63, 3.56, 0.036, 0.86, 0.034, 0xeae8dc)
      block(u, 1.039, 3.56, 2.98, 0.048, 0.052, 0xe4e3d7)
    }
  }
  if (id === 613 && edge === 1) {
    const u = -5.07
    block(u, 2.86, 0.54, 9.56, 0.91, 1.18, 0xc7131a)
    text(u, 2.86, 1.141, 9.47, 0.865, 'vodafone', '#c50916')
    labels.push({
      points: [
        at(-9.87, 2.41, 0.02),
        at(-9.87, 2.41, 1.14),
        at(-9.87, 3.31, 1.14),
        at(-9.87, 3.31, 0.02),
      ],
      text: 'vodafone',
      bg: '#c50916',
      fg: 'white',
    })
    text(-6.39, 3.93, 0.147, 4, 0.72, 'ANGORA GRUP', '#191e22', '#d6bd83')
    for (const k of [-1, 1]) {
      block(u + 3.68 * k, 0.72, 1.25, 0.83, 1.43, 0.18, 0xf3f0ea)
      block(u + 3.68 * k, 0.081, 1.25, 1, 0.154, 0.73, 0x54565a)
      text(u + 3.68 * k, 1.19, 1.356, 0.8, 0.32, '4.5G', '#d71612')
      for (let i = 0; i < 3; i++)
        block(u + 3.68 * k, 0.38 + i * 0.235, 1.35, 0.59, 0.147, 0.03, 0x83868c)
      block(u + 4.22 * k, 0.56, 2.65, 0.17, 1.12, 0.17, 0xd24229)
      block(u + 4.22 * k, 0.89, 2.65, 0.185, 0.105, 0.184, 0x33383e)
    }
  }
  if (id === 934 && edge === 4) {
    block(0, 2.87, 0.44, 6.9, 0.861, 0.91, 0x79452e)
    text(0, 2.87, 0.911, 6.76, 0.81, 'D&P   Perfumum', '#78442d', '#f2e3bc')
    for (const k of [-1, 1]) {
      block(k * 3.13, 1.22, 0.4, 0.24, 2.44, 0.61, 0x79452e)
      block(k * 2.31, 0.227, 2.55, 1.41, 0.454, 0.41, 0xb6aba1)
      block(k * 2.31, 0.465, 2.55, 1.34, 0.035, 0.32, 0x72594a)
    }
  }
  if (id === 1170 && edge === 1) {
    awning(batch, origin, 3.25, 8.85, 0xf1e9da)
    clothes(origin, 2.16, 1.55)
    clothes(origin, 4.36, 1.55)
  }
  if (id === 614 && edge === 1) {
    awning(batch, origin, 4, 7.78, 0xeee5d9)
    clothes(origin, 4.88, 1.61)
    text(3.76, 2.95, 0.53, 7.6, 0.63, 'MODA', '#eee6d7', '#274676')
  }
  if (id === 1685 && [16, 18, 20].includes(edge))
    awning(batch, origin, 0, edge === 16 ? 9 : 4.93, 0xe5d9c5)
}
