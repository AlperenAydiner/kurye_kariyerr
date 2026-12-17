import { crew, arrived, arrivalMs, count } from './crew.js?v=13'
import {
  blocks,
  blockName,
  estateName,
  estateOrder,
  slot,
  gates,
  guard,
  cancelAtGate,
  newFight,
  strike,
  blockHit,
  spar,
} from './estate.js?v=13'
import { point, distance, bearing, exit } from './world.js?v=13'
import { groupHearing } from './incidents.js?v=13'
import { $, go, notify, tone } from './ui.js?v=4'

const meet = { x: 0, y: 6 }
const desk = { x: 1.42, y: 2.48 }
const callDelay = 4000
const fallTime = 1000
const retreatDelay = 5000
const seconds = (ms) => Math.max(1, Math.ceil(ms / 1000))
const start = { x: 0, y: 19 }
export function siteJob(s) {
  const site = s.site
  const block = blocks[s.order.block]
  switch (s.stage) {
    case 'gate':
      return [gates, estateName, 'Bariyerde dur · ' + blockName(s), 'Güvenlikle konuş']
    case 'park':
      return [slot, 'Kurye parkı', 'Soldaki sarı alana park et', 'Park et ve in']
    case 'helmet':
      return [site.park, 'Kaskını çıkar', 'Motor dışarıda kalacak', 'Kaskı çıkar']
    case 'parcel':
      return [site.park, 'Paketi al', blockName(s) + ' · ' + s.order.floor + '. kat', 'Çantayı aç']
    case 'garden':
      return [block, blockName(s), '25 kat · Teslimat ' + s.order.floor + '. katta', 'Bloğa gir']
    case 'exitSite':
      return [
        site.park,
        'Motora dön',
        'Siteden çık',
        site.cancelled ? 'Motora bin' : 'Kaskı tak ve bin',
      ]
    case 'phone':
      return [null, 'Sipariş iptal edildi', '−500 ₺ · Arkadaşlarını arayabilirsin', 'Telefonu aç']
    case 'meet':
      return [
        meet,
        'Kuryeler yolda',
        'Girişte buluş · ' + arrived(site.arrival) + '/' + crew.length,
        'Arkadaşlarınla konuş',
      ]
    case 'confront':
      return [desk, 'Güvenliğe dön', crew.length + ' kurye yanında', 'Yüzleş']
    case 'injured':
      return [
        null,
        'Güvenlik yerde',
        site.helpCalled
          ? '112 arandı · Duruşma başlıyor'
          : 'Eren ' + seconds(callDelay - (site.since || 0)) + ' sn içinde 112’yi arayacak.',
        site.helpCalled ? '112 arandı' : '112’yi ara',
      ]
    case 'fight': {
      const f = site.fight
      const hint =
        distance(s, guard) > 2.15
          ? 'Yaklaş veya çekil · ' + seconds(retreatDelay - (f.away || 0)) + ' sn'
          : f.next - f.time < 540
            ? 'Kendini koru!'
            : f.time - f.hit < 420
              ? f.blocked
                ? 'Engelledin'
                : 'Darbe aldın'
              : 'Vur veya uzaklaş'
      return [null, 'Sen ' + f.player + '/4  ·  Güvenlik ' + Math.max(0, f.guard) + '/5', hint, '']
    }
  }
}

