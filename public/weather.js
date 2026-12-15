import { quality, skyline } from './lighting.js?v=5'
import * as T from './three/three.module.min.js'
import { height } from './terrain.js?v=5'

const conditions = {
  clear: [0xe2e4df, 0.002, 0xffedd1, 2.58, 1.54, 0.43],
  clouds: [0xc5d1db, 0.0034, 0xf2f3ff, 1.1, 1.9, 0.65],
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
  const uniforms = { clock: { value: 0 }, clouds: { value: 0.25 }, horizon: { value: new T.Color() } }
  const sky = new T.Mesh(
    new T.SphereGeometry(715, 36, 22),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader:
        'varying vec3 dir; void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec3 dir; uniform float clock,clouds; uniform vec3 horizon;
   float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
   float noise(vec2 p){vec2 i=floor(p),u=fract(p);u=u*u*(3.-2.*u);
   return mix(mix(hash(i),hash(i+vec2(1,0)),u.x),mix(hash(i+vec2(0,1)),hash(i+1.),u.x),u.y);}
   void main(){
    vec3 d=normalize(dir);
    float sun=max(0.,dot(d,normalize(vec3(.52,.46,-.18))));
    vec2 p=1.8*d.xz/max(.06,d.y+.105)+vec2(clock*.012,clock*.007);
    float f=.53*noise(p)+.27*noise(p*2.17)+.13*noise(p*4.51)+.07*noise(p*9.3);
    float a=smoothstep(.74-.56*clouds,.94-.56*clouds,f);
    vec3 clear=mix(vec3(.55,.72,.92),vec3(.083,.25,.52),smoothstep(.0,.74,d.y));
    vec3 c=mix(clear,mix(horizon*.86,vec3(1.),f*(1.3-clouds)),a);
    c+=pow(sun,16.)*(1.-clouds)*vec3(.68,.43,.24)+pow(sun,620.)*2.*(1.-a);
    gl_FragColor=vec4(mix(horizon,c,smoothstep(-.04,.21,d.y)),1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  scene.add(sky)
  const hills = skyline(scene)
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
    hills(s, camera)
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
