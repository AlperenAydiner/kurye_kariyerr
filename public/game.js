import { $, icon, modal, go, close, notify, tone, engineSound, save, load, sound } from './ui.js'
import {
  places,
  shops,
  homes,
  counter,
  point,
  doors,
  lift,
  exit,
  distance,
  valid,
  route,
} from './world.js'
import { draw, map } from './art.js'

const companies = [
  { name: 'Yemeksepeti', color: '#ec1854', rate: 95, tip: 20, tag: 'YS' },
  { name: 'Trendyol Go', color: '#ff6a0c', rate: 105, tip: 10, tag: 'GO' },
  { name: 'Getir', color: '#6642bc', rate: 90, tip: 30, tag: 'g' },
  { name: 'Götür', color: '#029579', rate: 100, tip: 15, tag: 'G' },
  { name: 'Migros Yemek', color: '#ed4921', rate: 110, tip: 5, tag: 'M' },
]
const customers = ['Deniz', 'Zeynep', 'Ali', 'Cem', 'İpek', 'Ayşe', 'Burak', 'Elif', 'Berk', 'Oya']
const equipment = [
  { name: 'Termal çanta', cost: 120, desc: 'Teslimat başına +25 ₺', icon: 'box' },
  { name: 'Spor bot', cost: 185, desc: '%35 daha hızlı yürüme', icon: 'walk' },
  { name: 'İletişimli kask', cost: 290, desc: 'Teslimat başına +45 ₺', icon: 'star' },
]
const bikes = [
  { name: 'Martı 50', speed: 120, cost: 0, level: 1 },
  { name: 'Şimşek 125', speed: 178, cost: 475, level: 2 },
  { name: 'Yıldırım 250', speed: 240, cost: 1100, level: 4 },
]
const key = 'kurye-kariyeri-1'
let s = load(key, null)
let companyIndex = s?.company ?? 0
let playing = false,
  auto = false,
  anim = null,
  points = [],
  panel = '',
  previous = ''
const level = () => 1 + Math.floor(s.count / 3)
const company = () => companies[s.company]
const customer = () => customers[s.order.customer]
const flat = () => s.order.floor * 3 - 2 + s.order.door
const place = () =>
  places[
    s.stage === 'pickup' || s.stage === 'leaveShop' || s.stage === 'restaurant'
      ? s.order.shop
      : s.order.home
  ]
const cash = (n) => n.toLocaleString('tr-TR') + ' ₺'
const chip = (action, label, mark) =>
  `<button data-action="${action}" class="chip">${icon(mark)} ${label}</button>`
const persist = () => save(key, s)

