import { bikes } from './settings.js?v=4'
import * as T from './three/three.module.min.js'
import { box, ball, group, tube, link, mesh, sign } from './geometry.js?v=4'
const dark = 0x1b1b26,
  denim = 0x24314a,
  white = 0xfff2d7,
  skin = 0xe6a072,
  silver = 0x99a6ae
const glass = new T.MeshStandardMaterial({ color: 0x286f90, roughness: 0.18, metalness: 0.3 })
const reflective = new T.MeshBasicMaterial({ color: 0xffeab5 })
const tail = new T.MeshBasicMaterial({ color: 0xff3021 })
const tyre = new T.TorusGeometry(0.245, 0.083, 10, 28)
export function person(parent, color, mode = 'pedestrian') {
  const root = group(parent)
  const riding = mode === 'ride',
    courier = riding || mode === 'walk'
  const torso = group(root, 0, riding ? 0.84 : 0.9, riding ? 0.02 : 0)
  if (riding) torso.rotation.x = -0.27
  const jacket = new T.MeshStandardMaterial({ color })
  ball(torso, jacket, 0, 0.305, 0, 0.247, 0.383, 0.163)
  ball(torso, jacket, 0, 0.47, 0, 0.285, 0.162, 0.159)
  ball(torso, denim, 0, 0.015, 0, 0.215, 0.15, 0.165)
  tube(torso, skin, 0, 0.64, 0, 0.085, 0.21)
  const head = group(torso, 0, 0.813, 0)
  if (courier) {
    head.rotation.x = riding ? 0.23 : 0
    ball(head, dark, 0, 0.015, 0, 0.198, 0.226, 0.213)
    ball(head, jacket, 0, 0.045, 0.006, 0.204, 0.216, 0.216)
    ball(head, dark, 0, 0.09, 0.015, 0.065, 0.18, 0.226)
    ball(head, glass, 0, 0.008, -0.084, 0.207, 0.133, 0.183)
    ball(head, dark, 0, -0.108, -0.059, 0.183, 0.105, 0.187)
    box(head, reflective, 0, -0.014, 0.217, 0.13, 0.026, 0.008)
    for (const side of [-1, 1]) ball(head, dark, 0.197 * side, 0, 0, 0.024, 0.069, 0.076)
    box(torso, dark, 0, 0.39, 0.126, 0.39, 0.205, 0.081)
    box(torso, reflective, 0, 0.39, 0.17, 0.375, 0.038, 0.01)
    box(torso, reflective, 0, 0.18, 0.148, 0.31, 0.031, 0.014)
  } else {
    ball(head, skin, 0, 0, 0, 0.151, 0.188, 0.141)
    ball(head, dark, 0, 0.101, 0.025, 0.165, 0.14, 0.158)
    for (const side of [-1, 1]) ball(head, dark, 0.063 * side, 0.008, -0.13, 0.016, 0.021, 0.009)
    if (mode === 'chef') {
      tube(head, white, 0, 0.21, 0, 0.161, 0.16)
      ball(head, white, 0, 0.29, 0, 0.208, 0.117, 0.19)
      box(torso, white, 0, 0.28, -0.15, 0.295, 0.51, 0.036)
    }
  }
  const limbs = []
  for (const side of [-1, 1]) {
    const leg = group(root, 0.128 * side, riding ? 0.85 : 0.89, 0)
    const arm = group(torso, side * 0.228, 0.49, 0)
    const knee = riding ? [side * 0.09, -0.23, -0.31] : [0, -0.42, 0.025]
    const foot = riding ? [side * 0.088, -0.55, -0.126] : [0, -0.797, 0.024]
    link(leg, denim, [0, 0, 0], knee, 0.106)
    ball(leg, denim, ...knee, 0.108, 0.11, 0.108)
    link(leg, denim, knee, foot, 0.086)
    ball(leg, dark, foot[0], foot[1], foot[2] - 0.054, 0.103, 0.088, 0.171)
    const elbow = riding ? [side * 0.111, -0.225, -0.081] : [side * 0.064, -0.298, 0]
    const hand = riding ? [side * 0.11, -0.15, -0.407] : [side * 0.071, -0.564, -0.072]
    link(arm, jacket, [0, 0, 0], elbow, 0.086)
    ball(arm, jacket, 0, 0, 0, 0.091, 0.098, 0.1)
    ball(arm, dark, ...elbow, 0.083, 0.084, 0.086)
    link(arm, courier ? dark : jacket, elbow, hand, 0.069)
    ball(arm, courier ? dark : skin, ...hand, 0.076, 0.089, 0.081)
    limbs.push({ leg, arm, side })
  }
  function stride(t, moving, held = false) {
    const wave = moving ? Math.sin(t * 0.012) : 0
    torso.position.y = 0.9 + Math.abs(wave) * 0.035
    for (const { leg, arm, side } of limbs) {
      leg.rotation.x = side * wave * 0.5
      arm.rotation.x = held && side === 1 ? 0.75 : -side * wave * 0.41
    }
  }
  return { root, jacket, head, limbs, torso, stride }
}

