export const $ = (id) => document.getElementById(id)
const paths = {
  camera: 'M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
  volume: 'M11 4 5 9H2v6h3l6 5z M15 8q4 4 0 8 M18 4q8 8 0 16',
  mute: 'M11 4 5 9H2v6h3l6 5z M16 9l6 6m0-6-6 6',
  pin: 'M20 10Q20 15 12 22 4 15 4 10a8 8 0 1 1 16 0 M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  screen: 'M9 4H4v5m11-5h5v5M4 15v5h5m11-5v5h-5',
  expand: 'M14 4h6v6m0-6-6 6M4 14v6h6m-6 0 6-6',
  next: 'M1 4h6l6 8-6 8H1l6-8z M11 4h6l6 8-6 8h-6l6-8z',
  help: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.2Q12 12.5 12 14m0 3v.1',
  close: 'M6 6l12 12M6 18 18 6',
  pause: 'M6 4h4v16H6z M14 4h4v16h-4z',
  shop: 'M4 9h16l1 12H3z M8 11V7a4 4 0 0 1 8 0v4',
  route: 'm3 10 18-7-7 18-3-8z',
  check: 'M4 12l5 5L20 6',
  bike: 'M8 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0m14 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0M5 16h7l4-8H9l-4 8m14 0-5-12h-3M3 8h5',
  walk: 'M15 4a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 1 1 2.6 0M5 12l2-3 5-2-2 7 4 3 1 5M12 7l4 5h3M10 14l-2 5-4 2',
  box: 'M2 7l10-5 10 5v10l-10 5-10-5z M2 7l10 5 10-5m-10 5v10M7 4.5l10 5',
  door: 'M4 21V3h16v18M1 21h22M15 13v-1',
  stop: 'M5 5h14v14H5z',
  home: 'M2 11 12 3l10 8m-17-2v12h14V9M10 21v-7h4v7',
  star: 'm12 2 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
}

export function icon(name) {
  const solid = ['next', 'pause', 'pin', 'stop'].includes(name)
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${solid ? 'currentColor' : 'none'}" fill-rule="evenodd" stroke="currentColor" stroke-width="${solid ? 0 : 2.3}" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]}"/></svg>`
}
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))

async function paintLogo() {
  await document.fonts.load('300px Race', 'KURYE KARİYERİ')
  const ctx = $('title').getContext('2d')
  const ink = '#11121c'
  ctx.transform(1, 0, -0.09, 1, 54, 0)
  ctx.font = '350px Race'
  ctx.lineJoin = 'round'
  function word(text, x, y, width, height, colors) {
    ctx.save()
    const metrics = ctx.measureText(text)
    ctx.translate(x, y)
    ctx.scale(width / metrics.width, height / metrics.actualBoundingBoxAscent)
    ctx.strokeStyle = ink
    ctx.lineWidth = 39
    for (let j = 22; j >= 0; j -= 2) ctx.strokeText(text, -j * 0.6, j)
    ctx.lineWidth = 8
    ctx.strokeStyle = colors[0]
    ctx.strokeText(text, 0, 0)
    const grad = ctx.createLinearGradient(0, -metrics.actualBoundingBoxAscent, 0, 0)
    grad.addColorStop(0, colors[0])
    grad.addColorStop(0.53, colors[0])
    grad.addColorStop(0.54, colors[1])
    grad.addColorStop(1, colors[2])
    ctx.fillStyle = grad
    ctx.fillText(text, 0, 0)
    ctx.restore()
  }
  ctx.fillStyle = ink
  for (let i = 0; i < 4; i++) {
    ctx.beginPath()
    ctx.moveTo(15 + i * 28, 90 + i * 56)
    ctx.lineTo(280, 90 + i * 56)
    ctx.lineTo(280, 130 + i * 56)
    ctx.fill()
  }
  word('KURYE', 178, 315, 873, 270, ['#fffdf0', '#fffae5', '#f6eaca'])
  word('KARİYERİ', 57, 587, 1088, 304, ['#ff6a1a', '#ff5017', '#f6370c'])
}
paintLogo()

let audio
export function tone(freq = 500, duration = 0.09, delay = 0) {
  if (!audio || !sound) return
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  const time = audio.currentTime + delay
  osc.type = 'triangle'
  osc.frequency.value = freq
  gain.gain.setValueAtTime(0.18, time)
  gain.gain.exponentialRampToValueAtTime(0.001, time + duration)
  osc.connect(gain).connect(audio.destination)
  osc.start(time)
  osc.stop(time + duration)
}

export function load(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
export function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    notify('Bu tarayıcıda kayıt kapalı')
  }
}
export let sound = load('kurye-ses', true)
function soundIcon() {
  document.querySelectorAll('[data-action=sound]').forEach((el) => {
    el.innerHTML = icon(sound ? 'volume' : 'mute')
    el.setAttribute('aria-label', sound ? 'Sesi kapat' : 'Sesi aç')
  })
}
soundIcon()
document.addEventListener(
  'click',
  (e) => {
    if (!e.target.closest('button')) return
    if (window.AudioContext) {
      audio ??= new AudioContext()
      if (audio.state === 'suspended') audio.resume()
    }
    if (e.target.closest('[data-action=sound]')) {
      sound = !sound
      save('kurye-ses', sound)
      soundIcon()
    }
    tone(610, 0.07)
  },
  true,
)

const screenButton = document.querySelector('[data-action=screen]')
screenButton.hidden = !document.fullscreenEnabled
screenButton.onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {
    screenButton.hidden = true
  }
}

let timer
export function notify(message, ms = 1900) {
  clearTimeout(timer)
  $('notice').textContent = message
  $('notice').hidden = false
  timer = setTimeout(() => ($('notice').hidden = true), ms)
}
export function modal(title, body) {
  $('overlay').hidden = false
  $('panel').innerHTML =
    `<header><h2 id="panelTitle">${title}</h2><button aria-label="Kapat" data-action="close">${icon('close')}</button></header>${body}`
  $('panel').scrollTop = 0
}
export function close() {
  $('overlay').hidden = true
}
export function go(action, label, mark = 'next') {
  return `<button class="go" data-action="${action}">${label} ${icon(mark)}</button>`
}

let engine
export function engineSound(active, bike) {
  if (!audio) return
  if (!sound || !active) {
    if (engine) {
      engine.gain.gain.setTargetAtTime(0, audio.currentTime, 0.05)
      engine.osc.stop(audio.currentTime + 0.25)
      engine = null
    }
    return
  }
  if (engine) return
  const osc = audio.createOscillator()
  const gain = audio.createGain()
  osc.type = 'triangle'
  osc.frequency.setValueAtTime(57, audio.currentTime)
  osc.frequency.setTargetAtTime(103 + bike * 14, audio.currentTime, 0.42)
  gain.gain.setValueAtTime(0, audio.currentTime)
  gain.gain.setTargetAtTime(0.07, audio.currentTime, 0.08)
  osc.connect(gain).connect(audio.destination)
  osc.start()
  engine = { osc, gain }
}
