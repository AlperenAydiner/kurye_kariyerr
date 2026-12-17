import { config } from './settings.js?v=12'
import * as T from './three/three.module.min.js'
import { scenery } from './world.js?v=13'
import { height, grade } from './terrain.js?v=12'
import { texture } from './geometry.js?v=12'

// Keep the cost independent of the number of street lamps. Bake lamp intensity and
// terrain height into a two-channel street map and render just the bulbs as points.
export const darkness = { value: 0 }
const lamps = scenery
  .filter((p) => p.kind === 'lamp' || p.kind === 'arc')
  .map((p) => {
    const arc = p.kind === 'arc'
    const x = p.x + (arc ? Math.sin(p.h) * 2.58 : 0)
    const z = p.y - (arc ? Math.cos(p.h) * 2.58 : 0)
    return { x, z, h: arc ? 6.84 : 6.67 }
  })
function streetMap() {
  const w = 1024,
    h = 1280
  const buffer = new Uint8Array(w * h * 2)
  for (const { x, z } of lamps) {
    const u = (x + 128) * 0.5,
      v = (z + 1100) * 0.5
    const base = Math.round((height(x, z) + 40) * 3)
    for (let j = Math.floor(v) - 8; j <= v + 8; j++)
      for (let i = Math.floor(u) - 8; i <= u + 8; i++) {
        const d2 = (u - i - 0.5) ** 2 + (v - j - 0.5) ** 2
        const value = Math.round(255 * Math.exp(-d2 / 13.6))
        const index = 2 * (i + j * w)
        if (value > buffer[index]) {
          buffer[index] = value
          buffer[index + 1] = base
        }
      }
  }
  const t = new T.DataTexture(buffer, w, h, T.RGFormat)
  t.minFilter = t.magFilter = T.LinearFilter
  t.needsUpdate = true
  return t
}
let atlas
export function illuminate(shader, kind) {
  shader.uniforms.darkness = darkness
  shader.uniforms.streetLights = { value: (atlas ??= streetMap()) }
  shader.vertexShader =
    'varying vec3 nightPosition;\n' +
    shader.vertexShader.replace(
      '#include <project_vertex>',
      `
    #include <project_vertex>
    vec4 localLampPoint=vec4(transformed,1.);
    #ifdef USE_INSTANCING
      localLampPoint=instanceMatrix*localLampPoint;
    #endif
    nightPosition=(modelMatrix*localLampPoint).xyz;`,
    )
  const emission = {
    window: `
      float lit=step(1.5,glassUV.x);
      float blind=0.72+0.28*smoothstep(0.,.8,glassUV.y);
      outgoingLight+=lit*darkness*blind*mix(vec3(.53,.25,.069),vec3(.32,.39,.43),step(3.5,glassUV.x));`,
    shop: 'outgoingLight+=darkness*diffuseColor.rgb*vec3(1.65,1.12,.72);',
    cars: `
      #ifdef USE_INSTANCING_COLOR
        if (plate.x < -1.5) outgoingLight+=darkness*vec3(1.8,1.74,1.36);
        else if (plate.x<-.5) outgoingLight+=darkness*vec3(1.4,.022,.005);
      #endif`,
  }
  if (kind === 'window') {
    shader.vertexShader =
      'varying vec2 glassUV;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\n glassUV=uv;',
      )
    shader.fragmentShader = 'varying vec2 glassUV;\n' + shader.fragmentShader
  }
  shader.fragmentShader =
    'uniform float darkness; uniform sampler2D streetLights; varying vec3 nightPosition;\n' +
    shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    if(darkness>0.001){
      vec2 lamp=texture2D(streetLights,(nightPosition.xz+vec2(128.,1100.))/vec2(2048.,2560.)).rg;
      float level=nightPosition.y-(lamp.g*85.-40.);
      float spill=lamp.r*darkness*(1.-smoothstep(5.,12.,level));
      outgoingLight+=diffuseColor.rgb*spill*vec3(1.26,.75,.35)*${kind === 'cars' ? '0.51' : '1.'};
      ${emission[kind] || ''}
    }
    #include <opaque_fragment>`,
    )
}
export function litSurface(material) {
  material.onBeforeCompile = (shader) => illuminate(shader, 'street')
  return material
}
function lampGlow(scene) {
  const geo = new T.BufferGeometry()
  geo.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      lamps.flatMap(({ x, z, h }) => [x, height(x, z) + h, z]),
      3,
    ),
  )
  const scale = { value: 1 }
  const lights = new T.Points(
    geo,
    new T.ShaderMaterial({
      uniforms: { darkness, scale },
      vertexShader: `uniform float scale; varying float fade;
    void main(){
      vec4 eye=modelViewMatrix*vec4(position,1.);
      float d=-eye.z;
      fade=1.-smoothstep(75.,153.,d);
      gl_Position=projectionMatrix*eye;
      gl_PointSize=clamp(scale/max(d,1.),10.,200.);
    }`,
      fragmentShader: `uniform float darkness; varying float fade;
    void main(){
      float r=length(gl_PointCoord-.5);
      float bulb=1.-smoothstep(.025,.07,r);
      float aura=exp(-10.*r)*(1.-smoothstep(.32,.5,r));
      gl_FragColor=vec4(mix(vec3(1.,.62,.24),vec3(1.,.96,.78),bulb),darkness*fade*min(1.,bulb+1.05*aura));
    }`,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(lights)
  return (enabled, camera, canvas) => {
    lights.visible = enabled
    scale.value = canvas.height * camera.projectionMatrix.elements[5] * 2.18
  }
}
function glowTexture() {
  return texture(96, 96, (g) => {
    const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48)
    grad.addColorStop(0, '#fff')
    grad.addColorStop(0.22, '#ffffffaa')
    grad.addColorStop(0.62, '#ffffff33')
    grad.addColorStop(1, '#ffffff00')
    g.fillStyle = grad
    g.fillRect(0, 0, 96, 96)
  })
}
export function vehicleLights(parent) {
  const mat = new T.MeshBasicMaterial({
    map: glowTexture(),
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const spill = new T.InstancedMesh(new T.PlaneGeometry(1, 1), mat, 72)
  spill.frustumCulled = false
  parent.add(spill)
  const stamp = new T.Object3D(),
    warm = new T.Color(0xffedbf),
    red = new T.Color(0xff1707)
  return (cars) => {
    spill.count = 0
    mat.opacity = darkness.value * 0.23
    if (darkness.value > 0)
      for (const car of cars) {
        for (const front of [true, false]) {
          const len = front ? 4.7 : -2.3
          const x = car.x + car.sin * len,
            z = car.y - car.cos * len
          const angle = Math.atan2(car.sin, car.cos)
          stamp.position.set(x, height(x, z) + 0.052, z)
          stamp.rotation.set(-Math.PI / 2 + Math.atan(grade(x, z, angle)), -angle, 0, 'YXZ')
          stamp.scale.set(front ? 4.1 : 2.9, front ? 7 : 1.55, 1)
          stamp.updateMatrix()
          spill.setMatrixAt(spill.count, stamp.matrix)
          spill.setColorAt(spill.count++, front ? warm : red)
        }
      }
    spill.visible = !!spill.count
    spill.instanceMatrix.needsUpdate = true
    if (spill.instanceColor) spill.instanceColor.needsUpdate = true
  }
}
export function nightLights(scene, canvas) {
  const glow = lampGlow(scene)
  // A single moving spotlight follows steering and the road grade, even in helmet view.
  const beam = new T.SpotLight(0xfff4dd, 0, 38, 0.39, 0.71, 1.3)
  scene.add(beam, beam.target)
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glowTexture(),
      color: 0xff1804,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  halo.scale.set(0.91, 0.49, 1)
  scene.add(halo)
  return (s, camera, base) => {
    const on = s.scene === 'city' && darkness.value > 0
    glow(on, camera, canvas)
    const riding = on && s.riding && !s.incident
    const high = config.highBeam
    beam.intensity = riding ? darkness.value * (high ? 210 : 105) : 0
    beam.angle = high ? 0.31 : 0.405
    beam.distance = high ? 56 : 34
    halo.visible = riding && s.camera < 2
    if (!riding) return
    const x = Math.sin(s.heading),
      z = -Math.cos(s.heading)
    beam.position.set(s.x + x * 0.98, base + 0.91, s.y + z * 0.98)
    const reach = high ? 24 : 11
    const u = s.x + x * reach,
      v = s.y + z * reach
    beam.target.position.set(u, height(u, v) + 0.03, v)
    halo.position.set(s.x - x * 1.06, base + 0.74, s.y - z * 1.06)
    halo.material.opacity = darkness.value * 0.65
  }
}