// Cross-sections run fore to aft. Each shell has its own nose, seat and fairing profile.
function bodywork(root, paint) {
  const variants = []
  const screen = new T.MeshStandardMaterial({
    color: 0x1e3443,
    roughness: 0.16,
    metalness: 0.2,
    transparent: true,
    opacity: 0.72,
    side: T.DoubleSide,
  })
  const accents = [0x323742, 0x24252a, 0x28272b, 0x133443, 0xdfeaff]
  function shell(parent, material, sections) {
    const vertices = [],
      index = []
    sections.forEach(([z, y, w, h], i) => {
      for (let j = 0; j < 10; j++) {
        const angle = ((j + 0.5) * Math.PI) / 5
        vertices.push(w * Math.cos(angle), y + h * Math.sin(angle), z)
        if (i === 0) continue
        const a = (i - 1) * 10 + j,
          b = (i - 1) * 10 + ((j + 1) % 10)
        index.push(a, b, a + 10, a + 10, b, b + 10)
      }
    })
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
    geo.setIndex(index)
    geo.computeVertexNormals()
    mesh(parent, geo, material, 0, 0, 0)
  }
  bikes.forEach(({ style, name }, i) => {
    const g = group(root),
      pcx = style === 'pcx',
      scoot = pcx || style === 'dio',
      sport = style === 'sport',
      ns = style === 'naked'
    variants.push(g)
    shell(g, paint, [
      [0.04, 0.56, 0.01, 0.01],
      [0.17, 0.62, 0.234, 0.166],
      [0.55, 0.7, 0.283, 0.135],
      [0.86, 0.74, 0.198, 0.091],
      [1, 0.77, 0.01, 0.015],
    ])
    const seat = ball(g, dark, 0, 0.808, 0.258, 0.266, 0.093, scoot ? 0.498 : 0.416)
    if (!scoot) seat.rotation.x = -0.14
    if (scoot) {
      box(g, dark, 0, 0.314, -0.112, 0.47, 0.08, 0.694)
      shell(g, paint, [
        [-0.938, 0.86, 0.01, 0.02],
        [-0.802, 0.89, 0.268, 0.171],
        [-0.63, 0.78, 0.32, 0.342],
        [-0.486, 0.675, 0.27, 0.398],
        [-0.29, 0.393, 0.198, 0.098],
        [-0.24, 0.347, 0.03, 0.016],
      ])
      if (pcx) {
        shell(g, screen, [
          [-0.829, 1.021, 0.195, 0.023],
          [-0.702, 1.148, 0.214, 0.032],
          [-0.628, 1.25, 0.169, 0.01],
        ])
        shell(g, dark, [
          [-0.48, 0.43, 0.182, 0.075],
          [-0.21, 0.424, 0.125, 0.136],
          [0.22, 0.531, 0.195, 0.14],
        ])
      }
    } else {
      shell(g, paint, [
        [-0.58, 0.825, 0.06, 0.03],
        [-0.415, 0.897, 0.254, 0.174],
        [-0.245, 0.89, 0.262, 0.154],
        [-0.08, 0.817, 0.13, 0.079],
      ])
      box(g, dark, 0, 0.51, -0.028, 0.345, 0.398, 0.426)
      for (let j = 0; j < 5; j++) box(g, 0x666773, 0, 0.55 + j * 0.036, -0.12, 0.385, 0.018, 0.29)
      tube(g, 0x434650, 0, 0.435, 0.064, 0.132, 0.415).rotation.z = Math.PI / 2
      if (sport) {
        shell(g, paint, [
          [-1.02, 0.911, 0.02, 0.02],
          [-0.915, 0.927, 0.223, 0.132],
          [-0.685, 0.915, 0.322, 0.214],
          [-0.49, 0.78, 0.275, 0.287],
          [-0.282, 0.51, 0.235, 0.21],
          [-0.09, 0.388, 0.201, 0.075],
        ])
        shell(g, screen, [
          [-0.938, 1.03, 0.142, 0.023],
          [-0.76, 1.16, 0.185, 0.037],
          [-0.64, 1.261, 0.165, 0.008],
        ])
      } else {
        shell(g, paint, [
          [-0.844, 0.925, 0.05, 0.03],
          [-0.742, 0.942, ns ? 0.19 : 0.22, 0.167],
          [-0.591, 0.949, 0.142, 0.152],
        ])
        box(g, dark, 0, 0.353, -0.113, 0.42, 0.093, 0.455)
      }
    }
    for (const side of [-1, 1]) {
      const stripe = box(g, accents[i], side * 0.253, 0.696, 0.51, 0.033, 0.052, 0.381)
      stripe.rotation.x = -0.17
      const lamp = ball(
        g,
        reflective,
        side * (sport ? 0.124 : ns ? 0.057 : 0.117),
        scoot ? 0.897 : 0.933,
        sport ? -0.946 : scoot ? -0.869 : -0.803,
        pcx ? 0.141 : 0.087,
        pcx ? 0.034 : 0.048,
        0.045,
      )
      lamp.rotation.z = side * (pcx ? 0.34 : sport ? 0.48 : -0.16)
      if (!scoot) {
        const cover = box(
          g,
          paint,
          side * 0.209,
          sport ? 0.515 : 0.726,
          sport ? -0.247 : -0.27,
          0.06,
          sport ? 0.38 : 0.21,
          sport ? 0.46 : 0.287,
        )
        cover.rotation.x = sport ? -0.39 : -0.46
        link(
          g,
          ns ? 0x393942 : 0x999999,
          [side * 0.178, 0.39, 0.072],
          [side * 0.21, 0.773, -0.361],
          0.024,
        )
        box(g, dark, side * 0.24, 0.31, -0.06, 0.115, 0.045, 0.091)
      } else box(g, dark, side * 0.23, 0.317, -0.092, 0.062, 0.064, 0.53)
      sign(
        g,
        name.toLocaleUpperCase('tr'),
        side * 0.272,
        0.748,
        0.48,
        0.355,
        0.057,
        '#17202b',
        '#f5f4ee',
      ).rotation.y = (side * Math.PI) / 2
      const rear = box(g, tail, side * 0.134, 0.762, 0.93, 0.229, 0.061, 0.04)
      rear.rotation.z = side * (pcx ? 0.37 : 0.14)
    }
  })
  return variants
}

