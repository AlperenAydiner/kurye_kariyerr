import * as T from './three/three.module.min.js'
import { texture, Batch, group } from './geometry.js?v=5'
import { config } from './settings.js?v=5'
import ridges from './ridges.js?v=5'

const hash = (n) => Math.abs(Math.sin(n * 31.7) * 14712.7) % 1
export const quality = [
  { dpr: 1, pixels: 500000, shadow: 0, range: 146, detail: 96 },
  { dpr: 1.25, pixels: 850000, shadow: 768, range: 171, detail: 113 },
  { dpr: 1.65, pixels: 1380000, shadow: 1536, range: 205, detail: 137 },
  { dpr: 2.25, pixels: 2500000, shadow: 2048, range: 260, detail: 171 },
][config.quality]

// A local painted reflection probe avoids six extra world renders per frame.
const probe = texture(1024, 512, (g) => {
  const sky = g.createLinearGradient(0, 0, 0, 512)
  for (const [p, c] of [
    [0, '#6897c9'],
    [0.38, '#d2e8fc'],
    [0.48, '#fff7e1'],
    [0.5, '#787774'],
    [0.58, '#423e39'],
    [1, '#15171c'],
  ])
    sky.addColorStop(p, c)
  g.fillStyle = sky
  g.fillRect(0, 0, 1024, 512)
  for (let i = 0; i < 46; i++) {
    const x = i * 23,
      w = 26,
      h = 18 + Math.floor(hash(i) * 76)
    if (i % 11 < 2) continue
    g.fillStyle = ['#787a79', '#b09b89', '#474244', '#979488'][i % 4]
    g.fillRect(x, 258 - h, w, h)
    g.fillStyle = '#30373b'
    for (let v = 6; v < h - 6; v += 7) for (let u = 1; u < 23; u += 6) g.fillRect(x + u, 258 - v, 4, 4)
    if (i % 3 === 0) {
      g.fillStyle = '#263829'
      for (let j = 0; j < 17; j++) {
        g.beginPath()
        g.arc(x + hash(j) * 14, 251 - hash(i + j) * 30, 7, 0, Math.PI * 2)
        g.fill()
      }
    }
  }
})
probe.mapping = T.EquirectangularReflectionMapping
export function reflect(scene) {
  if (config.quality >= 2) {
    scene.environment = probe
    scene.environmentIntensity = 0.58
  }
}

const plates = texture(256, 384, (g) => {
  for (const [i, t] of [
    '06 AR 216',
    '06 LH 453',
    '06 CK 031',
    '06 MV 718',
    '06 DD 578',
    '06 NR 329',
  ].entries()) {
    g.fillStyle = '#f8f8f1'
    g.fillRect(0, i * 64, 256, 64)
    g.fillStyle = '#1048a2'
    g.fillRect(0, i * 64, 24, 64)
    g.fillStyle = '#fff'
    g.font = 'bold 14px Arial'
    g.fillText('TR', 2, i * 64 + 54)
    g.fillStyle = '#141419'
    g.font = 'bold 48px Arial'
    g.fillText(t, 32, i * 64 + 50, 216)
  }
})
// One shared shader for the storefronts, apartment glazing, vehicle finish and wet road.
export function finish(mat, kind) {
  const wet = { value: 0 }
  mat.customProgramCacheKey = () => kind
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.streetProbe = { value: probe }
    shader.uniforms.wet = wet
    let mask = '0.2'
    if (kind === 'cars') {
      shader.uniforms.plates = { value: plates }
      shader.fragmentShader = 'uniform sampler2D plates; varying vec2 plate;\n' + shader.fragmentShader
      shader.vertexShader =
        'varying vec2 plate;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n plate=uv;')
      shader.vertexShader = shader.vertexShader.replace(
        '#include <color_vertex>',
        `
 #include <color_vertex>
 #ifdef USE_INSTANCING_COLOR
 if(color.r<.999||color.g<.999||color.b<.999)vColor.xyz=color;
 #endif`,
      )
      mask = '0.22'
    }
    if (kind === 'window') mask = '.29'
    if (kind === 'shop') mask = '.12'
    if (kind === 'asphalt') mask = 'wet*(.04+.24*pool)'
    shader.fragmentShader =
      'uniform sampler2D streetProbe; uniform float wet;\n' +
      shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
 vec3 incident=normalize(-vViewPosition);
 vec3 r=inverseTransformDirection(reflect(incident,normal),viewMatrix);
 vec2 coords=vec2(atan(r.z,r.x)*0.159155+.5,asin(clamp(r.y,-1.,1.))*.31831+.5);
 float fres=pow(1.-abs(dot(incident,normal)),3.);
 ${
   kind === 'asphalt'
     ? `
 float mottling=texture2D(map,vMapUv*.82+vec2(.8,.27)).r;
 float pool=smoothstep(.163,.265,mottling);
 coords+=vec2(diffuseColor.g-.092,diffuseColor.b-.094)*.25;
 outgoingLight*=mix(.94,1.07,pool);
 vec3 cityLight=texture2D(streetProbe,coords,3.0).rgb;`
     : 'vec3 cityLight=texture2D(streetProbe,coords).rgb;'
 }
 outgoingLight=mix(outgoingLight,cityLight,${mask}*(.32+fres));
 ${kind === 'cars' ? 'if(plate.x>1.5)outgoingLight=texture2D(plates,plate-vec2(2.,0.)).rgb*.92;' : ''}
 #include <opaque_fragment>`,
      )
  }
  return wet
}

export function skyline(scene) {
  const root = group(scene)
  const batch = new Batch()
  const colors = [0x9faeba, 0x84969e, 0x83938e]
  for (const [k, layer] of ridges.entries()) {
    const at = (i, y) => {
      const a = (i * Math.PI * 2) / layer.length,
        d = 680 - 45 * k
      return [Math.sin(a) * d, y, -Math.cos(a) * d]
    }
    const top = (i) => layer[i % layer.length] * 0.00016 * (680 - 45 * k) + 12 - k * 5
    for (let i = 0; i < layer.length; i++) {
      batch.quad(at(i, -65), at(i + 1, -65), at(i + 1, top(i + 1)), at(i, top(i)), colors[k])
      if (k === 2 && config.quality > 0) {
        const [x, , z] = at(i, 0),
          h = 9 + hash(i) * 15
        batch.block(
          x,
          Math.min(4, top(i) - 10),
          z,
          5 + hash(i + 71) * 7,
          h,
          6,
          [0x9e9d93, 0x858b8a, 0xb3a999, 0x95999b][i % 4],
          (-i * Math.PI) / 256,
        )
      }
    }
  }
  const mat = new T.MeshBasicMaterial({ side: T.DoubleSide, vertexColors: true, fog: false })
  batch.build(root, mat, false, false)
  return (s, camera) => {
    root.visible = s.scene === 'city' && (s.weather === 'clear' || s.weather === 'clouds')
    root.position.copy(camera.position)
    mat.color.set(s.weather === 'clouds' ? 0xd8dce1 : 0xffffff)
  }
}
