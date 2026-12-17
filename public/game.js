import { sitePlay, siteJob } from './siteplay.js?v=14'
import { estateName, estateOrder, blockName, inEstate } from './estate.js?v=13'
import { beginChase, finishChase, pursue, walkCell } from './pursuit.js?v=13'
import {
  initShift,
  gameDay,
  clock,
  hour,
  rollover,
  reward,
  fee,
  target as packageGoal,
  bonus,
  goal,
} from './shift.js?v=10'
import {
  residence,
  estateEntrance,
  bed,
  closed,
  offDuty,
  closingPlan,
  sleepUntilMorning,
  routeLength,
  distanceText,
} from './duty.js?v=13'
import { dispatch } from './dispatch.js?v=13'
import { roadAt, instruction, permitted } from './rules.js?v=12'
import { passable, passAround } from './motion.js?v=13'
import { crash, advanceCase, caseText, remaining, tickCases, durations } from './incidents.js?v=13'
import { nearby, struckWalker } from './contacts.js?v=9'
import { tour } from './boulevard.js?v=12'
import {
  config,
  optionsKey,
  weather,
  climates,
  bikes,
  starts,
  orderDelay,
} from './settings.js?v=12'
import { tester } from './tester.js?v=12'
import { grade } from './terrain.js?v=12'
import {
  $,
  icon,
  modal,
  go,
  close,
  notify,
  tone,
  engineSound,
  save,
  load,
  sound,
} from './ui.js?v=4'
import {
  spawn,
  startAngle,
  ahead,
  bearing,
  clamp,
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
  nearest,
  route,
} from './world.js?v=13'
import { draw, cameras, turn, cameraBearing } from './art.js?v=14'
import { map, atlasControls } from './map.js?v=13'

const companies = [
  { name: 'Yemeksepeti', color: '#ec1854', tip: 20, tag: 'YS' },
  { name: 'Trendyol Go', color: '#ff6a0c', tip: 10, tag: 'GO' },
  { name: 'Getir', color: '#6642bc', tip: 30, tag: 'g' },
  { name: 'Götür', color: '#029579', tip: 15, tag: 'G' },
  { name: 'Migros Yemek', color: '#ed4921', tip: 5, tag: 'M' },
]
const customers = ['Deniz', 'Zeynep', 'Ali', 'Cem', 'İpek', 'Ayşe', 'Burak', 'Elif', 'Berk', 'Oya']
const equipment = [
  { name: 'Termal çanta', cost: 120, desc: 'Teslimat başına +25 ₺', icon: 'box' },
  { name: 'Spor bot', cost: 185, desc: '%35 daha hızlı yürüme', icon: 'walk' },
  { name: 'İletişimli kask', cost: 290, desc: 'Teslimat başına +45 ₺', icon: 'star' },
]
const key = 'kurye-kariyeri-1'
let s = load(key, null)
const motorDefaults = {
  camera: 0,
  heading: startAngle,
  parkAngle: startAngle,
  velocity: 0,
  lean: 0,
  worldVersion: 3,
}
if (s && s.worldVersion !== motorDefaults.worldVersion) {
  // Rebind saved jobs to the revised building and entrance indices.
  Object.assign(s, motorDefaults)
  const shop = shops[((s.offers - 1) * 7 + 1) % shops.length] || shops[0]
  const home = homes[((s.offers - 1) * 13 + 9) % homes.length] || homes[0]
  s.order.shop = shop.id
  s.order.home = home.id
  s.order.floor = Math.min(s.order.floor, home.floors - 1)
  const building = ['restaurant', 'pickup', 'leaveShop', 'load'].includes(s.stage) ? shop : home
  s.park = building.curb
  const pos =
    s.scene !== 'city'
      ? exit
      : s.stage === 'restaurant' || s.stage === 'offer'
        ? spawn
        : s.riding
          ? s.park
          : building
  Object.assign(s, point(pos.x, pos.y))
  if (s.stage === 'restaurant' || s.stage === 'offer') s.park = spawn
  if (s.riding) s.held = false
}
if (s) {
  s.velocity = 0
  s.moving = false
  s.lean = 0
  if (!valid('city', s.park.x, s.park.y)) {
    const { x, y } = nearest(s.park)
    s.park = point(x, y)
  }
  if (!valid(s.scene, s.x, s.y) && s.scene === 'city') {
    const old = nearest(s)
    s.x = old.x
    s.y = old.y
  }
}
let companyIndex = config.company
let free = false
let career = s
let nextWeather = 0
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
const cash = (n) => n.toLocaleString('tr-TR') + ' ₺'
const chip = (action, label, mark) =>
  `<button data-action="${action}" class="chip">${icon(mark)} ${label}</button>`
const persist = () => {
  if (!free) {
    career = s
    save(key, s)
  }
}
const weatherLabel = () => (s.weather === 'clear' ? 'Açık hava' : climates[s.weather])
function setWeather() {
  s.weather = weather(s.weather)
  nextWeather = elapsed + (70 + Math.random() * 80) * 1000
}
function endDuty(stage) {
  closePanel()
  const outside = s.stage === 'pickup' ? places[s.order.shop] : s.scene === 'flat' ? residence : s
  s.readyAt = 0
  s.order = null
  s.afterOrder = null
  change(stage, 'city', outside)
}
function stopWork(stage) {
  // Before pickup the player can give the job back. Once loaded, finish it first.
  if (s.site || s.held || s.cargo || s.stage === 'return' || s.stage === 'down') {
    s.afterOrder = stage
    closePanel()
    refresh()
    persist()
    notify(
      stage === 'homebound' ? 'Çıkışta ev rotan açılacak' : 'Son paket · Ardından serbest sürüş',
    )
  } else endDuty(stage)
}
function checkClosing() {
  if (free || s.incident || s.chase) return
  const plan = closingPlan(s)
  if (plan === 'now') {
    endDuty('homebound')
    notify('Mesai bitti · Ev rotan hazır', 3500)
  } else if (plan === 'after') {
    s.afterOrder = 'homebound'
    notify('Son paket · Çıkışta ev rotan açılacak', 3500)
    persist()
    refresh()
  }
}
function nextOrder() {
  if (s.afterOrder || closed(s)) return endDuty(s.afterOrder || 'homebound')
  s.order = null
  const wait = orderDelay(s.weather)
  if (!wait) return newOrder()
  closePanel()
  s.readyAt = Date.now() + wait * 1000
  change('wait')
}