function newOrder() {
  const shop = shops[(s.offers * 7 + 1) % shops.length]
  const home = homes[(s.offers * 5 + 3) % homes.length]
  s.order = {
    shop: shop.id,
    home: home.id,
    floor: 2 + (s.offers % 6),
    door: (s.offers + 1) % 3,
    customer: s.offers % customers.length,
  }
  s.offers++
  s.stage = 'offer'
  persist()
  refresh()
  offer()
}
function pay() {
  return company().rate + company().tip + (s.gear.includes(0) ? 25 : 0) + (s.gear.includes(2) ? 45 : 0)
}
function offer() {
  const shop = places[s.order.shop],
    home = places[s.order.home]
  openPanel(
    'offer',
    'YENİ SİPARİŞ',
    `
    <div class="row"><div class="tag" style="background:${company().color}">${company().tag}</div>
      <span>${company().name}<strong>${shop.food}</strong></span><h3>${cash(pay())}</h3></div>
    <div class="tip">${icon('box')}<span><h3>${shop.name}</h3>${shop.address}</span></div>
    <div class="tip">${icon('pin')}<span><h3>${home.name}</h3>${home.address} · Kat ${s.order.floor}</span></div>
    ${go('accept', 'SİPARİŞİ KABUL ET', 'check')}
    ${chip('skip', 'Sonraki sipariş', 'next')}`,
  )
  tone(800, 0.14)
  tone(1100, 0.25, 0.15)
}
function start() {
  $('home').hidden = true
  $('game').hidden = false
  playing = true
  closePanel()
  if (!s) {
    s = {
      company: companyIndex,
      scene: 'city',
      x: 320,
      y: 288,
      riding: true,
      facing: 1,
      park: point(320, 288),
      money: 0,
      count: 0,
      offers: 0,
      gear: [],
      bike: 0,
      held: false,
      cargo: false,
    }
    newOrder()
  } else {
    refresh()
    if (s.stage === 'offer') offer()
  }
}
function choose() {
  openPanel(
    'choose',
    'ŞİRKETİNİ SEÇ',
    `
    <p>Hangi şirketle işe başlayacaksın?</p>
    ${companies
      .map(
        (
          c,
          i,
        ) => `<button class="row ${i === companyIndex ? 'selected' : ''}" data-company="${i}" aria-pressed="${i === companyIndex}">
      <div class="tag" style="background:${c.color}">${c.tag}</div>
      <span><strong>${c.name}</strong><small>${cash(c.rate)} ücret + ${cash(c.tip)} bahşiş</small></span>
      ${i === companyIndex ? icon('check') : ''}</button>`,
      )
      .join('')}
    ${go('hire', playing ? 'ŞİRKETİ DEĞİŞTİR' : 'İŞE BAŞLA')}`,
  )
}
function garage() {
  const scroll = panel === 'shop' ? $('panel').scrollTop : 0
  const items = [...equipment, ...bikes]
  const rows = items.map((item, i) => {
    const bike = i - equipment.length
    const owned = bike >= 0 ? s.bike >= bike : s.gear.includes(i)
    const locked = item.level > level()
    const desc = bike >= 0 ? `${Math.round(item.speed * 0.4)} km/sa` : item.desc
    const status = owned
      ? s.bike === bike
        ? 'Aktif'
        : 'Alındı'
      : locked
        ? 'Sv. ' + item.level
        : cash(item.cost)
    return `<button class="row" data-buy="${i}" ${owned || locked || item.cost > s.money ? 'disabled' : ''}>
      ${icon(item.icon || 'bike')}<span><strong>${item.name}</strong><small>${desc}</small></span>
      <b>${status}</b></button>`
  })
  openPanel(
    'shop',
    'GARAJ',
    `<h3>${cash(s.money)} · Seviye ${level()}</h3>
    <p>${s.count} teslimat · Sonraki seviyeye ${3 - (s.count % 3)} kaldı</p>
    <div class="tip">${icon('shop')} Ekipman</div>${rows.slice(0, 3).join('')}
    <div class="tip">${icon('bike')} Motorlar</div>${rows.slice(3).join('')}`,
  )
  $('panel').scrollTop = scroll
}
function buy(index) {
  const item = [...equipment, ...bikes][index]
  const bike = index - equipment.length
  if (
    item.cost > s.money ||
    item.level > level() ||
    (bike >= 0 ? s.bike >= bike : s.gear.includes(index))
  )
    return
  if (bike >= 0) s.bike = bike
  else s.gear.push(index)
  s.money -= item.cost
  tone(1000, 0.2, 0.1)
  persist()
  refresh()
  garage()
}
function openPanel(id, title, html) {
  release()
  panel = id
  modal(title, html)
}
function closePanel() {
  panel = ''
  close()
}
function help() {
  previous = panel
  const tips = [
    ['walk', 'Sol alttaki kumandayla yürü veya sür. Klavyede WASD ya da yön tuşlarını kullan.'],
    [
      'route',
      'Mavi yolu takip et veya “Rotayı izle”ye dokun. Hedefe varınca sağdaki düğmeyle işlem yap. Klavyede E tuşunu kullanabilirsin.',
    ],
    ['box', 'Restorana gir, paketi tezgahtan al. Dışarı çıkıp motorun çantasına yerleştir.'],
    [
      'door',
      'Adreste motordan in, paketi al ve asansörle kata çık. Doğru kapıya teslim edip sokağa dön.',
    ],
    [
      'shop',
      'Her üç teslimatta seviye atlarsın. Kazancını garajda ekipmana ve daha hızlı motorlara harca.',
    ],
  ]
  openPanel(
    'help',
    'NASIL OYNANIR?',
    tips.map(([mark, t]) => `<div class="tip">${icon(mark)}<p>${t}</p></div>`).join('') +
      go('close', 'ANLADIM', 'check'),
  )
}
function pause() {
  openPanel(
    'pause',
    'MOLA',
    `<h3>${company().name} · ${bikes[s.bike].name}</h3>
    <p>${s.count} teslimat · ${cash(s.money)}</p>
    ${go('close', 'DEVAM ET')}${chip('help', 'Nasıl oynanır?', 'help')}
    ${chip('toggle', sound ? 'Sesi kapat' : 'Sesi aç', sound ? 'volume' : 'mute')}
    ${s.stage === 'offer' ? chip('company', 'Şirket değiştir', 'bike') : ''}
    ${chip('home', 'Kaydet ve ana menüye dön', 'home')}`,
  )
}
function atlas() {
  openPanel(
    'map',
    'BAHÇELİEVLER',
    `<canvas id="atlas" width="900" height="900"></canvas>
    <div class="tip">${icon('route')} Mavi nokta sensin. ${points.length ? 'Sarı işaret hedefin.' : ''}</div>
    <p>${$('objective').innerText.replace('\n', ' · ')}</p>${go('close', 'HARİTAYI KAPAT', 'check')}`,
  )
  map($('atlas'), s, points, true)
}
function exitPanel() {
  if (panel === 'help' && previous === 'pause') return pause()
  closePanel()
}
function menu() {
  persist()
  playing = false
  $('home').hidden = false
  $('game').hidden = true
  $('start').querySelector('span').textContent = 'DEVAM ET'
  closePanel()
}
const actions = {
  close: exitPanel,
  help,
  pause,
  map: atlas,
  shop: garage,
  home: menu,
  skip: newOrder,
  toggle: () => {
    document.querySelector('.utilities [data-action=sound]').click()
    pause()
  },
  company: () => {
    companyIndex = s.company
    choose()
  },
  hire: () => {
    if (!playing) return start()
    s.company = companyIndex
    persist()
    offer()
  },
  accept: () => {
    closePanel()
    change('restaurant')
  },
}
if (s) $('start').querySelector('span').textContent = 'DEVAM ET'
$('start').onclick = () => (s ? start() : choose())
document.addEventListener('click', (e) => {
  const el = e.target.closest('button')
  if (!el || anim) return
  const { action, company, buy: purchase } = el.dataset
  if (action && actions[action]) actions[action]()
  if (company !== undefined) {
    const scroll = $('panel').scrollTop
    companyIndex = Number(company)
    choose()
    $('panel').scrollTop = scroll
  }
  if (purchase !== undefined) buy(Number(purchase))
})

