import { illuminate, darkness } from './night.js?v=12'
import * as T from './three/three.module.min.js'
import { texture, Batch, group } from './geometry.js?v=12'
import { config } from './settings.js?v=12'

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
    for (let v = 6; v < h - 6; v += 7)
      for (let u = 1; u < 23; u += 6) g.fillRect(x + u, 258 - v, 4, 4)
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

const plates = texture(256, 576, (g) => {
  for (const [i, t] of [
    '06 AR 216',
    '06 LH 453',
    '06 CK 031',
    '06 MV 718',
    '06 DD 578',
    '06 NR 329',
    '06 BD 174',
    '06 T 4231',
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
  g.fillStyle = '#ffbf16'
  g.fillRect(0, 512, 256, 64)
  g.fillStyle = '#191919'
  g.font = '900 53px Arial'
  g.textAlign = 'center'
  g.fillText('TAKSİ', 128, 565, 236)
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
      shader.fragmentShader =
        'uniform sampler2D plates; varying vec2 plate;\n' + shader.fragmentShader
      shader.vertexShader =
        'varying vec2 plate;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n plate=uv;',
        )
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
 cityLight*=1.-darkness*.935;
 outgoingLight=mix(outgoingLight,cityLight,${mask}*(.32+fres));
 ${kind === 'cars' ? 'if(plate.x>1.5)outgoingLight=texture2D(plates,plate-vec2(2.,0.)).rgb*.92;' : ''}
 #include <opaque_fragment>`,
      )
    illuminate(shader, kind)
  }
  return wet
}

// Build three staggered rings once, including side walls and rooftop service rooms.
// The backdrop follows the camera so the full playable area stays inside it.
export function skyline(scene) {
  const root = group(scene)
  const panes = texture(192, 192, (g) => {
    g.fillStyle = '#fff'
    g.fillRect(0, 0, 192, 192)
    for (let i = 0; i < 6; i++)
      for (let j = 0; j < 6; j++) {
        const x = i * 32,
          y = j * 32
        g.fillStyle = ['#536377', '#253b52', '#94a6aa', '#ebdcca'][
          Math.floor(hash(i * 17 + j) * 3.25)
        ]
        g.fillRect(x + 6, y + 7, 18, 15)
        g.fillStyle = '#dad3c9'
        g.fillRect(x + 17, y + 7, 2, 15)
        g.fillStyle = '#b4b5b3'
        g.fillRect(x, y + 28, 32, 3)
      }
  })
  panes.wrapS = panes.wrapT = T.RepeatWrapping
  const layers = []
  for (let k = 0; k < 3; k++) {
    const batch = new Batch()
    const d = 665 - k * 72,
      n = 152 - k * 15,
      span = (Math.PI * 2 * d) / n
    for (let i = 0; i < n; i++) {
      const seed = i + 211 * k,
        a = ((i + k * 0.41) * Math.PI * 2) / n
      const r = d - hash(seed + 17) * 26
      const w = span * (0.76 + 0.54 * hash(seed + 60)),
        depth = w * 0.63
      const h =
        13 +
        (2 - k) * 8 +
        hash(seed + 401) * 23 +
        (hash(seed + 33) > 0.89 ? 17 : 0) +
        9 * Math.sin(a * 7)
      const at = (x, y, z) => [
        Math.sin(a) * (r + z) + Math.cos(a) * x,
        y,
        -Math.cos(a) * (r + z) + Math.sin(a) * x,
      ]
      const col = [0xb0a99e, 0x958e8a, 0x94a1ae, 0xbabbbc, 0xada095, 0x76818d][
        Math.floor(hash(seed + 43) * 6)
      ]
      const side = [0x7d8694, 0x827e7d, 0x9e9588][i % 3]
      const face = (l, b, u, v, c) =>
        batch.quad(
          at(l, -72, b),
          at(u, -72, v),
          at(u, h, v),
          at(l, h, b),
          c,
          Math.hypot(u - l, v - b) / 18,
          (h + 72) / 18,
        )
      face(-w / 2, 0, w / 2, 0, col)
      for (const sign of [-1, 1]) face((w / 2) * sign, 0, (w / 2) * sign, depth, side)
      if (i % 3) batch.block(...at(0, h + 1.47, depth * 0.6), w * 0.43, 3, depth * 0.52, side, -a)
      batch.block(...at(0, h, depth * 0.5), w + 0.75, 0.96, depth + 0.82, side, -a)
    }
    const mat = new T.MeshBasicMaterial({
      map: panes,
      side: T.DoubleSide,
      vertexColors: true,
      fog: false,
    })
    const haze = { value: 0.4 },
      tint = { value: new T.Color() }
    mat.onBeforeCompile = (shader) => {
      Object.assign(shader.uniforms, { haze, tint, darkness })
      shader.fragmentShader =
        'uniform float darkness;uniform float haze;uniform vec3 tint;\n' +
        shader.fragmentShader.replace(
          '#include <opaque_fragment>',
          'float pane=step(.5,diffuseColor.r)*step(.26,diffuseColor.b)*step(diffuseColor.b+.07,diffuseColor.r);outgoingLight=outgoingLight*(1.-.96*darkness)+pane*darkness*vec3(.65,.4,.12);outgoingLight=mix(outgoingLight,tint,haze);\n#include <opaque_fragment>',
        )
    }
    batch.build(root, mat, false, false)
    layers.push({ haze, tint })
  }
  return (s, camera, fog, density) => {
    root.visible = s.scene === 'city' && s.weather !== 'fog'
    root.position.copy(camera.position)
    layers.forEach(({ haze, tint }, i) => {
      tint.value.set(fog)
      haze.value = Math.min(0.98, 0.56 - i * 0.15 + density * 55)
    })
  }
}
