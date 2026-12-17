export const bikes = [
  { name: 'Honda PCX', speed: 80, accel: 5.9, cost: 0, level: 1, color: 0xe5e6e7, style: 'pcx' },
  {
    name: 'TVS Apache RTR 200',
    speed: 122,
    accel: 7.3,
    cost: 720,
    level: 3,
    color: 0xcf2028,
    style: 'street',
  },
  {
    name: 'Bajaj NS200',
    speed: 136,
    accel: 7.8,
    cost: 1100,
    level: 4,
    color: 0xffbe17,
    style: 'naked',
  },
  { name: 'Honda Dio', speed: 72, accel: 5.1, cost: 250, level: 1, color: 0x22b8b1, style: 'dio' },
  {
    name: 'Yamaha R25',
    speed: 165,
    accel: 8.7,
    cost: 1950,
    level: 6,
    color: 0x2342de,
    style: 'sport',
  },
]
export const cars = [
  'Fiat Egea',
  'Fiat Linea',
  'Renault Clio',
  'Renault Megane',
  'Toyota Corolla',
  'Dacia Duster',
  'Fiat Doblò',
  'Egea Taksi',
]
export const climates = {
  random: 'Rastgele',
  clear: 'Güneşli',
  clouds: 'Bulutlu',
  rain: 'Yağmur',
  snow: 'Kar',
  fog: 'Sis',
}
export const optionsKey = 'kurye-test-4'
export const defaults = {
  bike: 0,
  camera: 0,
  weather: 'random',
  quality: 2,
  traffic: 1,
  crowd: 2,
  car: -1,
  drive: 'arrows',
  steering: 1,
  assist: true,
  highBeam: false,
  look: 'free',
  sensitivity: 1,
  center: false,
  cameraRevision: 2,
  trees: true,
  stalls: true,
  landmark: true,
  infill: true,
  hills: true,
  mode: 'career',
  location: 0,
  startHour: 12,
  company: 0,
  gear: false,
  delay: true,
}
export const config = { ...defaults }
try {
  const stored = JSON.parse(localStorage.getItem(optionsKey))
  Object.assign(config, stored)
  if (stored?.cameraRevision !== defaults.cameraRevision) config.center = false
} catch {}
export const starts = [
  ['7. Cadde', 608.92, 708.53, -0.318],
  ['Anıtkabir manzarası', 1326.96, 485.6, 0.446],
  ['Azerbaycan Caddesi', 503.26, -503.52, 0.08],
  ['Mareşal Fevzi Çakmak Cd.', 976.45, -173, 2.83],
]
export const staticKeys = ['quality', 'infill', 'trees', 'hills', 'stalls', 'landmark']
export function weather(previous) {
  if (config.weather !== 'random') return config.weather
  const list = ['clear', 'clear', 'clouds', 'rain', 'snow', 'fog'].filter((a) => a !== previous)
  return list[Math.floor(Math.random() * list.length)]
}
export function orderDelay(climate) {
  if (!config.delay) return 0
  return ['snow', 'rain'].includes(climate)
    ? 8 + Math.floor(Math.random() * 8)
    : 2 + Math.floor(Math.random() * 3)
}