function job() {
  const shop = places[s.order.shop],
    home = places[s.order.home]
  const floor = s.order.floor + '. kat'
  const unit = floor + ' · Daire ' + flat()
  const curb = (building) => point(building.x, building.y + 21)
  const besideBike = () => {
    const x = s.park.x - 36 * s.facing
    if (valid('city', x, s.park.y)) return point(x, s.park.y)
    return s.park
  }
  switch (s.stage) {
    case 'offer':
      return [null, 'Serbest sürüş', company().name, 'Yeni sipariş']
    case 'restaurant':
      if (!s.riding && distance(s.park, shop) > 76)
        return [s.park, 'Önce motora dön', shop.name, 'Motora bin']
      return [
        s.riding ? curb(shop) : shop,
        shop.name,
        shop.address,
        s.riding ? 'Motordan in' : 'Restorana gir',
      ]
    case 'pickup':
      return [counter, 'Tezgaha git', shop.food, 'Paketi al']
    case 'leaveShop':
      return [exit, 'Restorandan çık', 'Paket elinde', 'Dışarı çık']
    case 'load':
      return [besideBike(), 'Motora dön', 'Paketi çantaya koy', 'Çantaya koy']
    case 'deliver':
      if (!s.riding && distance(s.park, home) > 76)
        return [s.park, home.name, 'Paket çantada', 'Motora bin']
      return [
        s.riding ? curb(home) : besideBike(),
        home.name,
        home.address,
        s.riding ? 'Motordan in' : 'Paketi çıkar',
      ]
    case 'enter':
      return [home, home.name, unit, 'Apartmana gir']
    case 'lobby':
      return [lift, 'Asansöre bin', unit, floor + 'a çık']
    case 'door':
      return [doors[s.order.door], customer() + ' · Daire ' + flat(), floor, 'Teslim et']
    case 'return':
      return [exit, 'Asansöre dön', 'Zemin kata in', 'Zemine in']
    case 'down':
      return [exit, 'Sokağa dön', 'Yeni sipariş bekliyor', 'Dışarı çık']
  }
}

let target = null,
  near = false,
  lastLabel = '',
  rideBack = false
