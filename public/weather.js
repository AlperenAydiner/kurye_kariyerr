import { photo } from './streets.js?v=12'
import { quality, skyline } from './lighting.js?v=12'
import * as T from './three/three.module.min.js'
import { height } from './terrain.js?v=12'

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
    new T.LineBasicMaterial({
      color: 0xcceaff,
      transparent: true,
      opacity: 0.42,
      depthWrite: false,
    }),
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
        wrap(
          x + t * (r ? 2 : 0.65) + (!r ? Math.sin(t + k * 30) * 0.7 : 0) - camera.position.x,
          36,
        ) -
        18 +
        camera.position.x
      const v = wrap(z - camera.position.z, 36) - 18 + camera.position.z
      const h =
        wrap(y - t * (r ? 15 + k * 5 : 1.6 + k) - camera.position.y, 19) - 6 + camera.position.y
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
    night: { value: 0 },
    dusk: { value: 0 },
    solarDirection: { value: new T.Vector3() },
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
   uniform vec3 solarDirection;
   uniform float night, dusk;
   float hash31(vec3 p){
     p=fract(p*.1031);
     p+=dot(p,p.yzx+33.33);
     return fract((p.x+p.y)*p.z);
   }
   void main(){
    vec3 d=normalize(dir);
    vec2 uv=vec2(atan(d.z,d.x)*.159155+.5+clock*.00048,clamp(asin(max(0.,d.y))*.63662,.005,.995));
    vec3 fair=texture2D(blue,uv).rgb;
    vec3 over=texture2D(grey,uv).rgb;
    vec3 c=mix(fair*1.16,mix(over,vec3(.76,.8,.85),.42),smoothstep(.44,.64,clouds));
    c=mix(c,horizon,.46*smoothstep(.65,.93,clouds));
    c*=1.-.46*smoothstep(.7,.93,clouds);
    float clearSky=1.-smoothstep(.43,.82,clouds);
    vec3 darkSky=mix(vec3(.021,.042,.105),vec3(.002,.005,.022),smoothstep(.02,.83,d.y));
    darkSky+=over*.010;
    c=mix(c,darkSky,night);
    float toward=dot(d,solarDirection);
    float edge=exp(-3.65*max(0.,d.y));
    vec3 amber=mix(vec3(.48,.18,.20),vec3(1.,.40,.085),smoothstep(.05,1.,toward));
    c=mix(c,amber,dusk*edge*(.43+.43*clearSky));
    c=mix(horizon,c,smoothstep(-.008,.145,d.y));
    if (night>.001 && clearSky>.001) {
      vec3 grid=d*228.;
      float rnd=hash31(floor(grid));
      float star=1.-smoothstep(.03,.26,length(fract(grid)-.5));
      c+=vec3(.7,.79,1.)*step(.958,rnd)*star*night*clearSky*smoothstep(.05,.3,d.y);
    }
    float sun=smoothstep(.99969,.99978,toward);
    float moon=smoothstep(.99949,.99960,-toward);
    c+=vec3(1.,.8,.51)*clearSky*(sun+pow(max(0.,toward),110.)*.47)*(1.-night);
    c+=vec3(.74,.84,1.)*clearSky*(moon+pow(max(0.,-toward),90.)*.12)*night;
    gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
   }`,
    }),
  )
  scene.add(sky)
  const buildings = skyline(scene)
  const fill = new T.HemisphereLight(0xe3efff, 0xe7d0b4, 1.85)
  const sun = new T.DirectionalLight(0xffe6bd, 2.11)
  sun.castShadow = !!quality.shadow
  Object.assign(sun.shadow.camera, {
    left: -33,
    right: 33,
    bottom: -33,
    top: 33,
    near: 1,
    far: 175,
  })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(quality.shadow, quality.shadow)
  sun.shadow.bias = -0.00034
  sun.shadow.normalBias = 0.034
  scene.add(sun, fill, sun.target)
  scene.fog = new T.FogExp2(0xf6e5cc, 0.003)
  const fall = precipitation(scene)
  const moonLight = new T.Color(0x90baff)
  const gold = new T.Color(0xffa365)
  const haze = new T.Color(0x223652)
  const pink = new T.Color(0xfaa576)
  const ambient = new T.Color(0x90adf8)
  const pavement = new T.Color(0x655878)
  return (s, camera, time, solar) => {
    const outside = s.scene === 'city' || s.scene === 'estate'
    const [fog, density, color, power, light, cloud] = conditions[s.weather] || conditions.clear
    const { night, dusk, angle, elevation } = solar
    const direction = uniforms.solarDirection.value
    direction.set(Math.cos(angle), elevation * 0.82, elevation * 0.56).normalize()
    uniforms.night.value = night
    uniforms.dusk.value = dusk
    sky.position.copy(camera.position)
    sky.visible = outside
    uniforms.clock.value = time / 1000
    uniforms.clouds.value = cloud
    const horizon = uniforms.horizon.value
    horizon
      .set(fog)
      .lerp(haze, night)
      .lerp(pink, dusk * (1 - cloud * 0.65))
    scene.fog.color.copy(horizon)
    scene.fog.density = outside ? density + night * 0.0022 : 0
    buildings(s, camera, horizon, scene.fog.density)
    if (scene.environment) scene.environmentIntensity = outside ? 0.58 - night * 0.51 : 0.58
    const x = Math.round(s.x),
      z = Math.round(s.y),
      y = s.scene === 'city' ? height(x, z) : 0
    sun.target.position.set(x, y, z)
    if (outside) {
      // Shift the key light from sun to moon while the horizon is dim.
      const sign = elevation >= 0 ? 1 : -1
      sun.position.set(
        x + direction.x * sign * 65,
        y + Math.max(0.24, Math.abs(direction.y)) * 65,
        z + direction.z * sign * 65,
      )
      sun.intensity = (power * (1 - night) + 0.34 * night) * Math.min(1, Math.abs(elevation) * 4)
      sun.color.set(color).lerp(gold, dusk).lerp(moonLight, night)
      fill.intensity = light * (1 - night) + (s.scene === 'estate' ? 1.38 : 0.57) * night
      fill.color.set(0xe3efff).lerp(ambient, night)
      fill.groundColor.set(0xe7d0b4).lerp(pavement, night)
    } else {
      sun.position.set(x + 52, y + 46, z - 18)
      sun.intensity = 2.11
      sun.color.set(0xffe6bd)
      fill.intensity = 2.46
      fill.color.set(0xe3efff)
      fill.groundColor.set(0xe7d0b4)
    }
    fall(s, camera, time)
  }
}