export function motorcycle(parent) {
  const root = group(parent)
  const paint = new T.MeshStandardMaterial({ color: 0xff431b, roughness: 0.25, metalness: 0.23 })
  const brand = new T.MeshStandardMaterial({ color: 0xff7316 })
  const wheels = []
  for (const z of [-0.697, 0.697]) {
    const wheel = group(root, 0, 0.326, z)
    mesh(wheel, tyre, dark, 0, 0, 0).rotation.y = Math.PI / 2
    tube(wheel, 0x505059, 0, 0, 0, 0.2, 0.13).rotation.z = Math.PI / 2
    tube(wheel, dark, 0, 0, 0, 0.165, 0.14).rotation.z = Math.PI / 2
    tube(wheel, silver, 0, 0, 0, 0.052, 0.19).rotation.z = Math.PI / 2
    for (let i = 0; i < 5; i++) {
      const angle = (i * Math.PI) / 5
      box(wheel, silver, 0, 0, 0, 0.15, 0.023, 0.35).rotation.x = angle
    }
    wheels.push(wheel)
  }
  const variants = bodywork(root, paint)
  ball(root, paint, 0, 0.624, -0.701, 0.169, 0.088, 0.309)
  box(root, dark, 0, 0.527, 0.967, 0.156, 0.41, 0.055).rotation.x = -0.2
  box(root, tail, 0, 0.74, 0.946, 0.35, 0.097, 0.046)
  sign(root, '06  BK  726', 0, 0.555, 1.012, 0.3, 0.106, '#fff8e5', '#1a2034')
  box(root, dark, 0, 0.948, 0.67, 0.595, 0.07, 0.697)
  const bin = group(root, 0, 0.98, 0.669)
  box(bin, brand, 0, 0.268, 0, 0.65, 0.536, 0.621)
  const lid = group(bin, 0, 0.54, -0.307)
  box(lid, dark, 0, 0.015, 0.304, 0.685, 0.069, 0.671)
  box(lid, brand, 0, 0.052, 0.304, 0.673, 0.033, 0.663)
  box(bin, dark, 0, 0.045, 0, 0.667, 0.076, 0.631)
  box(bin, reflective, 0, 0.13, 0, 0.66, 0.045, 0.63)
  const logo = sign(bin, '', 0, 0.323, 0.316, 0.55, 0.166)
  const light = box(bin, dark, 0, 0.486, 0.324, 0.14, 0.043, 0.023)
  const bar = group(root, 0, 1.084, -0.586)
  box(bar, dark, 0, 0, 0, 0.864, 0.054, 0.061)
  ball(bar, paint, 0, 0.005, 0, 0.27, 0.151, 0.135)
  box(bar, 0x132236, 0, 0.044, 0.097, 0.319, 0.136, 0.08).rotation.x = -0.44
  const dash = sign(bar, '0', 0, 0.075, 0.146, 0.257, 0.1, '#0d2334', '#adf9fe')
  dash.rotation.x = -0.47
  ball(bar, reflective, 0, 0.013, -0.111, 0.16, 0.078, 0.068)
  for (const side of [-1, 1]) {
    link(root, silver, [0.106 * side, 0.336, -0.69], [0.106 * side, 0.99, -0.491], 0.038)
    link(root, dark, [side * 0.13, 0.33, 0.69], [side * 0.146, 0.48, 0.15], 0.06)
    box(root, 0xff8411, side * 0.217, 0.741, 0.913, 0.079, 0.068, 0.079)

    link(bar, silver, [side * 0.249, 0, 0], [side * 0.378, 0.192, -0.06], 0.014)
    ball(bar, dark, 0.398 * side, 0.203, -0.059, 0.124, 0.067, 0.047)
    ball(bar, glass, 0.398 * side, 0.203, -0.037, 0.113, 0.058, 0.039)
    box(bar, dark, 0.361 * side, 0, 0, 0.171, 0.065, 0.068)
  }
  link(root, dark, [0.248, 0.275, 0.36], [0.273, 0.39, 0.95], 0.074)
  link(root, silver, [0.255, 0.295, 0.54], [0.27, 0.383, 0.92], 0.085)
  const gloves = group(root)
  for (const side of [-1, 1]) {
    ball(gloves, dark, side * 0.353, 1.12, -0.58, 0.096, 0.066, 0.086)
    link(gloves, dark, [side * 0.35, 1.1, -0.57], [side * 0.38, 1.045, -0.255], 0.073)
    link(gloves, brand, [side * 0.36, 1.08, -0.47], [side * 0.45, 0.94, -0.033], 0.083)
  }
  let lastCompany = '',
    lastSpeed = -1
  function update(s, company, anim, speed, time) {
    gloves.visible = s.camera === 2 && s.riding
    variants.forEach((g, i) => (g.visible = s.bike === i))
    paint.color.set(bikes[s.bike].color)
    light.material = s.cargo ? reflective : tail
    if (company.name !== lastCompany) {
      lastCompany = company.name
      brand.color.set(company.color)
      const tex = logo.material.map,
        ctx = tex.image.getContext('2d')
      ctx.fillStyle = company.color
      ctx.fillRect(0, 0, 512, 128)
      ctx.fillStyle = 'white'
      ctx.font = '100px Race, sans-serif'
      ctx.textAlign = 'center'
      ctx.fillText(company.name, 256, 64, 502)
      tex.needsUpdate = true
    }
    if (speed !== lastSpeed) {
      lastSpeed = speed
      const tex = dash.material.map,
        ctx = tex.image.getContext('2d')
      ctx.fillStyle = '#10222c'
      ctx.fillRect(0, 0, 512, 128)
      ctx.fillStyle = '#99fff6'
      ctx.font = '95px Race,sans-serif'
      ctx.fillText(speed + ' km/sa', 256, 68)
      tex.needsUpdate = true
    }
    if (s.moving && s.riding) for (const w of wheels) w.rotation.x = (-time * 0.001 * speed) / 1.18
    const opening = ['load', 'unload'].includes(anim?.kind)
    lid.rotation.x = opening ? -1.5 * Math.sin(anim.progress * Math.PI) : 0
  }
  return { root, update }
}
export function parcel(parent) {
  const pack = group(parent)
  box(pack, 0xc07832, 0, 0.15, 0, 0.33, 0.31, 0.245)
  box(pack, 0xfba64a, 0, 0.3, 0, 0.34, 0.065, 0.25)
  for (const side of [-1, 1]) {
    box(pack, white, 0, 0.161, side * 0.125, 0.145, 0.143, 0.009)
    box(pack, 0xee4119, 0, 0.201, side * 0.132, 0.117, 0.037, 0.009)
    box(pack, 0x734033, side * 0.07, 0.379, 0, 0.017, 0.107, 0.025)
  }
  box(pack, 0x734033, 0, 0.429, 0, 0.15, 0.019, 0.025)
  return pack
}