function refresh() {
  const [dest, title, detail, label] = job()
  target = rideBack ? s.park : dest
  const radius = s.riding || target === s.park ? 42 : s.scene === 'city' ? 25 : 18
  near = !target || distance(s, target) <= radius
  if (near) auto = false
  points = near ? [] : route(s, target, s.scene, s.riding)
  const button = near ? (rideBack ? 'Motora bin' : label) : auto ? 'Durdur' : 'Rotayı izle'
  const canRide = s.scene === 'city' && !s.held
  const ridingLabel = s.riding
    ? 'İn'
    : distance(s, s.park) < 42
      ? 'Bin'
      : rideBack
        ? 'Vazgeç'
        : 'Motora dön'
  const info = [
    title,
    detail,
    button,
    ridingLabel,
    canRide,
    s.money,
    s.count,
    near,
    auto,
    rideBack,
    s.scene,
  ].join('|')
  if (info !== lastLabel) {
    lastLabel = info
    $('stats').innerHTML = `<span>SV. ${level()}</span><b>${cash(s.money)}</b>`
    $('objective').innerHTML = `<b>${rideBack ? 'Motora dön' : title}</b><small>${detail}</small>`
    $('action').innerHTML = icon(near ? 'next' : auto ? 'stop' : 'route') + ' ' + button
    $('action').classList.toggle('active', auto)
    $('ride').hidden = !canRide || (near && ['restaurant', 'deliver'].includes(s.stage))
    $('ride').innerHTML = icon(s.riding ? 'walk' : 'bike') + ' ' + ridingLabel
    $('mapButton').hidden = s.scene !== 'city'
  }
  if (s.scene === 'city') map($('radar'), s, points)
}

function change(stage, scene = s.scene, position = s) {
  s.stage = stage
  s.scene = scene
  s.x = position.x
  s.y = position.y
  s.moving = false
  auto = false
  rideBack = false
  refresh()
  persist()
}
function toggleBike() {
  if (anim || panel || s.scene !== 'city' || s.held) return
  if (s.riding) {
    s.vertical = 0
    s.park = point(s.x, s.y)
    s.riding = false
    const spot = [-36 * s.facing, 36 * s.facing]
      .map((dx) => point(s.x + dx, s.y))
      .find((p) => valid('city', p.x, p.y))
    change(s.stage, 'city', spot || s)
  } else if (distance(s, s.park) < 42) {
    s.riding = true
    change(s.stage, 'city', s.park)
  } else {
    rideBack = !rideBack
    auto = rideBack
    refresh()
  }
}
function animate(kind, finish) {
  release()
  anim = {
    kind,
    progress: 0,
    duration: kind === 'lift' ? 1700 : 850,
    finish,
    up: s.stage === 'lobby',
    floor: s.order.floor,
    color: company().color,
  }
  $('actions').hidden = true
  tone(kind === 'lift' ? 340 : 740, 0.24)
}
function delivered() {
  s.held = false
  const amount = pay()
  s.money += amount
  s.count++
  change('return')
  tone(880, 0.12)
  tone(1150, 0.22, 0.14)
  openPanel(
    'success',
    'TESLİMAT TAMAM!',
    `
    <h3>${customer()} · “Teşekkürler, kolay gelsin!”</h3>
    <div class="row">${icon('star')}<span>${s.count}. teslimat <strong>+${cash(amount)}</strong></span>
    Seviye ${level()}</div>
    <div class="tip">${icon('shop')}<p>${s.count % 3 === 0 ? 'Seviye atladın! ' : ''}Bakiyen ${cash(s.money)}. Garajdan ekipman ve motor alabilirsin.</p></div>
    ${go('close', 'ASANSÖRE DÖN')}`,
  )
}
function interact() {
  if (panel || anim || !playing) return
  if (!near) {
    auto = !auto
    refresh()
    return
  }
  if (rideBack || (s.riding && s.stage !== 'offer')) return toggleBike()
  switch (s.stage) {
    case 'offer':
      offer()
      break
    case 'restaurant':
      if (distance(s.park, places[s.order.shop]) > 76) return toggleBike()
      change('pickup', 'shop', exit)
      break
    case 'pickup':
      animate('pickup', () => {
        s.held = true
        change('leaveShop')
      })
      break
    case 'leaveShop':
      change('load', 'city', places[s.order.shop])
      break
    case 'load':
      animate('load', () => {
        s.cargo = true
        s.held = false
        change('deliver')
        notify('Paket çantada')
      })
      break
    case 'deliver':
      if (distance(s.park, places[s.order.home]) > 76) return toggleBike()
      animate('unload', () => {
        s.held = true
        s.cargo = false
        change('enter')
      })
      break
    case 'enter':
      change('lobby', 'lobby', exit)
      break
    case 'lobby':
      animate('lift', () => change('door', 'floor', exit))
      break
    case 'door':
      animate('give', delivered)
      break
    case 'return':
      animate('lift', () => change('down', 'lobby', lift))
      break
    case 'down':
      change('offer', 'city', places[s.order.home])
      newOrder()
      break
  }
}
$('action').onclick = interact
$('ride').onclick = toggleBike

