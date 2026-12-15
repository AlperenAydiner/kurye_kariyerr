export const $ = (id) => document.getElementById(id)
const paths = {
  tune: 'M3 6h4m4 0h10M3 12h10m4 0h4M3 18h6m4 0h8M7 4h4v4H7zM13 10h4v4h-4zM9 16h4v4H9z',
  play: 'M5 4.3a1.6 1.6 0 0 1 2.4-1.4l13 7.7a1.6 1.6 0 0 1 0 2.8l-13 7.7A1.6 1.6 0 0 1 5 19.7Z',
  location: 'M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Zm-5 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0Z',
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
  const solid = ['next', 'pause', 'pin', 'stop', 'play'].includes(name)
  return `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${solid ? 'currentColor' : 'none'}" fill-rule="evenodd" stroke="currentColor" stroke-width="${solid ? 0 : 2.3}" stroke-linejoin="round" stroke-linecap="round"><path d="${paths[name]}"/></svg>`
}
document.querySelectorAll('[data-icon]').forEach((el) => (el.innerHTML = icon(el.dataset.icon)))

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
