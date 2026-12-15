import { photo } from './streets.js?v=6'
import { quality, skyline } from './lighting.js?v=6'
import * as T from './three/three.module.min.js'
import { height } from './terrain.js?v=6'

const conditions = {
  clear: [0xe2e4df, 0.002, 0xffedd1, 2.58, 1.54, 0.43],
  clouds: [0xdedfe1, 0.0031, 0xfff7ed, 0.94, 2.43, 0.65],
  rain: [0x8796a6, 0.0081, 0xbacde0, 0.56, 1.54, 0.91],
  snow: [0xe7eff6, 0.009, 0xe7ebff, 0.97, 2.03, 0.85],
  fog: [0xc7d0d2, 0.021, 0xeeeeff, 0.65, 1.78, 0.78],
}
function precipitation(scene) {
  const count = 1200,
    rainPositions = new Float32Array(count * 6),
    snowPositions = new Float32Array(count * 3)
  const seeds = Array.from({ length: count }, () => [
    Math.random() * 36,
    Math.random() * 36,
    Math.random() * 19,
    Math.random(),
  ])
  function particles(positions) {
    const geo = new T.BufferGeometry()
    geo.setAttribute('position', new T.BufferAttribute(positions, 3).setUsage(T.DynamicDrawUsage))
    return geo
  }
  const rain = new T.LineSegments(
    particles(rainPositions),
    new T.LineBasicMaterial({ color: 0xcceaff, transparent: true, opacity: 0.42, depthWrite: false }),
  )
  const snow = new T.Points(
    particles(snowPositions),
    new T.PointsMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
      size: 0.056,
    }),
  )
  rain.frustumCulled = snow.frustumCulled = false
  scene.add(rain, snow)
  const wrap = (x, m) => ((x % m) + m) % m
  return (s, camera, time) => {
    rain.visible = s.scene === 'city' && s.weather === 'rain'
    snow.visible = s.scene === 'city' && s.weather === 'snow'
    if (!rain.visible && !snow.visible) return
    const r = rain.visible,
      t = time / 1000
    const attr = (r ? rain : snow).geometry.attributes.position
    for (let i = 0; i < count; i++) {
      const [x, z, y, k] = seeds[i]
      const u =
        wrap(x + t * (r ? 2 : 0.65) + (!r ? Math.sin(t + k * 30) * 0.7 : 0) - camera.position.x, 36) -
        18 +
        camera.position.x
      const v = wrap(z - camera.position.z, 36) - 18 + camera.position.z
      const h = wrap(y - t * (r ? 15 + k * 5 : 1.6 + k) - camera.position.y, 19) - 6 + camera.position.y
      attr.setXYZ(r ? i * 2 : i, u, h, v)
      if (r) attr.setXYZ(i * 2 + 1, u - 0.053, h + 0.42, v)
    }
    attr.needsUpdate = true
  }
}
export function environment(scene) {
  const uniforms = {
    blue: { value: photo('acik.webp') },
    grey: { value: photo('kapali.webp') },
    clock: { value: 0 },
    clouds: { value: 0.25 },
    horizon: { value: new T.Color() },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(715, 36, 22),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader:
        'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 dir; uniform float clock,clouds; uniform vec3 horizon;
   uniform sampler2D blue, grey;
   void main(){
    vec3 d=normalize(dir);
    vec2 uv=vec2(atan(d.z,d.x)*.159155+.5+clock*.00048,clamp(asin(max(0.,d.y))*.63662,.005,.995));
    vec3 fair=texture2D(blue,uv).rgb;
    vec3 over=texture2D(grey,uv).rgb;
    vec3 c=mix(fair*1.16,mix(over,vec3(.76,.8,.85),.42),smoothstep(.44,.64,clouds));
    c=mix(c,horizon,.46*smoothstep(.65,.93,clouds));
    c*=1.-.46*smoothstep(.7,.93,clouds);
    gl_FragColor=vec4(mix(horizon,c,smoothstep(-.008,.137,d.y)),1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  scene.add(sky)
  const buildings = skyline(scene)
  const fill = new T.HemisphereLight(0xe3efff, 0xe7d0b4, 1.85)
  const sun = new T.DirectionalLight(0xffe6bd, 2.11)
  sun.castShadow = !!quality.shadow
  Object.assign(sun.shadow.camera, { left: -33, right: 33, bottom: -33, top: 33, near: 1, far: 175 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(quality.shadow, quality.shadow)
  sun.shadow.bias = -0.00034
  sun.shadow.normalBias = 0.034
  scene.add(sun, fill, sun.target)
  scene.fog = new T.FogExp2(0xf6e5cc, 0.003)
  const fall = precipitation(scene)
  return (s, camera, time) => {
    const outside = s.scene === 'city'
    const [fog, density, color, power, light, cloud] = conditions[s.weather] || conditions.clear
    buildings(s, camera, fog, density)
    sky.position.copy(camera.position)
    sky.visible = outside
    uniforms.clock.value = time / 1000
    uniforms.clouds.value = cloud
    uniforms.horizon.value.set(fog)
    scene.fog.color.set(fog)
    scene.fog.density = outside ? density : 0
    const x = Math.round(s.x),
      z = Math.round(s.y),
      y = outside ? height(x, z) : 0
    sun.position.set(x + 52, y + 46, z - 18)
    sun.target.position.set(x, y, z)
    sun.intensity = outside ? power : 2.11
    sun.color.set(outside ? color : 0xffe6bd)
    fill.intensity = outside ? light : 2.46
    fall(s, camera, time)
  }
}