const keys = new Set()
let stick = point(0, 0),
  pointer = null
function release() {
  keys.clear()
  stick = point(0, 0)
  pointer = null
  $('stick').firstElementChild.style.transform = ''
  if (s) s.moving = false
  engineSound(false)
}
function steer(e) {
  if (pointer !== e.pointerId) return
  const { x, y, width } = $('stick').getBoundingClientRect()
  const dx = e.clientX - x - width / 2,
    dy = e.clientY - y - width / 2
  const scale = Math.max(width * 0.28, Math.hypot(dx, dy))
  stick = point(dx / scale, dy / scale)
  $('stick').firstElementChild.style.transform =
    `translate(${stick.x * width * 0.28}px,${stick.y * width * 0.28}px)`
}
$('stick').onpointerdown = (e) => {
  if (anim || panel) return
  pointer = e.pointerId
  $('stick').setPointerCapture(pointer)
  steer(e)
}
$('stick').onpointermove = steer
$('stick').onlostpointercapture = (e) => {
  if (pointer === e.pointerId) {
    release()
    refresh()
    persist()
  }
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !anim) {
    if (panel) exitPanel()
    else if (playing) pause()
    return
  }
  if (panel || !playing || anim || e.repeat) return
  keys.add(e.code)
  if (e.code === 'KeyE' || e.code === 'Space') {
    e.preventDefault()
    interact()
  }
  if (e.code === 'KeyM' && s.scene === 'city') atlas()
  if (e.code === 'KeyF') toggleBike()
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', release)
window.addEventListener('pagehide', () => {
  if (playing) persist()
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden && playing) {
    release()
    persist()
  }
})
const held = (a, b) => Number(keys.has(a) || keys.has(b))
let elapsed = 0,
  lastRefresh = 0,
  lastSave = 0
function move(dt) {
  let dx = stick.x + held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
  let dy = stick.y + held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp')
  const manual = Math.hypot(dx, dy) > 0.1
  if (manual && auto) {
    auto = false
    refresh()
  }
  if (!manual && !auto) {
    if (s.moving) {
      refresh()
      persist()
    }
    s.moving = false
    return
  }
  s.moving = true
  const speed = s.riding ? bikes[s.bike].speed : s.gear.includes(1) ? 108 : 80
  let step = speed * dt
  if (auto) {
    while (points.length > 1 && distance(s, points[0]) < 0.1) points.shift()
    dx = points[0].x - s.x
    dy = points[0].y - s.y
    step = Math.min(step, Math.hypot(dx, dy))
  }
  const length = Math.max(0.001, Math.hypot(dx, dy))
  const x = s.x + (dx / length) * step,
    y = s.y + (dy / length) * step
  if (s.riding) {
    s.vertical = Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0
    if (!s.vertical) s.facing = Math.sign(dx)
  }
  if (valid(s.scene, x, s.y)) s.x = x
  if (valid(s.scene, s.x, y)) s.y = y
  if (auto && target && distance(s, target) < 3) {
    auto = false
    refresh()
    persist()
  } else if (elapsed - lastRefresh > 130) {
    if (!auto) refresh()
    else if (s.scene === 'city') map($('radar'), s, points)
    lastRefresh = elapsed
  }
  if (elapsed - lastSave > 1200) {
    persist()
    lastSave = elapsed
  }
}
let lastTime = 0
function loop(time) {
  requestAnimationFrame(loop)
  const dt = Math.min(50, time - lastTime)
  lastTime = time
  if (!playing) return
  if (!panel) {
    elapsed += dt
    if (anim) {
      anim.progress += dt / anim.duration
      if (anim.progress >= 1) {
        const done = anim.finish
        anim = null
        $('actions').hidden = false
        tone(990, 0.14)
        done()
      }
    } else move(dt / 1000)
  }
  engineSound(!panel && s.riding && s.moving && !document.hidden, s.bike)
  draw($('world'), s, company(), points, elapsed, anim, place())
}
document.fonts.ready.then(() => requestAnimationFrame(loop))