function newOrder() {
  if (closed(s)) return endDuty('homebound')
  s.readyAt = 0
  const [shop, destination] = dispatch(s)
  const gated = (s.offers + 1) % 5 === 0
  const home = gated ? estateEntrance : destination
  s.recentHomes = [...(s.recentHomes || []), home.id].slice(-8)
  s.lastShop = shop.id
  s.order = {
    shop: shop.id,
    home: home.id,
    floor: Math.min(home.floors - 1, 2 + (s.offers % Math.max(1, home.floors - 2))),
    door: (s.offers + 1) % 3,
    customer: s.offers % customers.length,
  }
  // Every fifth offer has a longer gated delivery.
  if (gated) Object.assign(s.order, estateOrder(Math.floor(s.offers / 5)))
  s.offers++
  s.stage = 'offer'
  persist()
  refresh()
  offer()
}
const equipped = (i) => config.gear || s.gear.includes(i)
function pay() {
  return fee + (equipped(0) ? 25 : 0) + (equipped(2) ? 45 : 0)
}
function offer() {
  const shop = places[s.order.shop],
    home = places[s.order.home]
  const leg = (from, to) => distanceText(routeLength(from, route(from, to, 'city', true)))
  const pickupDistance = leg(s.riding ? s : s.park, shop.curb)
  const deliveryDistance = leg(shop.curb, home.curb)
  const address = s.order.block != null ? home.address + ' No. ' + home.number : home.address
  openPanel(
    'offer',
    'YENİ SİPARİŞ',
    `
    <div class="offerLayout"><div>
    <div class="row"><div class="tag" style="background:${company().color}">${company().tag}</div>
      <span>${company().name}<strong>${shop.food}</strong></span><h3>${cash(pay())}</h3></div>
    <div class="tip">${icon('box')}<span><h3>${shop.name}</h3>${shop.address}</span></div>
    <div class="tip">${icon('pin')}<span><h3>${s.order.block != null ? estateName + ' · ' + blockName(s) : home.name}</h3>${address} · Kat ${s.order.floor}</span></div>
    <div class="trip"><span>Restorana <b>${pickupDistance}</b></span><span>Teslimat <b>${deliveryDistance}</b></span></div>
    </div><div>
    <p>${progressText()}</p>
    ${go('accept', 'SİPARİŞİ KABUL ET', 'check')}
    ${dutyControls()}
    ${chip('skip', 'Sonraki sipariş', 'next')}</div></div>`,
  )
  tone(800, 0.14)
  tone(1100, 0.25, 0.15)
}
function visit(i) {
  nearby.length = 0
  release()
  const { x, y, heading, pan } = tour[i]
  Object.assign(s, {
    x,
    y,
    heading,
    park: point(x, y),
    parkAngle: heading,
    riding: true,
    camera: 3,
    stop: i,
    pan,
  })
  if (config.weather === 'random') s.weather = i < 4 ? 'clouds' : 'clear'
  rideBack = auto = false
  refresh()
}
function start(guided = config.mode === 'tour', rehearsal = false, nightRide = false) {
  $('home').hidden = true
  $('game').hidden = false
  nearby.length = 0
  law = {}
  nextPass = 0
  playing = true
  closePanel()
  free = guided || rehearsal || nightRide || config.mode === 'free'
  $('game').classList.toggle('tour', guided)
  s = free ? null : career
  const fresh = !s
  if (fresh) {
    const [, x, y, heading] = starts[rehearsal ? 0 : config.location]
    s = {
      company: free ? config.company : companyIndex,
      scene: 'city',
      ...motorDefaults,
      x,
      y,
      heading,
      parkAngle: heading,
      riding: true,
      park: point(x, y),
      money: 0,
      count: 0,
      offers: 0,
      gear: [],
      held: false,
      cargo: false,
      stage: 'free',
      order: null,
    }
  }
  initShift(s, nightRide ? 22 : rehearsal ? 12 : free ? config.startHour : 6)
  s.bike = config.bike
  s.camera = config.camera
  s.velocity = 0
  s.moving = false
  s.lean = 0
  auto = false
  rideBack = false
  lastLabel = ''
  previousFrame = ''
  setWeather()
  if (nightRide) s.weather = 'clear'
  if (!guided) s.pan = 0
  if (rehearsal) {
    s.weather = 'clear'
    if (rehearsal === 'site') site.startTrial()
    else {
      s.rehearsal = 'crash'
      s.stage = 'drill'
      s.camera = 0
      s.crossing = {
        ...ahead(s, s.heading, 16),
        a: s.heading + Math.PI / 2,
        seed: 100005,
        radius: 0.34,
      }
      s.crossing.center = point(s.crossing.x, s.crossing.y)
    }
  }
  if (s.incident) syncCase()
  else if (guided) visit(0)
  else if (fresh && !free) nextOrder()
  else {
    checkClosing()
    if (!s.chase && s.stage === 'wait' && (!config.delay || Date.now() >= s.readyAt)) newOrder()
    else {
      refresh()
      if (!s.chase && s.stage === 'offer') offer()
    }
  }
  if (!s.incident) showCase()
  updateClock()
  persist()
}
function choose() {
  openPanel(
    'choose',
    'ŞİRKETİNİ SEÇ',
    `
    <p>3 paketle 3.000 ₺, 4 paketle 3.900 ₺ kazan. Üçüncü pakette 300 ₺ prim var.</p>
    ${companies
      .map(
        (
          c,
          i,
        ) => `<button class="row ${i === companyIndex ? 'selected' : ''}" data-company="${i}" aria-pressed="${i === companyIndex}">
      <div class="tag" style="background:${c.color}">${c.tag}</div>
      <span><strong>${c.name}</strong><small>${cash(fee - c.tip)} ücret + ${cash(c.tip)} bahşiş</small></span>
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
    const owned = bike >= 0 || equipped(i)
    const locked = item.level > level()
    const desc = bike >= 0 ? `${item.speed} km/sa` : item.desc
    const status = owned
      ? s.bike === bike
        ? 'Aktif'
        : bike >= 0
          ? 'Seç'
          : config.gear && !s.gear.includes(i)
            ? 'Test'
            : 'Alındı'
      : locked
        ? 'Sv. ' + item.level
        : cash(item.cost)
    return `<button class="row" data-buy="${i}" ${(bike >= 0 ? s.bike === bike : owned || locked || item.cost > s.money || free) ? 'disabled' : ''}>
      ${icon(item.icon || 'bike')}<span><strong>${item.name}</strong><small>${desc}</small></span>
      <b>${status}</b></button>`
  })
  openPanel(
    'shop',
    'GARAJ',
    `<h3>${cash(s.money)} · Seviye ${level()}</h3>
    <p>Test sürümünde tüm motorlar açık. Ekipmanlar kariyerde alınabilir.</p>
    <div class="tip">${icon('shop')} Ekipman</div>${rows.slice(0, 3).join('')}
    <div class="tip">${icon('bike')} Motorlar</div>${rows.slice(3).join('')}`,
  )
  $('panel').scrollTop = scroll
}
function buy(index) {
  const item = [...equipment, ...bikes][index]
  const bike = index - equipment.length
  if (bike >= 0) {
    config.bike = s.bike = bike
    save(optionsKey, config)
  } else {
    if (free || item.cost > s.money || equipped(index)) return
    s.gear.push(index)
    s.money -= item.cost
  }
  tone(1000, 0.2, 0.1)
  persist()
  refresh()
  garage()
}
function openPanel(id, title, html) {
  release()
  panel = id
  $('panel').classList.toggle('settings', id === 'tester' || id === 'controls')
  modal(title, html)
}
function closePanel() {
  panel = ''
  close()
}
function help() {
  previous = panel
  const tips = [
    [
      'walk',
      'Ok tuşlarıyla yön ver, GAZ ile hızlan ve FREN ile yavaşla. Tek çubuk kullanıyorsan kumandayı yukarı it. Sağa ve sola yön ver, fren için aşağı çek. Durduktan sonra bırakıp yeniden aşağı çekersen geri gidersin. Mola menüsünden okları veya çubuğu ayrı pedallarla kullanabilirsin. Yürürken çubuk kameraya göre yön verir. Klavyede WASD veya yön tuşlarını kullan.',
    ],
    [
      'camera',
      'Kamera düğmesi veya C tuşuyla takip, geniş açı, kask ve cadde arasında geçiş yap. Bakmak istediğin yöne sürükle. İki kez dokunarak ortala. Mola menüsünden kaydırma yönünü ters çevirebilirsin.',
    ],
    [
      'route',
      'Kalan mesafe mavi rotaya göre güncellenir. Yolu takip et veya “Rotayı izle”ye dokun. Hedefe varınca sağdaki düğmeyle işlem yap. Klavyede E tuşunu kullanabilirsin.',
    ],
    [
      'home',
      'Kariyerde Mola menüsünden mesaiyi kapatıp gezebilir veya evine dönebilirsin. 02.00–06.00 arasında yeni sipariş gelmez. Evde yatağa gidip sabaha kadar uyuyabilirsin. Yeni sipariş almak için mesaiyi tekrar aç.',
    ],
    [
      'location',
      'Şerit takibi gaz verirken yönü dengeler. Otomatik sürüş hız sınırlarına, ışıklara, DUR ve yol ver levhalarına uyar. Elle sürerken hız göstergesindeki uyarıları takip et.',
    ],
    [
      'walk',
      'Çarpma hızına göre yaralanma hafif, orta, ağır veya kritik olur. Yaya kazalarında polis tutanak tutar ve ambulans gelir. Duruşma 2–4 oyun günü sonra yapılır. Bir oyun günü 12 dakika sürer. Mahkeme beraat veya 5 dakika hapis kararı verebilir. Bu olaylar kurgusaldır.',
    ],
    [
      'star',
      'Gün 06.00’da başlar ve 12 dakika sürer. Akşam sokak lambaları ve motor farı otomatik yanar. Uzun farı sürüş kontrollerinden veya L tuşuyla açabilirsin. Paket başına bahşişle birlikte 900 ₺ kazanırsın. Her gün üçüncü pakette 300 ₺ prim alırsın. Sonrasında teslimatlara devam edebilirsin.',
    ],
    [
      'home',
      'Vadi Park her beşinci teklifte çıkar. Motoru dışarı park et, kaskını çıkar ve daireye yürü. İptal 500 ₺. Kavga sırasında hareket edebilir, Vur (E) veya Koru (Q) tuşlarını kullanabilirsin. Toplu dava cezası 45 saniye.',
    ],
    [
      'bike',
      'Kaza denemesinde motoru kendin sür. 112’yi ara, polise ifade ver veya kaçmayı seç. Takipte 90 metre fark açabilir ya da 20 saniye sonra 25 metre önde kalabilirsin. Plakan dosyada kalır. Denemelerde hapis 45 saniyedir.',
    ],
    ['box', 'Restorana gir, paketi tezgahtan al. Dışarı çıkıp motorun çantasına yerleştir.'],
    [
      'door',
      'Adreste motordan in, paketi al ve asansörle kata çık. Doğru kapıya teslim edip sokağa dön.',
    ],
    [
      'shop',
      'Her üç teslimatta seviye atlarsın. Testte motorlar açık. Kazancınla garajdan ekipman alabilirsin.',
    ],
  ]
  openPanel(
    'help',
    'NASIL OYNANIR?',
    tips.map(([mark, t]) => `<div class="tip">${icon(mark)}<p>${t}</p></div>`).join('') +
      go('close', 'ANLADIM', 'check'),
  )
}
function progressText() {
  const { packages: n, earnings } = s.shift
  const extra =
    n >= packageGoal
      ? 'Günlük prim alındı'
      : cash(bonus) + ' prim için ' + (packageGoal - n) + ' paket kaldı'
  return 'Bugün ' + n + ' paket · ' + cash(earnings) + ' / ' + cash(goal) + '<br>' + extra
}
function updateClock() {
  const time = clock(s)
  if ($('clock').textContent === time) return
  $('clock').textContent = time
  $('stats').classList.toggle('night', hour(s) >= 18 || hour(s) < 6)
}
function dutyControls() {
  if (free || s.incident || s.chase) return ''
  if (s.scene === 'flat') return chip('leaveFlat', 'Evden çık', 'door')
  const buttons = []
  let note = ''
  if (offDuty(s)) {
    if (!closed(s)) buttons.push(chip('resumeWork', 'Mesaiyi aç', 'play'))
    else note = 'Siparişler 06.00’da açılır.'
  } else if (s.afterOrder) {
    note =
      s.afterOrder === 'homebound'
        ? 'Çıkışta ev rotan açılacak.'
        : 'Çıkışta serbest sürüşe geçeceksin.'
    if (!closed(s)) buttons.push(chip('keepWorking', 'Mesaide kal', 'play'))
  } else if (s.held || s.cargo)
    note = 'Mesaiyi kapatırsan bu paketi teslim ettikten sonra yeni sipariş gelmez.'
  if (['pickup', 'restaurant'].includes(s.stage))
    note += ' Paketi almadan ayrılırsan sipariş başka kuryeye geçer.'
  if (s.stage !== 'offline' && s.afterOrder !== 'offline')
    buttons.push(
      chip('offline', offDuty(s) || s.afterOrder ? 'Serbest gez' : 'Mesaiyi kapat', 'pause'),
    )
  if (s.stage !== 'homebound' && s.afterOrder !== 'homebound')
    buttons.push(chip('toFlat', 'Eve dön', 'home'))
  return (note ? '<p>' + note + '</p>' : '') + '<div class="duty">' + buttons.join('') + '</div>'
}
function pause() {
  openPanel(
    'pause',
    'MOLA',
    `<h3>${company().name} · ${bikes[s.bike].name}</h3>
    <p>${s.count} teslimat · ${cash(s.money)} · ${gameDay(s)}. gün · ${clock(s)}</p>
    ${free ? '' : `<div class="tip">${icon('star')}<p>${progressText()}<br>Yeni gün 06.00’da başlar.</p></div>`}
    ${!free && s.previousShift ? `<p>Dün · ${s.previousShift.packages} paket · ${cash(s.previousShift.earnings)}</p>` : ''}
    ${s.docket?.length ? s.docket.map((c) => '<p>Dosya #' + c.id + ' · Duruşmaya ' + Math.ceil((c.due - s.dutyTime) / 1000) + ' sn</p>').join('') : ''}
    ${dutyControls()}
    ${s.rehearsal ? chip('retry', 'Senaryoyu yeniden başlat', 'play') : ''}
    ${go('close', 'DEVAM ET')}${chip('controls', 'Sürüş kontrolleri', 'bike')}${chip('help', 'Nasıl oynanır?', 'help')}
    ${chip('toggle', sound ? 'Sesi kapat' : 'Sesi aç', sound ? 'volume' : 'mute')}
    ${s.stage === 'offer' ? chip('company', 'Şirket değiştir', 'bike') : ''}
    ${chip('home', free ? 'Ana menüye dön' : 'Kaydet ve ana menüye dön', 'home')}`,
  )
}
function atlas() {
  openPanel(
    'map',
    'BAHÇELİEVLER',
    `<canvas id="atlas" width="900" height="900"></canvas>
    <div class="mapControls"><button id="zoomOut" aria-label="Uzaklaştır">−</button><a href="./kaynaklar.html" target="_blank" rel="noopener">ABB · © OpenStreetMap · Overture · Copernicus</a><button id="zoomIn" aria-label="Yakınlaştır">+</button></div>
    <p id="parcel">Kat ve kapı numaralarını görmek için bir binaya dokun.</p><div class="tip">${icon('route')} Mavi ok sensin. ${points.length ? 'Sarı işaret hedefin.' : ''}</div>
    <p>${$('objective').innerText.replace('\n', ' · ')}</p>${go('close', 'HARİTAYI KAPAT', 'check')}`,
  )
  atlasControls($('atlas'), s, points)
}
function exitPanel() {
  if (panel === 'controls' || (panel === 'help' && previous === 'pause')) return pause()
  closePanel()
}
function menu() {
  if (
    new URLSearchParams(location.search).has('gece') ||
    s.rehearsal ||
    (s.stop != null && new URLSearchParams(location.search).get('cadde') === '7')
  )
    history.replaceState(null, '', location.pathname)
  persist()
  release()
  playing = false
  $('game').classList.remove('incident', 'cell', 'chasing')
  $('caseHud').hidden = true
  $('home').hidden = false
  $('game').hidden = true
  s = career
  free = false
  summary()
  closePanel()
}
function resetTrial() {
  const kind = s.rehearsal
  menu()
  start(false, kind)
}
function trialDone(message) {
  release()
  s.stage = 'complete'
  s.crossing = null
  s.site = null
  s.held = s.cargo = false
  s.order = null
  s.scene = 'city'
  s.riding = true
  Object.assign(s, spawn)
  s.heading = startAngle
  s.pan = 0
  refresh()
  openPanel(
    'complete',
    'DENEME BİTTİ',
    `<h3>${message}</h3><p>Kariyer kaydın değişmedi.</p>${go('retry', 'TEKRAR DENE')}${chip('home', 'Ana menü', 'home')}`,
  )
}
function leaveSite() {
  if (s.rehearsal)
    return trialDone(
      s.site.cancelled ? 'İptal cezası · −500 ₺' : 'Teslimat tamamlandı · ' + cash(s.money),
    )
  s.site = null
  s.held = s.cargo = false
  s.riding = true
  s.pan = 0
  s.heading = s.parkAngle
  s.camera = config.camera
  change('offer', 'city', s.park)
  nextOrder()
}
const site = sitePlay({
  state: () => s,
  change,
  refresh,
  open: openPanel,
  close: closePanel,
  chip,
  finish: leaveSite,
  trial: syncCase,
  animate,
  release,
})
$('siteTrial').onclick = () => start(false, 'site')
$('crashTrial').onclick = () => start(false, 'crash')
// A second finger can press a fight button while the first is steering.
for (const [id, act] of [
  ['strike', site.punch],
  ['guardBlock', site.cover],
]) {
  const button = $(id)
  button.onpointerdown = (e) => {
    if (e.pointerType === 'touch') act()
  }
  button.onclick = (e) => {
    if (e.pointerType !== 'touch') act()
  }
}
const actions = {
  ...site.actions,
  retry: resetTrial,
  close: exitPanel,
  help,
  controls: () =>
    driving(() => {
      s.pan = 0
      inputLayout()
    }),
  pause,
  map: atlas,
  shop: garage,
  home: menu,
  skip: nextOrder,
  offline: () => stopWork('offline'),
  toFlat: () => stopWork('homebound'),
  leaveFlat: () => endDuty('offline'),
  keepWorking: () => {
    s.afterOrder = null
    closePanel()
    refresh()
    persist()
  },
  resumeWork: () => {
    closePanel()
    nextOrder()
  },
  sleep: () => {
    closePanel()
    sleepUntilMorning(s)
    change('awake')
    notify('Günaydın · ' + gameDay(s) + '. gün · 06.00', 3000)
  },
  toggle: () => {
    document.querySelector('.utilities [data-action=sound]').click()
    pause()
  },
  company: () => {
    companyIndex = s.company
    choose()
  },
  hire: () => {
    if (!playing) {
      config.company = companyIndex
      save(optionsKey, config)
      return start()
    }
    s.company = companyIndex
    persist()
    offer()
  },
  accept: () => {
    closePanel()
    change('restaurant')
  },
}
const { summary, driving } = tester({
  open: openPanel,
  close: closePanel,
  companies,
  cameras,
  key,
  hasSave: () => !!career,
  onApply: () => {
    companyIndex = config.company
  },
})
$('start').onclick = () => (career || config.mode !== 'career' ? start() : choose())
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
  if (s.chase)
    return [
      null,
      'Polis takibi · ' + Math.round(s.chase.gap) + ' m',
      s.chase.duration < 20 ? '90 m fark aç veya teslim ol' : '25 m fark aç veya teslim ol',
      'Teslim ol',
    ]
  if (s.stage === 'drill')
    return [
      null,
      'Yaya kazası · Deneme',
      'Gazla ilerle. Frenle durabilir veya yön değiştirebilirsin.',
      'Başa dön',
    ]
  if (s.stage === 'complete') return [null, 'Deneme tamamlandı', 'Kariyerin korunuyor', 'Ana menü']
  if (s.site) {
    const job = siteJob(s)
    if (job) return job
  }
  if (s.stop != null)
    return [
      null,
      tour[s.stop].name,
      '7. Cadde   ·   ' + (s.stop + 1) + ' / ' + tour.length,
      s.stop === tour.length - 1 ? 'Turu bitir' : 'Sonraki durak',
    ]
  if (s.stage === 'free')
    return [null, bikes[s.bike].name, weatherLabel() + ' · Serbest sürüş', 'Test menüsü']
  if (s.stage === 'offline')
    return [
      null,
      'Serbest gez',
      closed(s) ? 'Mesai 06.00’da açılır' : 'Mesai kapalı',
      closed(s) ? 'Eve dön' : 'Mesaiyi aç',
    ]
  if (s.stage === 'homebound') {
    if (!s.riding && distance(s.park, residence.curb) > 5 && distance(s, residence) > 15)
      return [s.park, 'Motora dön', 'Eve dönüş', 'Motora bin']
    return [
      s.riding ? residence.curb : residence,
      'Eve dönüş',
      '7. Cadde · No. ' + residence.number,
      s.riding ? 'Motordan in' : 'Eve gir',
    ]
  }
  if (s.stage === 'rest') return [bed, 'Evim', 'Yatağa git · 06.00’ya kadar uyu', 'Dinlen']
  if (s.stage === 'awake') return [exit, 'Evim', 'Mesai kapalı', 'Evden çık']
  if (s.stage === 'wait')
    return [
      null,
      'Sipariş bekleniyor',
      weatherLabel() + ' · ' + Math.max(0, Math.ceil((s.readyAt - Date.now()) / 1000)) + ' sn',
      'Harita',
    ]

  const shop = places[s.order.shop],
    home = places[s.order.home]
  const floor = s.order.floor + '. kat'
  const unit = floor + ' · Daire ' + flat()
  const besideBike = () => {
    for (const side of [1, -1]) {
      const spot = ahead(s.park, s.parkAngle + (side * Math.PI) / 2, 1.16)
      if (valid('city', spot.x, spot.y)) return spot
    }
    return s.park
  }
  switch (s.stage) {
    case 'offer':
      return [null, 'Serbest sürüş', company().name, 'Yeni sipariş']
    case 'restaurant':
      if (!s.riding && distance(s.park, shop.curb) > 5)
        return [s.park, 'Önce motora dön', shop.name, 'Motora bin']
      return [
        s.riding ? shop.curb : shop,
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
      if (s.order.block != null)
        return s.riding
          ? [home.curb, estateName, blockName(s) + ' · Güvenlik girişi', 'Site yoluna gir']
          : [s.park, 'Motora dön', estateName, 'Motora bin']
      if (!s.riding && distance(s.park, home.curb) > 5)
        return [s.park, home.name, 'Paket çantada', 'Motora bin']
      return [
        s.riding ? home.curb : besideBike(),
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
      if (s.site) return [exit, 'Site bahçesine dön', 'Motor güvenliğin önünde', 'Bahçeye çık']
      return [
        exit,
        'Sokağa dön',
        s.afterOrder ? 'Mesai bitti' : 'Yeni sipariş bekliyor',
        'Dışarı çık',
      ]
  }
}

let target = null,
  near = false,
  lastLabel = '',
  rideBack = false
function updateDistance() {
  const el = $('distanceLeft')
  if (!el) return
  const text = near ? 'Vardın' : distanceText(routeLength(s, points)) + ' kaldı'
  if (el.textContent !== text) el.textContent = text
}
function refresh() {
  const [dest, title, detail, label] = job()
  target = rideBack ? s.park : dest
  const radius = inEstate(s)
    ? s.riding
      ? 1.22
      : 1.04
    : s.riding
      ? 4.2
      : target === s.park
        ? 1.95
        : s.scene === 'city'
          ? 1.18
          : 0.78
  // A manually driven scooter can stop anywhere between the marker and the barrier.
  near =
    !target ||
    distance(s, target) <= radius ||
    (s.stage === 'gate' && s.y < target.y && Math.abs(s.x) < 4.5)
  if (near) auto = false
  points = near ? [] : route(s, target, s.scene, s.riding)
  const button = near ? (rideBack ? 'Motora bin' : label) : auto ? 'Durdur' : 'Rotayı izle'
  const canRide = s.scene === 'city' && !s.held && !s.rehearsal && !s.chase
  $('game').classList.toggle('chasing', !!s.chase)
  $('actions').hidden = !!anim || s.stage === 'fight'
  $('combat').hidden = s.stage !== 'fight'
  const ridingLabel = s.riding
    ? 'İn'
    : distance(s, s.park) <= 1.95
      ? 'Bin'
      : rideBack
        ? 'Vazgeç'
        : 'Motora dön'
  const info = [
    title,
    detail,
    button,
    ridingLabel,
    s.afterOrder,
    canRide,
    s.money,
    s.count,
    gameDay(s),
    near,
    auto,
    rideBack,
    s.scene,
  ].join('|')
  if (info !== lastLabel) {
    lastLabel = info
    $('balance').textContent = cash(s.money)
    updateClock()
    const after = s.afterOrder === 'homebound' ? 'Çıkışta eve dönüş' : 'Çıkışta serbest sürüş'
    const { packages, earnings } = s.shift
    const progress = Math.min(100, (earnings / goal) * 100)
    const daily = `<div class="daily">${gameDay(s)}. gün · ${packages < packageGoal ? packages + '/' + packageGoal : packages} paket · ${cash(earnings)}<i style="width:${progress}%"></i></div>`
    $('objective').innerHTML = `<b>${rideBack ? 'Motora dön' : title}</b><small>${detail}</small>
      ${target ? '<span id="distanceLeft"></span>' : ''}
      ${s.afterOrder ? '<small>' + after + '</small>' : ''}
      ${free ? '' : daily}`
    $('action').innerHTML = icon(near ? 'next' : auto ? 'stop' : 'route') + ' ' + button
    $('action').classList.toggle('active', auto)
    $('ride').hidden =
      !canRide || (near && ['restaurant', 'deliver', 'homebound'].includes(s.stage))
    $('ride').innerHTML = icon(s.riding ? 'walk' : 'bike') + ' ' + ridingLabel
    inputLayout()
    $('camera').hidden = !s.riding
    $('mapButton').hidden = s.scene !== 'city'
    $('speed').classList.toggle('estate', inEstate(s))
  }
  updateDistance()
  if (s.scene === 'city') map($('radar'), s, points)
}

function change(stage, scene = s.scene, position = s) {
  if (s.site && s.stage !== stage) s.site.since = 0
  s.stage = stage
  if (s.scene !== scene) nearby.length = 0
  s.scene = scene
  s.x = position.x
  s.y = position.y
  s.moving = false
  s.velocity = s.lean = 0
  if (scene !== 'city' && scene !== 'estate') s.heading = 0
  else if (scene === 'city' && !s.riding && position !== s) s.heading = bearing(s, s.park)
  auto = false
  rideBack = false
  refresh()
  persist()
}
function inputLayout() {
  const mode = s.riding ? config.drive : 'stick'
  $('game').dataset.drive = mode
  $('stick').hidden = mode === 'arrows'
  $('arrows').hidden = mode !== 'arrows'
  $('pedals').hidden = mode === 'stick'
}
function toggleBike() {
  if (s.incident || s.chase || s.rehearsal) return
  if (anim || panel || s.scene !== 'city' || s.held) return
  release()
  if (s.riding) {
    const onFoot = { scene: 'city', riding: false }
    const spot = [1, -1, 1.4, -1.4, 0.55, -0.55, 2, 0]
      .map((side) => ahead(s, s.heading + (side * Math.PI) / 2, 1.16))
      .find((p) => passable(onFoot, p.x, p.y) && passable(onFoot, (s.x + p.x) / 2, (s.y + p.y) / 2))
    if (!spot) return notify('İnmek için biraz boşluk bırak')
    s.parkAngle = s.heading
    s.park = point(s.x, s.y)
    s.riding = false
    change(s.stage, 'city', spot)
    if (target) s.heading = bearing(s, target)
    persist()
  } else if (distance(s, s.park) <= 1.95) {
    s.riding = true
    s.heading = s.parkAngle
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
  const { amount, premium } = reward(s, pay())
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
    <p>${premium ? '<strong>+' + cash(premium) + ' günlük prim dahil</strong><br>' : ''}${progressText()}</p>
    <div class="tip">${icon('shop')}<p>${s.count % 3 === 0 ? 'Seviye atladın! ' : ''}Bakiyen ${cash(s.money)}. Garajdan ekipman ve motor alabilirsin.</p></div>
    ${go('close', 'ASANSÖRE DÖN')}`,
  )
}
function interact() {
  if (panel || anim || !playing || s.incident) return
  if (s.chase) {
    finishChase(s, 'surrender')
    return syncCase()
  }
  if (s.stage === 'drill') return resetTrial()
  if (s.stage === 'complete') return menu()
  if (s.stop != null && !rideBack && s.stop + 1 < tour.length) return visit(s.stop + 1)
  if (s.stage === 'free' && !rideBack) return menu()
  if (s.stage === 'wait' && !rideBack) return atlas()
  if (s.stage === 'offline' && !rideBack) return closed(s) ? endDuty('homebound') : nextOrder()
  if (!near) {
    auto = !auto
    if (!auto) s.velocity = 0
    refresh()
    return
  }
  if (s.site && site.interact()) return
  if (!rideBack && s.stage === 'deliver' && s.order.block != null) {
    if (!s.riding) return toggleBike()
    s.park = point(s.x, s.y)
    s.parkAngle = s.heading
    return site.enter()
  }
  if (rideBack || (s.riding && s.stage !== 'offer')) return toggleBike()
  switch (s.stage) {
    case 'homebound':
      if (target === s.park) return toggleBike()
      s.pan = 0
      change('rest', 'flat', exit)
      break
    case 'rest':
      openPanel(
        'rest',
        'EVİM',
        `
        <h3>${clock(s)} · ${gameDay(s)}. gün</h3>
        <p>Bugün ${s.shift.packages} paket teslim ettin ve ${cash(s.shift.earnings)} kazandın.</p>
        <p>${gameDay(s) + 1}. gün saat 06.00’da uyanacaksın. Mesaiyi sen açana kadar sipariş gelmez.</p>
        ${go('sleep', '06.00’YA KADAR UYU', 'check')}
        ${chip('leaveFlat', 'Evden çık', 'door')}`,
      )
      break
    case 'awake':
      endDuty('offline')
      break
    case 'offer':
      offer()
      break
    case 'restaurant':
      if (distance(s.park, places[s.order.shop].curb) > 5) return toggleBike()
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
      if (distance(s.park, places[s.order.home].curb) > 5) return toggleBike()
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
      nextOrder()
      break
  }
}
function switchCamera() {
  if (!s.riding || panel || anim || s.incident) return
  s.pan = 0
  s.camera = (s.camera + 1) % cameras.length
  if (s.stop == null) {
    config.camera = s.camera
    save(optionsKey, config)
  }
  notify(cameras[s.camera] + ' kamerası', 1050)
  persist()
}
$('camera').onclick = switchCamera
$('action').onclick = interact
$('ride').onclick = toggleBike

// Each contact owns one control. Releasing a pedal leaves the steering finger down.
const contacts = new Map()
function endContact(e) {
  const button = contacts.get(e.pointerId)
  if (!button) return
  contacts.delete(e.pointerId)
  button.classList.remove('down')
  if (button.id === 'brake') braking = false
  if (playing && !panel && !s.incident) {
    refresh()
    persist()
  }
}
for (const button of document.querySelectorAll('#pedals button, #arrows button')) {
  button.oncontextmenu = (e) => e.preventDefault()
  button.onpointerdown = (e) => {
    if (!playing || !s.riding || panel || anim || button.classList.contains('down')) return
    e.preventDefault()
    button.setPointerCapture(e.pointerId)
    contacts.set(e.pointerId, button)
    button.classList.add('down')
  }
  button.onpointerup = button.onpointercancel = button.onlostpointercapture = endContact
}
const pressed = (id) => Number($(id).classList.contains('down'))
const keys = new Set()
let stick = point(0, 0),
  pointer = null
let steering = 0,
  braking = false
function release() {
  for (const button of contacts.values()) button.classList.remove('down')
  contacts.clear()
  keys.clear()
  steering = 0
  braking = false
  stick = point(0, 0)
  pointer = null
  $('stick').firstElementChild.style.transform = ''
  if (s) {
    s.moving = false
    s.velocity = s.lean = 0
  }
  engineSound(false)
}
function steer(e) {
  if (pointer !== e.pointerId) return
  const { x, y, width } = $('stick').getBoundingClientRect()
  let dx = e.clientX - x - width / 2,
    dy = e.clientY - y - width / 2
  if (!s.incident && s.riding && config.drive === 'split') dy = 0
  const length = Math.hypot(dx, dy)
  const raw = clamp((length / width - 0.042) / 0.257, 0, 1)
  const scale = (raw * (0.48 + 0.52 * raw)) / (length || 1)
  stick = point(dx * scale, dy * scale)
  $('stick').firstElementChild.style.transform =
    `translate(${stick.x * width * 0.28}px,${stick.y * width * 0.28}px)`
}
$('stick').onpointerdown = (e) => {
  if (anim || panel || pointer !== null) return
  pointer = e.pointerId
  $('stick').setPointerCapture(pointer)
  steer(e)
}
$('stick').onpointermove = steer
$('stick').onlostpointercapture = (e) => {
  if (pointer === e.pointerId) {
    pointer = null
    if (!pressed('brake')) braking = false
    stick = point(0, 0)
    $('stick').firstElementChild.style.transform = ''
    if (playing && !panel && !s.incident) {
      refresh()
      persist()
    }
  }
}
window.addEventListener('keydown', (e) => {
  if (e.code === 'Escape' && !anim) {
    if (panel) exitPanel()
    else if (playing) pause()
    return
  }
  if (panel || !playing || anim || e.repeat) return

  if (s.stage === 'fight' && !s.incident && e.code === 'KeyQ') return site.cover()
  if (s.incident) {
    if (s.incident.phase === 'cell') keys.add(e.code)
    if (e.code === 'KeyE' || e.code === 'Space') {
      e.preventDefault()
      $('caseNext').click()
    }
    return
  }
  keys.add(e.code)
  if (e.code === 'KeyE' || e.code === 'Space') {
    e.preventDefault()
    interact()
  }
  if (e.code === 'KeyM' && s.scene === 'city') atlas()
  if (e.code === 'KeyF') toggleBike()
  if (e.code === 'KeyC') switchCamera()
  if (e.code === 'KeyL' && s.riding) {
    config.highBeam = !config.highBeam
    save(optionsKey, config)
    notify(config.highBeam ? 'Gece farı · Uzun' : 'Gece farı · Kısa')
  }
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
window.addEventListener('blur', release)
window.addEventListener('pagehide', () => {
  if (playing) persist()
})
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) lastTime = 0
  if (document.hidden && playing) {
    release()
    persist()
  }
})
const held = (a, b) => Number(keys.has(a) || keys.has(b))
let elapsed = 0,
  lastRefresh = 0,
  lastSave = 0
let nextPass = 0
let law = {},
  note = '',
  lastWarning = 0
const messages = {
  red: 'Kırmızı ışık',
  amber: 'Sarı ışık',
  green: 'Yeşil ışık',
  cross: 'Yaya geçidi',
  yield: 'Yol ver',
  stop: 'DUR',
}
function trafficGuide() {
  if (!s.riding || s.scene !== 'city') return null
  const road = roadAt(s.x, s.y, s.heading)
  const rule = instruction(law, s.x, s.y, s.heading, elapsed, Math.abs(s.velocity), nearby)
  const limit = road?.seg.limit || 30
  const speeding = s.velocity * 3.6 > limit + 1
  const reverse = road?.wrong && road.dist < road.seg.width / 2 && s.velocity > 1.5
  let msg = rule && rule.d < 21 ? messages[rule.state] : ''
  if (rule?.wait && rule.room < 8)
    msg = rule.state === 'cross' ? 'Yayaya yol ver' : rule.state === 'stop' ? 'DUR' : msg + ' · Dur'
  if (reverse) msg = 'Ters yön'
  if (!msg && speeding) msg = 'Hız sınırı'
  const danger = reverse || speeding || rule?.wait
  const label = limit + '|' + msg + '|' + danger
  if (note !== label) {
    note = label
    $('limit').textContent = limit
    $('trafficHint').textContent = msg
    $('speed').classList.toggle('danger', !!danger)
  }
  if (
    !auto &&
    rule?.wait &&
    rule.room < -0.55 &&
    rule.room > -2.75 &&
    s.velocity > 1 &&
    elapsed - lastWarning > 2200
  ) {
    notify(messages[rule.state] + ' ihlali', 1400)
    lastWarning = elapsed
  }
  return { road, rule, limit }
}
function showCase() {
  const c = s.incident
  $('game').classList.toggle('incident', !!c)
  $('game').classList.toggle('cell', c?.phase === 'cell')
  $('game').classList.toggle('groupCase', c?.kind === 'group')
  $('caseHud').hidden = !c
  if (c?.phase === 'cell') $('stick').hidden = false
  if (!c) return
  const [title, detail, action, alt] = caseText(s)
  $('caseAlt').hidden = !alt
  $('caseAlt').textContent = alt || ''
  $('caseNumber').textContent =
    (s.rehearsal ? 'Deneme' : 'Ankara') + ' · Dosya ' + String(c.id).padStart(3, '0')
  $('caseTitle').textContent = title
  $('caseDetail').textContent = detail
  $('countdown').hidden = c.phase !== 'cell'
  if (c.phase === 'cell') $('countdown').textContent = remaining(c, Date.now())
  $('caseNext').hidden = !action
  $('caseNext').textContent = action || ''
}
function syncCase() {
  release()
  auto = false
  law = {}
  previousFrame = ''
  s.pan = 0
  showCase()
  if (!s.incident) {
    lastLabel = ''
    refresh()
    if (s.chase) notify('Takip başladı · Haritadaki kırmızı araç polis')
    else notify(s.docket?.length ? 'Duruşma takvimi Mola menüsünde' : 'Dosya kapandı')
  } else {
    const phase = s.incident.phase
    if (phase === 'impact') tone(85, 0.5)
    else if (phase === 'police' || phase === 'rescue') {
      for (let i = 0; i < 6; i++) tone(i % 2 ? 550 : 730, 0.32, i * 0.32)
    } else tone(640, 0.22)
  }
  persist()
}
function caseAction(alt) {
  const c = s.incident
  if (!playing || panel || !c || $(alt ? 'caseAlt' : 'caseNext').hidden) return
  if (alt && c.phase === 'report') {
    beginChase(s)
    return syncCase()
  }
  if (c.phase === 'court') c.defense = alt ? 'record' : 'accept'
  if (!advanceCase(s, Date.now())) return
  syncCase()
  if (!s.incident && s.rehearsal)
    return trialDone(
      c.kind === 'group'
        ? 'Toplu dava · Tahliye'
        : c.guilty
          ? 'Ceza tamamlandı · Tahliye'
          : 'Beraat',
    )
}
$('caseNext').onclick = () => caseAction(false)
$('caseAlt').onclick = () => caseAction(true)
function updateShift(dt) {
  const now = Date.now()
  // Finish the current handover or lift animation before a scheduled hearing.
  if (tickCases(s, dt, now, !anim && !s.chase && !s.site)) syncCase()
  checkClosing()
  updateClock()
  if (rollover(s)) {
    if (!free)
      notify(
        'Yeni gün · Dün ' + s.previousShift.packages + ' paket, ' + cash(s.previousShift.earnings),
        3600,
      )
    if (!s.incident) refresh()
    persist()
  }
  if (s.incident?.phase === 'cell') {
    const text = remaining(s.incident, now)
    if ($('countdown').textContent !== text) $('countdown').textContent = text
  }
  if (!free && elapsed - lastSave > (durations[s.incident?.phase] ? 1800 : 5000)) {
    persist()
    lastSave = elapsed
  }
}
function move(dt) {
  let dx = stick.x + held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft')
  let dy = stick.y + held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp')
  if (s.riding && config.drive !== 'stick') {
    dx += pressed('right') - pressed('left')
    if (pressed('brake')) {
      dy = 1
      if (pressed('gas')) braking = true
    } else if (pressed('gas')) dy = -1
  }
  if (dy < 0.1) braking = false
  const strength = Math.min(1, Math.hypot(dx, dy))
  const manual = strength > 0.045
  if (manual && auto) {
    auto = false
    refresh()
  }
  const guide = trafficGuide()
  const motor = bikes[s.bike]
  const speed = s.riding ? (inEstate(s) ? 5.2 : motor.speed / 3.6) : equipped(1) ? 4.45 : 3.28
  const incline = s.scene === 'city' ? grade(s.x, s.y, s.heading) : 0
  const grip = s.weather === 'snow' ? 0.74 : s.weather === 'rain' ? 0.87 : 1
  const acceleration = s.riding ? motor.accel * grip - 9.81 * incline : 12
  const approach = (v, target, d) => v + clamp(target - v, -d, d)
  const before = point(s.x, s.y)
  let steer = 0
  if (auto) {
    const cap = guide ? permitted(guide.rule, guide.limit / 3.6) : speed
    s.velocity = Math.min(speed, cap, Math.max(0, s.velocity) + dt * acceleration)
    let budget = s.velocity * dt
    while (points.length && budget > 0) {
      const next = points[0],
        dist = distance(s, next)
      if (dist < 0.02) {
        points.shift()
        continue
      }
      const desired = bearing(s, next)
      const diff = turn(s.heading, desired)
      steer = clamp(diff * 1.5, -1, 1)
      const amount = Math.min(dist, budget, 0.18)
      const newHeading =
        s.heading + diff * clamp((amount / (s.velocity || 1)) * (s.riding ? 10 : 16), 0, 1)
      const p = ahead(s, desired, amount)
      if (!passable(s, p.x, p.y, desired)) {
        s.velocity = 0
        if (elapsed >= nextPass) {
          passAround(s, points)
          nextPass = elapsed + 340
        }
        break
      }
      s.heading = newHeading
      Object.assign(s, p)
      budget -= amount
      if (amount === dist) points.shift()
    }
    if (!points.length || distance(s, target) < 0.045) {
      auto = false
      s.velocity = 0
      refresh()
      persist()
    }
  } else if (manual || Math.abs(s.velocity) > 0.015 || Math.abs(steering) > 0.01) {
    let heading = s.heading
    if (s.riding) {
      const horizontal = clamp((Math.abs(dx) - 0.063) / 0.937, 0, 1) * Math.sign(dx)
      let request = horizontal * (0.38 + 0.62 * Math.abs(horizontal))
      const lane = guide?.road
      if (
        config.assist &&
        !s.crossing &&
        lane &&
        !lane.wrong &&
        s.velocity > 1.5 &&
        Math.abs(dx) < 0.08 &&
        lane.dist < lane.seg.width * 0.5
      ) {
        const angle = turn(s.heading, lane.h)
        if (Math.abs(angle) < 0.31) {
          const adjust = Math.atan2(lane.lane - lane.offset, Math.max(5, s.velocity * 0.92))
          request = clamp((angle + clamp(adjust, -0.23, 0.23)) * 2, -0.57, 0.57)
        }
      }
      steering += (request - steering) * (1 - Math.exp(-dt * (manual ? 11 : 17)))
      const fraction = Math.abs(s.velocity) / speed
      const rate = (2.42 - 1.57 * fraction) * config.steering
      const gas = clamp((-dy - 0.055) / 0.91, 0, 1)
      if (dy >= 0.1 && s.velocity > 0.25) braking = true
      const reverse = dy > 0.28 && !braking
      const desired = reverse ? -Math.min(3.35, dy * 3.6) : gas * speed
      const brake = dy > 0.1 && s.velocity > 0 ? 14 * grip : manual ? 7.5 : 8.8
      const delta = desired > s.velocity && s.velocity >= 0 ? acceleration : brake
      s.velocity = approach(s.velocity, desired, dt * delta)
      steer = steering * Math.min(1, Math.abs(s.velocity) * 0.55)
      const proposed = s.heading + steering * rate * dt * (s.velocity < -0.1 ? -1 : 1)
      if (passable(s, s.x, s.y, proposed)) s.heading = proposed
      heading = s.heading
    } else {
      steering = 0
      if (manual) {
        heading = Math.atan2(dx, -dy) + (s.scene === 'city' || inEstate(s) ? cameraBearing : 0)
        s.heading += turn(s.heading, heading) * (1 - Math.exp(-dt * 15))
      }
      s.velocity = approach(s.velocity, manual ? strength * speed : 0, dt * (manual ? 13 : 28))
    }
    // Sweep in small steps so a low-frame-rate device cannot skip a trunk.
    const steps = Math.max(1, Math.ceil((Math.abs(s.velocity) * dt) / 0.2))
    for (let i = 0; i < steps; i++) {
      const p = ahead(s, heading, (s.velocity * dt) / steps)
      if (passable(s, p.x, p.y, heading)) Object.assign(s, p)
      else if (!s.riding && passable(s, p.x, s.y)) s.x = p.x
      else if (!s.riding && passable(s, s.x, p.y)) s.y = p.y
      else {
        if (
          s.scene === 'city' &&
          !s.chase &&
          s.riding &&
          Math.abs(s.velocity) >= 1.1 &&
          valid('city', p.x, p.y)
        ) {
          const victim = struckWalker(p.x, p.y, heading)
          if (victim) {
            s.crossing = null
            crash(s, victim, roadAt(victim.x, victim.y, heading))
            syncCase()
            return
          }
        }
        s.velocity = 0
        break
      }
    }
  }
  const moving = distance(before, s) > 0.0001
  if (!auto && !moving && s.moving) {
    refresh()
    persist()
  }
  s.moving = moving
  if (!manual && !auto && !moving) s.velocity = 0
  s.lean += (-steer * 0.25 * clamp(s.velocity / 6, 0, 1) - s.lean) * Math.min(1, dt * 7)
  if (elapsed - lastRefresh > 160) {
    if (!auto && (moving || manual)) refresh()
    else {
      updateDistance()
      if (s.scene === 'city') map($('radar'), s, points)
    }
    lastRefresh = elapsed
  }
  if (moving && elapsed - lastSave > 1100) {
    persist()
    lastSave = elapsed
  }
}
let lastTime = 0,
  previousFrame = ''
function loop(time) {
  requestAnimationFrame(loop)
  const realDt = lastTime ? Math.min(1000, Math.max(0, time - lastTime)) : 0
  const dt = Math.min(85, realDt)
  lastTime = time
  if (!playing || document.hidden) return
  const frameKey = panel + '|' + innerWidth + '|' + innerHeight
  if (panel && previousFrame === frameKey) return
  previousFrame = frameKey
  if (!panel) {
    elapsed += dt
    updateShift(realDt)
    if (s.incident?.phase === 'cell') {
      walkCell(
        s.incident,
        stick.x + held('KeyD', 'ArrowRight') - held('KeyA', 'ArrowLeft'),
        stick.y + held('KeyS', 'ArrowDown') - held('KeyW', 'ArrowUp'),
        cameraBearing,
        dt / 1000,
      )
    }
    if (anim) {
      anim.progress += dt / anim.duration
      if (anim.progress >= 1) {
        const done = anim.finish
        anim = null
        $('actions').hidden = false
        tone(990, 0.14)
        done()
      }
    } else if (!s.incident) {
      if (s.stop == null && config.weather === 'random' && elapsed >= nextWeather) {
        setWeather()
        notify(weatherLabel())
        refresh()
      }
      if (!s.chase && s.stage === 'wait') {
        if (Date.now() >= s.readyAt) newOrder()
        else if (elapsed - lastRefresh > 160) refresh()
      }
      if (!panel && s.crossing) {
        const p = s.crossing
        const offset = clamp((distance(s, p.center) - 5) * 0.15, 0, 1.65)
        Object.assign(p, ahead(p.center, p.a, -offset))
        p.moving = offset > 0.02 && offset < 1.65
        if (!nearby.includes(p)) nearby.push(p)
      }
      if (!panel) move(dt / 1000)
      if (!panel && s.chase) {
        const result = pursue(s, dt / 1000)
        if (result) {
          finishChase(s, result)
          syncCase()
        } else if (elapsed - lastRefresh < dt) refresh()
      }
      if (!panel && s.site && !s.incident) site.update(realDt)
    }
  }
  engineSound(!panel && s.riding && s.moving && !document.hidden, s.bike)
  $('speed').hidden = !s.riding || (s.stop != null && !s.moving)
  if (s.riding) {
    const text = Math.round(Math.abs(s.velocity) * 3.6) + ' km/sa'
    if ($('km').textContent !== text) $('km').textContent = text
  }
  draw($('world'), s, company(), s.incident ? [] : points, elapsed, anim, auto)
}
document.fonts.ready.then(() => requestAnimationFrame(loop))

if (new URLSearchParams(location.search).get('cadde') === '7') start(true)
else if (new URLSearchParams(location.search).get('senaryo') === 'kaza') start(false, 'crash')
else if (new URLSearchParams(location.search).get('senaryo') === 'site') start(false, 'site')
else if (new URLSearchParams(location.search).get('gece') === '1') start(false, false, true)
