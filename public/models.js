import { config, bikes } from './settings.js?v=12'
import * as T from './three/three.module.min.js'
import { texture, Batch, box, ball, group, tube, link, mesh, sign } from './geometry.js?v=12'
const dark = 0x1b1b26,
  denim = 0x24314a,
  white = 0xfff2d7,
  skin = 0xe6a072,
  silver = 0x99a6ae
const glass = new T.MeshStandardMaterial({ color: 0x286f90, roughness: 0.18, metalness: 0.3 })
const reflective = new T.MeshBasicMaterial({ color: 0xffeab5 })
const lensColor = new T.Color(0xfff7d9)
const headlight = new T.MeshBasicMaterial({ color: 0xb3c2cf })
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
  let helmet, face
  if (courier) {
    helmet = group(head)
    head.rotation.x = riding ? 0.23 : 0
    ball(helmet, dark, 0, 0.015, 0, 0.198, 0.226, 0.213)
    const shell = new T.MeshStandardMaterial({ color: 0x272a35, metalness: 0.34, roughness: 0.21 })
    ball(helmet, shell, 0, 0.045, 0.006, 0.204, 0.216, 0.216)
    ball(helmet, jacket, 0, 0.09, 0.015, 0.065, 0.18, 0.226)
    ball(helmet, glass, 0, 0.008, -0.084, 0.207, 0.133, 0.183)
    ball(helmet, dark, 0, -0.108, -0.059, 0.183, 0.105, 0.187)
    for (const k of [-1, 1]) {
      box(helmet, 0x11131b, k * 0.076, 0.104, 0.184, 0.049, 0.022, 0.041).rotation.z = k * 0.32
      box(torso, reflective, k * 0.214, 0.465, 0.071, 0.051, 0.082, 0.059).rotation.z = k * 0.43
    }
    box(helmet, reflective, 0, -0.014, 0.217, 0.13, 0.026, 0.008)
    for (const side of [-1, 1]) ball(helmet, dark, 0.197 * side, 0, 0, 0.024, 0.069, 0.076)
    box(torso, dark, 0, 0.39, 0.126, 0.39, 0.205, 0.081)
    box(torso, reflective, 0, 0.39, 0.17, 0.375, 0.038, 0.01)
    box(torso, reflective, 0, 0.18, 0.148, 0.31, 0.031, 0.014)
  }
  if (!courier || !riding) {
    face = group(head)
    face.visible = !courier
    ball(face, skin, 0, 0, 0, 0.151, 0.188, 0.141)
    ball(face, dark, 0, 0.101, 0.025, 0.165, 0.14, 0.158)
    for (const side of [-1, 1]) ball(face, dark, 0.063 * side, 0.008, -0.13, 0.016, 0.021, 0.009)
    if (mode === 'chef') {
      tube(face, white, 0, 0.21, 0, 0.161, 0.16)
      ball(face, white, 0, 0.29, 0, 0.208, 0.117, 0.19)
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
    const shin = group(leg, ...knee)
    const ankle = foot.map((v, i) => v - knee[i])
    link(shin, denim, [0, 0, 0], ankle, 0.086)
    ball(shin, dark, ankle[0], ankle[1], ankle[2] - 0.054, 0.103, 0.088, 0.171)
    const elbow = riding ? [side * 0.111, -0.225, -0.081] : [side * 0.064, -0.298, 0]
    const hand = riding ? [side * 0.11, -0.15, -0.407] : [side * 0.071, -0.564, -0.072]
    link(arm, jacket, [0, 0, 0], elbow, 0.086)
    ball(arm, jacket, 0, 0, 0, 0.091, 0.098, 0.1)
    ball(arm, dark, ...elbow, 0.083, 0.084, 0.086)
    const forearm = group(arm, ...elbow)
    const wrist = hand.map((v, i) => v - elbow[i])
    link(forearm, courier ? dark : jacket, [0, 0, 0], wrist, 0.069)
    ball(forearm, courier ? dark : skin, ...wrist, 0.076, 0.089, 0.081)
    limbs.push({ leg, arm, shin, forearm, side })
  }
  function stride(t, moving, held = false) {
    const wave = moving ? Math.sin(t * 0.012) : 0
    torso.position.set(0, 0.9 + Math.abs(wave) * 0.035, 0)
    torso.rotation.set(0, 0, 0)
    head.rotation.set(0, 0, 0)
    for (const { leg, arm, side, shin, forearm } of limbs) {
      leg.position.set(side * 0.128, riding ? 0.85 : 0.89, 0)
      leg.rotation.set(0, 0, 0)
      arm.rotation.set(0, 0, 0)
      shin.rotation.x = -Math.max(0, -side * wave) * 0.42
      forearm.rotation.x = moving ? 0.28 : 0
      leg.rotation.x = side * wave * 0.5
      arm.rotation.x = held && side === 1 ? 0.75 : -side * wave * 0.41
    }
  }
  return { root, jacket, head, helmet, face, limbs, torso, stride }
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
        headlight,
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

// Rounded polymer mouldings and a separate retroreflective back panel.
function mould(root, material, x, y, z, w, h, d, r) {
  const path = new T.Shape()
  const l = -w / 2 + r,
    b = -h / 2 + r
  path.moveTo(l, b - r)
  path.lineTo(-l, b - r)
  path.quadraticCurveTo(-l + r, b - r, -l + r, b)
  path.lineTo(-l + r, -b)
  path.quadraticCurveTo(-l + r, -b + r, -l, -b + r)
  path.lineTo(l, -b + r)
  path.quadraticCurveTo(l - r, -b + r, l - r, -b)
  path.lineTo(l - r, b)
  path.quadraticCurveTo(l - r, b - r, l, b - r)
  const geo = new T.ExtrudeGeometry(path, {
    depth: d - 0.014,
    bevelSize: 0.007,
    bevelThickness: 0.007,
    bevelSegments: 2,
    curveSegments: 4,
  })
  return mesh(root, geo, material, x, y, z - d / 2 + 0.007)
}

function cargoPanel(bin) {
  const map = texture(768, 576, () => {})
  const panel = mesh(
    bin,
    new T.PlaneGeometry(0.617, 0.46),
    new T.MeshStandardMaterial({ map, roughness: 0.68 }),
    0,
    0.277,
    0.314,
  )
  panel.castShadow = false
  return (company) => {
    const g = map.image.getContext('2d')
    g.fillStyle = company.color
    g.fillRect(0, 0, 768, 576)
    const light = g.createLinearGradient(0, 0, 0, 576)
    for (const [p, c] of [
      [0, '#0009'],
      [0.07, '#0002'],
      [0.31, '#ffffff17'],
      [0.65, '#0001'],
      [1, '#0006'],
    ])
      light.addColorStop(p, c)
    g.fillStyle = light
    g.fillRect(0, 0, 768, 576)
    g.strokeStyle = '#161925a6'
    g.lineWidth = 6
    g.beginPath()
    g.roundRect(34, 39, 700, 484, 38)
    g.stroke()
    g.strokeStyle = '#ffffff66'
    g.lineWidth = 2
    g.setLineDash([7, 4])
    g.beginPath()
    g.roundRect(43, 48, 682, 466, 32)
    g.stroke()
    g.setLineDash([])
    g.font = 'italic bold 115px Barlow, sans-serif'
    g.textAlign = 'center'
    g.fillStyle = '#fff'
    g.shadowBlur = 9
    g.shadowColor = '#0005'
    g.fillText(company.name, 384, 292, 610)
    g.shadowBlur = 0
    g.font = 'bold 28px Arial'
    g.fillText('ANKARA    /    06    •    726', 384, 362)
    g.fillStyle = '#161c24'
    g.fillRect(4, 416, 760, 77)
    for (let i = 0; i < 15; i++) {
      const x = 22 + i * 48
      g.fillStyle = i % 3 ? '#ece8d6' : '#ffd36c'
      g.beginPath()
      g.moveTo(x, 480)
      g.lineTo(x + 20, 429)
      g.lineTo(x + 55, 429)
      g.lineTo(x + 35, 480)
      g.fill()
    }
    map.needsUpdate = true
  }
}

function hardware(root, bin) {
  const metal = new T.MeshStandardMaterial({ color: 0xa7aeb5, metalness: 0.83, roughness: 0.24 })
  const plastic = new T.MeshStandardMaterial({ color: 0x161921, roughness: 0.42 })
  const lens = new T.MeshStandardMaterial({ color: 0x8e1216, emissive: 0x620006, roughness: 0.14 })
  const details = new Batch()
  for (const k of [-1, 1]) {
    details.block(0.294 * k, 0.267, 0.316, 0.024, 0.482, 0.028, 0x24232b)
    details.block(0.244 * k, 0.478, 0.323, 0.062, 0.103, 0.035, 0x171820)
    details.block(0.244 * k, 0.464, 0.345, 0.042, 0.034, 0.018, 0xc4c2b9)
    details.block(0.244 * k, 0.462, 0.356, 0.027, 0.014, 0.006, 0x313640)
    for (const j of [0, 1, 2])
      details.block(
        k * 0.325,
        0.12,
        -0.16 + 0.16 * j,
        0.018,
        0.046,
        0.116,
        j === 1 ? 0xffa930 : 0xe1e1dd,
      )
    details.block(k * 0.309, 0.114, 0.31, 0.041, 0.142, 0.046, 0x202328)
    details.block(k * 0.31, 0.115, 0.335, 0.027, 0.068, 0.011, 0xf5d588)
    link(root, metal, [k * 0.148, 0.763, 0.552], [k * 0.25, 0.922, 0.925], 0.019)
    const led = mould(root, lens, k * 0.124, 0.748, 0.962, 0.233, 0.098, 0.06, 0.031)
    led.rotation.z = k * 0.24
    for (const j of [0, 1])
      box(root, tail, k * 0.124, 0.736 + j * 0.026, 0.997, 0.175, 0.012, 0.008).rotation.z =
        k * 0.24
    box(root, plastic, k * 0.21, 0.676, 0.916, 0.125, 0.059, 0.064)
    box(root, 0xff9322, k * 0.217, 0.683, 0.952, 0.088, 0.027, 0.017)
    if (config.quality > 0) {
      const coil = []
      for (let i = 0; i <= 80; i++) {
        const a = (i * Math.PI) / 5
        coil.push(
          new T.Vector3(
            k * 0.151 + 0.04 * Math.cos(a),
            0.37 + i * 0.0041,
            0.69 - i * 0.002 + 0.04 * Math.sin(a),
          ),
        )
      }
      mesh(
        root,
        new T.TubeGeometry(new T.CatmullRomCurve3(coil), 86, 0.007, 5, false),
        metal,
        0,
        0,
        0,
      )
    }
  }
  details.build(
    bin,
    new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.48 }),
    true,
    false,
  )
  const pipe = link(root, plastic, [0.271, 0.38, 0.921], [0.276, 0.413, 0.995], 0.062)
  const cap = mesh(root, new T.RingGeometry(0.036, 0.059, 24), metal, 0.276, 0.414, 0.997)
  cap.quaternion.copy(pipe.quaternion)
  cap.rotateX(-Math.PI / 2)
  box(root, plastic, 0, 0.546, 1.007, 0.339, 0.151, 0.024)
  box(root, 0x1a53a4, -0.142, 0.55, 1.04, 0.028, 0.108, 0.012)
  box(root, reflective, 0, 0.633, 1.007, 0.084, 0.013, 0.04)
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
    if (config.quality > 0) {
      const tread = new Batch()
      for (let j = 0; j < 36; j++) {
        const a = (j * Math.PI) / 18
        for (const k of [-1, 1]) {
          const x = 0.024 * k,
            y = 0.323 * Math.cos(a),
            z = 0.323 * Math.sin(a)
          const at = (u, t) => [x + u, y - t * Math.sin(a), z + t * Math.cos(a)]
          tread.quad(
            at(-0.024, -0.008 * k),
            at(0.024, 0.008 * k),
            at(0.024, 0.008 * k + 0.006),
            at(-0.024, -0.008 * k + 0.006),
            0x090b0e,
          )
        }
      }
      tread.build(
        wheel,
        new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }),
        false,
        false,
      )
      for (const k of [-1, 1])
        mesh(
          wheel,
          new T.RingGeometry(0.104, 0.148, 28),
          new T.MeshStandardMaterial({ metalness: 0.82, color: 0xaaa9aa, roughness: 0.28 }),
          k * 0.081,
          0,
          0,
        ).rotation.y = (k * Math.PI) / 2
    }
    wheels.push(wheel)
  }
  const variants = bodywork(root, paint)
  ball(root, paint, 0, 0.624, -0.701, 0.169, 0.088, 0.309)
  box(root, dark, 0, 0.527, 0.967, 0.156, 0.41, 0.055).rotation.x = -0.2
  box(root, dark, 0, 0.749, 0.94, 0.398, 0.122, 0.062)
  sign(root, '06  BK  726', 0, 0.555, 1.033, 0.3, 0.106, '#fff8e5', '#1a2034')
  box(root, dark, 0, 0.948, 0.67, 0.595, 0.07, 0.697)
  const bin = group(root, 0, 0.98, 0.669)
  mould(bin, brand, 0, 0.268, 0, 0.636, 0.522, 0.62, 0.04)
  const lid = group(bin, 0, 0.54, -0.307)
  mould(lid, dark, 0, 0.015, 0.304, 0.676, 0.071, 0.671, 0.029)
  mould(lid, brand, 0, 0.052, 0.304, 0.648, 0.033, 0.643, 0.014)
  box(bin, dark, 0, 0.045, 0, 0.667, 0.076, 0.631)
  hardware(root, bin)
  const drawLogo = cargoPanel(bin)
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
  function update(s, company, anim, speed, time, night) {
    headlight.color.set(0xb3c2cf)
    if (s.riding) headlight.color.lerp(lensColor, night)
    gloves.visible = s.camera === 2 && s.riding
    variants.forEach((g, i) => (g.visible = s.bike === i))
    paint.color.set(bikes[s.bike].color)
    light.material = s.cargo ? reflective : tail
    if (company.name !== lastCompany) {
      lastCompany = company.name
      brand.color.set(company.color)
      drawLogo(company)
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
