import { guard } from './estate.js?v=13'
import { speak } from './speech.js?v=13'
import { walkers } from './walkers.js?v=12'
import { nightLights, darkness } from './night.js?v=13'
import { sunlight } from './shift.js?v=10'
import { justice } from './justice.js?v=13'
import { garden } from './garden.js?v=14'
import { response, vehicle } from './response.js?v=13'
import { streetPhase } from './incidents.js?v=13'
import { floorHeight } from './surfaces.js?v=12'
import { config } from './settings.js?v=12'
import { quality, reflect } from './lighting.js?v=13'
import { height, grade } from './terrain.js?v=12'
import { environment } from './weather.js?v=13'
import * as T from './three/three.module.min.js'
import { cityScene } from './city.js?v=13'
import { interiors } from './interiors.js?v=13'
import { person, motorcycle, parcel } from './models.js?v=13'
import { point, clamp, distance, bearing, ahead, obstructed, doors } from './world.js?v=13'
import { mesh, group, texture } from './geometry.js?v=12'

export const cameras = ['Takip', 'Geniş açı', 'Kask', 'Cadde']
export const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from))
const v = (p, height = 0) => new T.Vector3(p.x, height, p.y)
function navigation(scene) {
  const geo = new T.BufferGeometry()
  const positions = new T.BufferAttribute(new Float32Array(14400), 3)
  geo.setAttribute('position', positions)
  const ribbon = mesh(
    scene,
    geo,
    new T.MeshBasicMaterial({
      color: 0x09d7ff,
      side: T.DoubleSide,
      transparent: true,
      opacity: 0.81,
    }),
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
    const outside = s.scene === 'city'
    const floor = (p) => (outside ? floorHeight(p.x, p.y) : 0)
    target.position.y += floor(line.at(-1))
    let a = s,
      index = 0
    const size = s.riding ? 0.19 : 0.087
    const path = []
    for (const goal of line) {
      const p = path.at(-1) || s
      const parts = Math.ceil(distance(p, goal) / 4)
      for (let k = 1; k < parts; k++)
        path.push(point(p.x + ((goal.x - p.x) * k) / parts, p.y + ((goal.y - p.y) * k) / parts))
      path.push(goal)
    }
    for (const b of path) {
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
        positions.setXYZ(index++, p.x + sign * dx, floor(p) + 0.108, p.y + sign * dz)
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
    antialias: quality.shadow > 0,
    alpha: false,
    powerPreference: 'high-performance',
  })
  renderer.shadowMap.enabled = !!quality.shadow
  renderer.shadowMap.type = T.PCFShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(58, 1, 0.085, 800)
  scene.background = new T.Color(0x414757)
  reflect(scene)
  const sky = environment(scene)
  const lamps = nightLights(scene, canvas)
  let world
  const rooms = interiors(scene)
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
  let resolution = quality.dpr,
    slow = 0,
    frames = 0
  const trial = justice()
  let rescue,
    estate,
    crossing,
    patrol,
    lastTap = null,
    centerAfter = 0,
    heading = null,
    drag = null,
    pitch = 0,
    yaw = 0,
    prevScene = '',
    lastTime = 0
  // The canvas uses pointer events only. Suppress native flings swallowing the next HUD tap.
  canvas.addEventListener(
    'touchstart',
    (e) => {
      if (e.cancelable) e.preventDefault()
    },
    { passive: false },
  )
  canvas.onpointerdown = (e) => {
    if (drag || config.look === 'locked') return
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now(), moved: 0 }
  }
  canvas.onlostpointercapture =
    canvas.onpointercancel =
    canvas.onpointerup =
      (e) => {
        if (e.pointerId === drag?.id) {
          const now = performance.now()
          if (e.type === 'pointerup' && drag.moved < 9 && now - drag.t < 300) {
            if (
              lastTap &&
              now - lastTap.t < 360 &&
              Math.hypot(lastTap.x - drag.x, lastTap.y - drag.y) < 44
            ) {
              yaw = pitch = 0
              lastTap = null
            } else lastTap = drag
          } else lastTap = null
          drag = null
          centerAfter = performance.now() + 1600
        }
      }
  window.addEventListener('blur', () => (drag = null))
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return
    drag.moved += Math.hypot(e.clientX - drag.x, e.clientY - drag.y)
    const speed = config.sensitivity * (config.look === 'invert' ? -1 : 1)
    yaw = turn(0, yaw + (e.clientX - drag.x) * 0.008 * speed)
    if (config.look !== 'horizontal')
      pitch = clamp(pitch + (e.clientY - drag.y) * 0.007 * speed, -2.3, 1.58)
    drag.x = e.clientX
    drag.y = e.clientY
  }
  function positionCamera(s, line, anim, dt, following) {
    const outside = s.scene === 'city' || s.scene === 'estate',
      helmet = s.riding && s.camera === 2
    const portrait = camera.aspect < 1
    if (heading === null || prevScene !== s.scene) {
      heading = s.heading
      yaw = 0
      pitch = 0
    }
    if (s.pan != null) {
      drag = null
      heading = s.heading
      yaw = s.pan
      pitch = Math.abs(yaw) > 0.5 ? -0.175 : 0
      delete s.pan
    }
    prevScene = s.scene
    if (!drag && s.moving && s.riding && config.center && performance.now() > centerAfter) {
      pitch *= Math.exp(-dt * 6)
      yaw *= Math.exp(-dt * 6)
    }
    if (s.riding || !outside || (s.scene === 'estate' && following))
      heading += turn(heading, s.heading) * (1 - Math.exp(-dt * (helmet ? 16 : 7)))
    cameraBearing = heading + yaw
    camera.fov = portrait ? 63 : 53
    let eye, focus, tilt
    if (['fight', 'injured', 'meet', 'confront'].includes(s.stage)) {
      const close = s.stage === 'fight' || s.stage === 'injured'
      const fall =
        s.stage === 'injured'
          ? Math.sin((clamp((s.site.since || 0) / 1000, 0, 1) * Math.PI) / 2) ** 2
          : 0
      const weight = 0.48 - 0.35 * fall
      const center = point(guard.x + (s.x - guard.x) * weight, guard.y + (s.y - guard.y) * weight)
      cameraBearing = (close ? 0.61 + fall * 0.45 : 0.09) + yaw
      const radius = (portrait ? 8.6 : 6.7) - fall * (portrait ? 4.4 : 3.6)
      eye = v(ahead(center, cameraBearing, -radius), clamp(4.9 + pitch * 2 + fall * 2.3, 1.1, 8))
      focus = v(center, close ? 1.04 - 0.57 * fall : 1.24)
    } else if (anim?.kind === 'lift') {
      eye = new T.Vector3(0, 1.6, portrait ? 5.6 : 5)
      focus = new T.Vector3(0, 1.6, 0)
    } else if (!outside) {
      const d = portrait ? (s.scene === 'shop' ? 10.7 : 9.45) : 5.65
      const pos = point(s.x * 0.64, s.y * 0.43)
      eye = v(ahead(pos, yaw, -d * 0.84), d * 0.68)
      tilt = Math.atan2(eye.y - 0.72, d * 0.84)
      focus = v(pos, 0.72)
    } else if (s.riding && s.camera === 3) {
      eye = v(s, 2.69)
      tilt = 0.071
      focus = v(ahead(s, cameraBearing, 1), eye.y)
      camera.fov = portrait ? (s.stop === 2 || s.stop === 3 ? 98 : 81) : 65
      bike.root.visible = shade.visible = false
    } else if (helmet) {
      const h = s.heading
      eye = v(ahead(s, h, -0.18), 1.52)
      tilt = 0.25
      focus = v(ahead(eyeToPoint(eye), cameraBearing, 1), eye.y)
      camera.fov = portrait ? 92 : 74
    } else {
      const loading = ['load', 'unload'].includes(anim?.kind)
      const wide = s.riding && s.camera === 1
      const h = loading ? s.parkAngle + Math.PI * 0.7 : heading + yaw
      const pos = loading ? point((s.x + s.park.x) / 2, (s.y + s.park.y) / 2) : s
      const length = loading ? 4 : wide ? 8.6 : s.riding ? 5.35 : 4.35
      const rise = loading ? 2.4 : wide ? 5.36 : s.riding ? 2.35 : 2.26
      const arm = length * (portrait ? 1.07 : 1)
      const pivot = loading ? 1.02 : s.riding ? 1.1 : 1.36
      const lead = loading ? 0 : s.riding ? 2.69 : 0.55
      const angle = Math.atan2(rise - pivot, arm)
      if (!loading) tilt = Math.atan2(rise - pivot, arm + lead)
      const orbit = loading ? angle : clamp(angle + pitch, -0.12, 1.565)
      const radius = Math.hypot(arm, rise - pivot)
      let d = radius * Math.cos(orbit)
      for (let t = 0.34; t < d; t += 0.22) {
        const p = ahead(pos, h, -t)
        if (s.scene === 'city' && obstructed(p.x, p.y, 0.26)) {
          d = Math.max(0.18, t - 0.23)
          break
        }
      }
      eye = v(ahead(pos, h, -d), Math.max(0.48, pivot + radius * Math.sin(orbit)))
      focus = v(ahead(pos, h, lead), pivot)
      if (d < 1.14 && eye.y < 2.5) {
        if (s.riding) rider.root.visible = false
        else walker.root.visible = false
      }
    }
    if (s.scene === 'city') {
      eye.y += height(eye.x, eye.z)
      focus.y += height(focus.x, focus.z)
    }
    camera.position.copy(eye)
    camera.lookAt(focus)
    // Keep yaw continuous near the poles and avoid going under the road.
    if (tilt !== undefined) {
      const limit = Math.PI / 2 - 0.005
      pitch = clamp(pitch, -limit - tilt, limit - tilt)
      camera.rotation.set(-tilt - pitch, outside ? -cameraBearing : -yaw, 0, 'YXZ')
    }
    camera.updateProjectionMatrix()
  }
  function eyeToPoint(eye) {
    return point(eye.x, eye.z)
  }
  return function render(s, company, line, time, anim, following) {
    const dt = clamp((time - lastTime) / 1000, 0, 0.1)
    lastTime = time
    const w = canvas.clientWidth,
      h = canvas.clientHeight
    if (!w || !h) return
    // Reassess after sustained slow frames, keeping the HTML controls at native resolution.
    if (dt > 0) {
      if (dt > 0.038) slow++
      if (++frames === 90) {
        if (slow > 52) resolution = Math.max(0.85, resolution - 0.2)
        else if (slow < 4) resolution = Math.min(quality.dpr, resolution + 0.1)
        frames = slow = 0
      }
    }
    const ratio = Math.min(window.devicePixelRatio, resolution, Math.sqrt(quality.pixels / (w * h)))
    if (canvas.width !== Math.floor(w * ratio) || canvas.height !== Math.floor(h * ratio)) {
      renderer.setPixelRatio(ratio)
      renderer.setSize(w, h, false)
    }
    camera.aspect = w / h
    const incident = s.incident
    if (rescue) rescue.root.visible = false
    if (incident && !streetPhase(incident.phase)) {
      if (s.pan != null) {
        pitch = 0
        yaw = incident.phase === 'cell' && incident.kind !== 'group' ? -0.31 : 0
        drag = null
        delete s.pan
      }
      pitch = clamp(pitch, -1.69, 1.43)
      cameraBearing = yaw
      trial(renderer, camera, incident, time, yaw, pitch, company.color)
      return
    }
    const city = s.scene === 'city'
    const site = s.scene === 'estate'
    const solar = sunlight(s)
    if (site) estate ??= garden(scene)
    if (estate) estate.root.visible = site
    if (s.crossing) crossing ??= walkers(scene, 1)
    if (crossing) {
      crossing.begin()
      const p = s.crossing
      if (city && p)
        crossing.draw(p.seed, p.x, floorHeight(p.x, p.y), p.y, p.a, p.moving ? time : 0, true)
      crossing.finish()
    }
    if (s.chase) patrol ??= vehicle(scene, false)
    if (patrol) {
      patrol.root.visible = !!s.chase
      if (s.chase) {
        const p = s.chase.patrol
        patrol.root.position.set(p.x, floorHeight(p.x, p.y), p.y)
        patrol.root.rotation.y = -p.heading
        patrol.flash(time)
      }
    }
    darkness.value = city ? solar.night : 0
    // A direct estate trial can reach court and the ward without building the city.
    if (city) world ??= cityScene(scene)
    if (world) world.city.visible = city
    if (city) world.update(s, time)
    rooms(s, anim)
    const parked = s.riding ? s : site ? s.site.park : s.park
    bike.root.visible = shade.visible = city || site
    const base = city ? floorHeight(s.x, s.y) : 0
    const roadY = city ? floorHeight(parked.x, parked.y) : 0
    bike.root.position.copy(v(parked, roadY))
    bike.root.rotation.order = 'YXZ'
    bike.root.rotation.x = city
      ? Math.atan(grade(parked.x, parked.y, s.riding ? s.heading : s.parkAngle))
      : 0
    bike.root.rotation.y = -(s.riding ? s.heading : site ? s.site.angle : s.parkAngle)
    shade.position.copy(v(parked, roadY + 0.062))
    shade.rotation.order = 'YXZ'
    shade.rotation.y = bike.root.rotation.y
    shade.rotation.x = -Math.PI / 2 + bike.root.rotation.x
    bike.update(s, company, anim, Math.round(Math.abs(s.velocity) * 3.6), time, darkness.value)
    rider.root.visible = s.riding && s.camera < 2
    rider.root.position.copy(v(s, base))
    rider.root.rotation.order = 'YXZ'
    rider.root.rotation.x = bike.root.rotation.x
    rider.root.rotation.y = -s.heading
    rider.root.rotation.z = bike.root.rotation.z = s.riding ? s.lean : 0
    walker.root.visible = !s.riding
    walker.root.position.copy(anim?.kind === 'lift' ? new T.Vector3() : v(s, base))
    walker.root.rotation.y = anim?.kind === 'lift' ? Math.PI : -s.heading
    walker.stride(time, s.moving, s.held)
    walker.helmet.visible = !s.site?.allowed
    walker.face.visible = !!s.site?.allowed
    const speech = site ? estate.update(s, walker, time) : null
    for (const model of [rider, walker]) model.jacket.color.set(company.color)
    pack.visible = Boolean(s.held || s.stage === 'pickup' || (anim && anim.kind !== 'lift'))
    if (pack.visible) {
      const hand = v(ahead(ahead(s, s.heading, 0.41), s.heading + Math.PI / 2, 0.29), base + 0.69)
      const desk = new T.Vector3(0, 1.14, -2.23)
      const cargo = v(ahead(s.park, s.parkAngle, -0.67), floorHeight(s.park.x, s.park.y) + 1.18)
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
    positionCamera(s, line, anim, dt, following)
    if (incident && !incident.fled) {
      rescue ??= response(scene)
      rescue.root.visible = true
      if (incident.phase !== 'impact' || incident.ms > 720)
        rider.root.visible = walker.root.visible = bike.root.visible = shade.visible = false
      rescue.update(incident, camera, time)
    }
    sky(s, camera, time, solar)
    lamps(s, camera, base)
    speak(camera, speech)
    renderer.render(scene, camera)
  }
}
export let cameraBearing = 0
let render
export function draw(canvas, ...args) {
  render ??= setup(canvas)
  render(...args)
}
