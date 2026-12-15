import * as T from './three/three.module.min.js'
import { cityScene } from './city.js?v=3'
import { interiors } from './interiors.js?v=3'
import { person, motorcycle, parcel } from './models.js'
import { point, clamp, distance, bearing, ahead, obstructed, doors } from './world.js?v=3'
import { mesh, group, texture } from './geometry.js'

export const cameras = ['Takip', 'Geniş açı', 'Kask']
export const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
const v = (p, height = 0) => new T.Vector3(p.x, height, p.y)
function environment(scene) {
  const sky = new T.Mesh(
    new T.SphereGeometry(370, 32, 20),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 dir;
  void main(){
   vec3 d=normalize(dir);
   float sun=max(0.,dot(d,normalize(vec3(0.46,.65,-.6))));
   vec3 c=mix(vec3(.98,.84,.65),vec3(.12,.53,.94),smoothstep(-.08,.55,d.y));
   c+=pow(sun,17.)*vec3(.56,.29,.09)+pow(sun,740.)*2.;
   gl_FragColor=vec4(c,1.);
   #include <colorspace_fragment>
  }`,
    }),
  )
  scene.add(sky)
  const fill = new T.HemisphereLight(0xfff7ef, 0xe1d1bd, 1.84)
  const sun = new T.DirectionalLight(0xffe6bd, 2.11)
  sun.castShadow = true
  Object.assign(sun.shadow.camera, { left: -33, right: 33, bottom: -33, top: 33, near: 1, far: 175 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(1024, 1024)
  sun.shadow.bias = -0.00034
  sun.shadow.normalBias = 0.034
  scene.add(sun, fill, sun.target)
  scene.fog = new T.FogExp2(0xf6e5cc, 0.0105)
  return (s, camera) => {
    sky.position.copy(camera.position)
    sky.visible = s.scene === 'city'
    const x = Math.round(s.x),
      z = Math.round(s.y)
    sun.position.set(x + 38, 62, z - 34)
    sun.target.position.set(x, 0, z)
    fill.intensity = sky.visible ? 1.81 : 2.46
  }
}
function navigation(scene) {
  const geo = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(1800), 3)
  geo.setAttribute('position', positions)
  const ribbon = mesh(
    scene,
    geo,
    new T.MeshBasicMaterial({ color: 0x09d7ff, side: T.DoubleSide, transparent: true, opacity: 0.81 }),
    0,
    0,
    0,
  )
  ribbon.castShadow = false
  ribbon.frustumCulled = false
  const target = group(scene)
  const beacon = new T.MeshBasicMaterial({ color: 0xffbe02 })
  mesh(target, new T.TorusGeometry(0.8, 0.067, 8, 40), beacon, 0, 0.1, 0).rotation.x = Math.PI / 2
  mesh(target, new T.ConeGeometry(0.29, 0.55, 5), beacon, 0, 2.4, 0).rotation.z = Math.PI
  return (s, line, time, anim) => {
    target.visible = ribbon.visible = line.length > 0 && !anim
    if (!target.visible) return
    target.position.copy(v(line.at(-1), 0.07 * Math.sin(time * 0.005)))
    target.scale.setScalar(s.scene === 'city' ? 1 : 0.61)
    let a = s,
      index = 0
    const size = s.riding ? 0.19 : 0.087
    for (const b of line) {
      const d = distance(a, b) || 1,
        dx = ((a.y - b.y) * size) / d,
        dz = ((b.x - a.x) * size) / d
      for (const [p, sign] of [
        [a, 1],
        [a, -1],
        [b, 1],
        [b, 1],
        [a, -1],
        [b, -1],
      ])
        positions.setXYZ(index++, p.x + sign * dx, 0.067, p.y + sign * dz)
      if (index >= positions.count - 6) break
      a = b
    }
    positions.needsUpdate = true
    geo.setDrawRange(0, index)
  }
}
function setup(canvas) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(58, 1, 0.055, 420)
  scene.background = new T.Color(0x414757)
  const sky = environment(scene)
  const world = cityScene(scene),
    rooms = interiors(scene)
  const navigate = navigation(scene)
  const rider = person(scene, 0xff5c19, 'ride'),
    walker = person(scene, 0xff5c19, 'walk')
  const bike = motorcycle(scene),
    pack = parcel(scene)
  const shade = mesh(
    scene,
    new T.PlaneGeometry(1.7, 3),
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: texture(64, 64, (ctx) => {
        const g = ctx.createRadialGradient(32, 32, 6, 32, 32, 32)
        g.addColorStop(0, '#191120a8')
        g.addColorStop(1, '#16142700')
        ctx.fillStyle = g
        ctx.fillRect(0, 0, 64, 64)
      }),
    }),
    0,
    0,
    0,
  )
  shade.rotation.x = -Math.PI / 2
  shade.castShadow = false
  let heading = null,
    drag = null,
    pitch = 0,
    yaw = 0,
    prevScene = '',
    lastTime = 0
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId)
    drag = [e.clientX, e.clientY]
  }
  canvas.onlostpointercapture = () => (drag = null)
  canvas.onpointermove = (e) => {
    if (!drag) return
    yaw -= (e.clientX - drag[0]) * 0.008
    pitch = clamp(pitch + (e.clientY - drag[1]) * 0.005, -0.32, 0.45)
    drag = [e.clientX, e.clientY]
  }
  function positionCamera(s, line, anim, dt) {
    const outside = s.scene === 'city',
      helmet = s.riding && s.camera === 2
    const portrait = camera.aspect < 1
    if (heading === null || prevScene !== s.scene) {
      heading = s.heading
      yaw = 0
      pitch = 0
    }
    prevScene = s.scene
    if (!drag && s.moving) {
      pitch *= Math.exp(-dt * 6)
      yaw *= Math.exp(-dt * 6)
    }
    heading += turn(heading, s.heading) * (1 - Math.exp(-dt * (helmet ? 16 : 7)))
    camera.fov = portrait ? 67 : 56
    let eye, focus
    if (anim?.kind === 'lift') {
      eye = new T.Vector3(0, 1.6, portrait ? 5.6 : 5)
      focus = new T.Vector3(0, 1.6, 0)
    } else if (!outside) {
      const d = portrait ? (s.scene === 'shop' ? 10.7 : 9.45) : 5.65
      const pos = point(s.x * 0.64, s.y * 0.43)
      eye = v(ahead(pos, yaw, -d * 0.84), d * 0.68)
      focus = v(pos, 0.72)
    } else if (helmet) {
      const h = s.heading
      eye = v(ahead(s, h, -0.18), 1.52)
      const angle = 0.25 + pitch
      focus = v(ahead(eyeToPoint(eye), heading + yaw, 6), eye.y - 6 * Math.tan(angle))
      camera.fov = portrait ? 92 : 74
    } else {
      const loading =
        ['load', 'unload'].includes(anim?.kind) ||
        (!s.riding &&
          !line.length &&
          (s.stage === 'load' || (s.stage === 'deliver' && distance(s, s.park) < 2)))
      const wide = s.riding && s.camera === 1
      const h = loading ? s.parkAngle + Math.PI * 0.7 : heading + yaw
      const pos = loading ? point((s.x + s.park.x) / 2, (s.y + s.park.y) / 2) : s
      const length = loading ? 4 : wide ? 8.6 : s.riding ? 4.85 : 4.35
      const rise = loading ? 2.4 : wide ? 5.36 : s.riding ? 2.48 : 2.26
      let d = length * (portrait ? 1.07 : 1)
      for (let t = 0.34; t < d; t += 0.22) {
        const p = ahead(pos, h, -t)
        if (obstructed(p.x, p.y, 0.26)) {
          d = Math.max(0.18, t - 0.23)
          break
        }
      }
      eye = v(ahead(pos, h, -d), Math.max(1.36, rise + pitch * d))
      focus = v(
        ahead(pos, h, loading ? 0 : s.riding ? 2.69 : 0.55),
        loading ? 1.02 : s.riding ? 1.12 : 1.36,
      )
      if (d < 1.14) {
        if (s.riding) rider.root.visible = false
        else walker.root.visible = false
      }
    }
    camera.position.copy(eye)
    camera.lookAt(focus)
    camera.updateProjectionMatrix()
  }
  function eyeToPoint(eye) {
    return point(eye.x, eye.z)
  }
  return function render(s, company, line, time, anim) {
    const dt = clamp((time - lastTime) / 1000, 0, 0.1)
    lastTime = time
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    const ratio = Math.min(window.devicePixelRatio, 1.5, Math.sqrt(1250000 / (w * h)))
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
    }
    camera.aspect = w / h
    const city = s.scene === 'city'
    world.city.visible = city
    if (city) world.update(s, time)
    rooms(s, anim)
    const parked = s.riding ? s : s.park
    bike.root.visible = shade.visible = city
    bike.root.position.copy(v(parked))
    bike.root.rotation.y = -(s.riding ? s.heading : s.parkAngle)
    shade.position.copy(v(parked, 0.042))
    shade.rotation.order = 'YXZ'
    shade.rotation.y = bike.root.rotation.y
    bike.update(s, company, anim, Math.round(Math.abs(s.velocity) * 3.6), time)
    rider.root.visible = s.riding && s.camera !== 2
    rider.root.position.copy(v(s))
    rider.root.rotation.y = -s.heading
    rider.root.rotation.z = bike.root.rotation.z = s.riding ? s.lean : 0
    walker.root.visible = !s.riding
    walker.root.position.copy(anim?.kind === 'lift' ? new T.Vector3() : v(s))
    walker.root.rotation.y = anim?.kind === 'lift' ? Math.PI : -s.heading
    walker.stride(time, s.moving, s.held)
    for (const model of [rider, walker]) model.jacket.color.set(company.color)
    pack.visible = Boolean(s.held || s.stage === 'pickup' || (anim && anim.kind !== 'lift'))
    if (pack.visible) {
      const hand = v(ahead(ahead(s, s.heading, 0.41), s.heading + Math.PI / 2, 0.29), 0.69)
      const desk = new T.Vector3(0, 1.14, -2.23)
      const cargo = v(ahead(s.park, s.parkAngle, -0.67), 1.18)
      const customer = v(doors[s.order.door], 0.89).add(new T.Vector3(0.4, 0, -0.48))
      const pair = {
        load: [hand, cargo],
        unload: [cargo, hand],
        give: [hand, customer],
        pickup: [desk, hand],
      }[anim?.kind]
      if (pair) {
        pack.position.lerpVectors(...pair, anim.progress)
        pack.position.y += Math.sin(anim.progress * Math.PI) * 0.84
      } else pack.position.copy(s.held ? hand : desk)
    }
    navigate(s, line, time, anim)
    positionCamera(s, line, anim, dt)
    sky(s, camera)
    renderer.render(scene, camera)
  }
}
let render
export function draw(canvas, ...args) {
  render ??= setup(canvas)
  render(...args)
}