export function sitePlay({
  state,
  change,
  refresh,
  open,
  close,
  chip,
  finish,
  trial,
  animate,
  release,
}) {
  const enter = () => {
    const s = state()
    s.site = { park: slot, arrival: 0, angle: 0 }
    s.heading = 0
    s.pan = 0
    s.camera = 0
    change('gate', 'estate', start)
  }
  function startTrial() {
    const s = state()
    s.rehearsal = 'site'
    s.order = { ...estateOrder(0), customer: 2, shop: 0 }
    s.cargo = true
    enter()
  }
  function gateMenu() {
    open(
      'gate',
      'VADİ PARK',
      `<h3>Güvenlik · Ana giriş</h3>
  <p>“Motoru içeri almam. Kaskı da çıkaracaksın. Müşteri aşağı inmiyormuş, yürüyüver artık!”</p>
  <div class="tip"><p>${blockName(state())} · ${state().order.floor}. kat · Yaya girişi açık</p></div>
  ${go('parkOutside', 'DIŞARI PARK ET VE YÜR', 'walk')}
  ${chip('cancelDelivery', 'Siparişi iptal et · −500 ₺', 'close')}`,
    )
  }
  function phone() {
    open(
      'phone',
      'KURYE GRUBU',
      `<h3>−500 ₺ kesildi</h3><p>${crew.length} kurye yakınlarda. Onları çağırabilir ya da konuyu kapatıp gidebilirsin.</p>
   ${go('callFriends', 'ARKADAŞLARINI ÇAĞIR')}
   ${chip('goAway', 'Siteden ayrıl', 'bike')}`,
    )
  }
  function getOff(cancelled) {
    const s = state()
    s.site.park = point(s.x, s.y)
    s.site.angle = s.heading
    s.riding = false
    change(cancelled ? 'phone' : 'helmet', 'estate', point(s.x + (s.x > 0 ? -0.94 : 0.94), s.y))
  }
  function liftMenu() {
    const s = state()
    open(
      'levels',
      blockName(s) + ' · ASANSÖR',
      `<p>Teslimat katı <b>${s.order.floor}</b>. Asansörde doğru katı seç.</p>
    <div class="floorKeys">${Array.from(
      { length: 25 },
      (_, i) => `<button data-level="${i + 1}">${i + 1}</button>`,
    )
      .reverse()
      .join('')}</div>`,
    )
    for (const key of $('panel').querySelectorAll('[data-level]'))
      key.onclick = () => {
        if (+key.dataset.level !== s.order.floor) {
          tone(130, 0.14)
          key.disabled = true
          key.style.opacity = 0.35
          return
        }
        close()
        animate('lift', () => change('door', 'floor', exit))
      }
  }
  function hearing(s) {
    if (s.stage !== 'injured' || s.incident) return
    s.site.resolved = true
    groupHearing(s)
    s.incident.won = s.site.won
    // Keep the return route dormant until release. A court isn't a walking objective.
    s.stage = 'exitSite'
    trial()
  }
  function interact() {
    const s = state()
    switch (s.stage) {
      case 'gate':
        gateMenu()
        break
      case 'park':
        getOff(false)
        break
      case 'helmet':
        s.site.allowed = true
        change('parcel')
        break
      case 'parcel':
        s.cargo = false
        s.held = true
        s.heading = 0.42
        s.pan = 0
        change('garden')
        break
      case 'garden':
        change('lobby', 'lobby', exit)
        break
      case 'lobby':
        liftMenu()
        break
      case 'down':
        s.heading = Math.PI
        s.pan = 0
        change('exitSite', 'estate', blocks[s.order.block])
        break
      case 'exitSite':
        finish()
        break
      case 'phone':
        phone()
        break
      case 'meet':
        if (s.site.arrival < arrivalMs) notify('Arkadaşların kapıya geliyor')
        else
          open(
            'meet',
            'KURYE GRUBU',
            `<h3>${crew.length} kurye kapıda</h3><p>Deniz “Lan, beş yüz lira için hepimiz yanacağız. Şurada kamera var!”</p>
       ${go('faceGuard', 'GÜVENLİĞE DÖN')}${chip('goAway', 'Vazgeç ve ayrıl', 'bike')}`,
          )
        break
      case 'confront':
        open(
          'confront',
          'GÜVENLİK',
          `<h3>“Kuralı ben koymadım!”</h3><p>Güvenlik geri çekilmiyor. Kavgaya girerseniz ${count} kişi birlikte yargılanacaksınız.</p>
       ${go('brawl', 'KAVGAYA GİR')}${chip('goAway', 'Vazgeç ve ayrıl', 'bike')}`,
        )
        break
      case 'injured':
        s.site.helpCalled = true
        if (s.site.since >= fallTime) hearing(s)
        else refresh()
        break
      case 'fight':
        punch()
        break
      default:
        return false
    }
    return true
  }
  function update(realDt) {
    const s = state(),
      site = s.site
    site.since = (site.since || 0) + realDt
    if (site.called && site.arrival < arrivalMs) {
      site.arrival = Math.min(arrivalMs, site.arrival + realDt)
      if (s.stage === 'meet') refresh()
    }
    if (s.stage === 'injured') {
      if (site.since >= (site.helpCalled ? fallTime : callDelay)) hearing(s)
      else refresh()
      return
    }
    if (s.stage !== 'fight') return
    const f = site.fight
    const range = distance(s, guard)
    f.away = range > 2.15 ? (f.away || 0) + realDt : 0
    if (spar(f, Math.min(realDt, 250), range) || f.away >= retreatDelay) {
      site.won = f.guard <= 0
      delete site.fight
      release()
      change('injured')
      tone(78, 0.22)
      return
    }
    $('guardBlock').classList.toggle('warn', f.next - f.time < 540)
    refresh()
  }
  function punch() {
    const s = state()
    if (!s?.site?.fight || s.incident) return
    if (strike(s.site.fight, distance(s, guard))) tone(95, 0.12)
  }
  function cover() {
    const s = state()
    if (s?.site?.fight && !s.incident) blockHit(s.site.fight)
  }
  const actions = {
    parkOutside: () => {
      close()
      change('park')
    },
    cancelDelivery: () => {
      const s = state()
      if (!cancelAtGate(s)) return
      close()
      getOff(true)
      phone()
    },
    callFriends: () => {
      const s = state()
      s.site.called = true
      close()
      change('meet')
    },
    faceGuard: () => {
      close()
      change('confront')
    },
    goAway: () => {
      close()
      finish()
    },
    brawl: () => {
      const s = state()
      close()
      release()
      s.site.fight = newFight()
      // The interaction radius extends past melee range on the street side.
      if (distance(s, guard) > 2.15) Object.assign(s, desk)
      s.heading = bearing(s, guard)
      s.pan = 0
      change('fight')
    },
  }
  return { startTrial, enter, interact, update, cover, punch, actions }
}
