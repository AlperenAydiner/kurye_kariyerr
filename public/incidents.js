import { day } from './shift.js?v=10'
export { day } from './shift.js?v=10'
// All outcomes are rolled once on contact. Saved cases contain data only.
export const sentence = 300000
export const durations = { impact: 1400, police: 4700, rescue: 7900 }
export const streetPhase = (phase) =>
  ['impact', 'police', 'report', 'rescue', 'dispatch'].includes(phase)
export function injuryLevel(speed) {
  return speed < 20 ? 'Hafif' : speed < 40 ? 'Orta' : speed < 70 ? 'Ağır' : 'Kritik'
}
export function crash(s, victim, road, random = Math.random) {
  const speed = Math.round(Math.abs(s.velocity) * 3.6)
  const injury = injuryLevel(speed)
  const severe = speed >= 40
  const complication = random() < (severe ? Math.min(0.65, speed / 115) : 0)
  const guilty = complication || random() < Math.min(0.55, 0.13 + speed / 180)
  const delay = 2 + Math.floor(random() * 3)
  s.serial = (s.serial || 0) + 1
  s.incident = {
    id: s.serial,
    phase: 'impact',
    ms: 0,
    speed,
    injury,
    severe,
    guilty,
    limb: complication ? (random() < 0.5 ? 'arm' : 'leg') : null,
    due: (s.dutyTime || 0) + delay * day,
    delay,
    victim,
    street: road?.seg.name || 'Bahçelievler',
    angle: road ? road.h + (road.offset > 0 ? Math.PI : 0) : s.heading,
  }
}
export function tickCases(s, dt, now, allowHearing = true) {
  if (s.incident) {
    const c = s.incident
    if (c.phase === 'cell' && now >= c.until) return advanceCase(s, now)
    if (durations[c.phase]) {
      c.ms += dt
      if (c.ms >= durations[c.phase]) return advanceCase(s, now)
    }
    return false
  }
  s.dutyTime = (s.dutyTime || 0) + dt
  if (allowHearing && s.docket?.length && s.docket[0].due <= s.dutyTime) {
    s.incident = s.docket.shift()
    return true
  }
  return false
}
export function advanceCase(s, now) {
  const c = s.incident
  c.ms = 0
  switch (c.phase) {
    case 'impact':
      c.phase = 'police'
      break
    case 'police':
      c.phase = 'report'
      break
    case 'report':
      c.phase = 'rescue'
      break
    case 'rescue':
      c.phase = 'dispatch'
      break
    case 'dispatch':
      c.phase = 'court'
      if (!s.rehearsal) {
        s.docket ??= []
        s.docket.push(c)
        s.docket.sort((a, b) => a.due - b.due)
        s.incident = null
      }
      break
    case 'court':
      c.phase = 'verdict'
      break
    case 'verdict':
      if (c.guilty) {
        c.phase = 'cell'
        c.until = now + sentence
      } else s.incident = null
      break
    case 'cell':
      if (now < c.until) return false
      c.phase = 'release'
      break
    case 'release':
      s.incident = null
      break
  }
  return true
}
export function remaining(c, now) {
  const t = Math.max(0, Math.ceil((c.until - now) / 1000))
  return [Math.floor(t / 60), t % 60].map((v) => String(v).padStart(2, '0')).join(':')
}
export function caseText(s) {
  const c = s.incident
  const level = c.injury ?? (c.severe ? 'Ağır' : 'Hafif')
  const injury =
    level + ' yaralanma.' + (c.limb ? (c.limb === 'arm' ? ' Kol kaybı.' : ' Bacak kaybı.') : '')
  switch (c.phase) {
    case 'impact':
      return [
        'Yaya kazası',
        c.speed + ' km/sa · ' + level + ' yaralanma. Çevredekiler 112’yi arıyor.',
      ]
    case 'police':
      return ['Trafik polisi yolda', 'Ekipler olay yerini güvene alıyor.']
    case 'report':
      return [
        'Kaza tutanağı',
        c.street +
          ' · ' +
          c.speed +
          ' km/sa\n' +
          injury +
          ' Polis, ifadeni ve tanık bilgilerini kayda aldı.',
        'Tutanağı imzala',
      ]
    case 'rescue':
      return ['112 Acil Sağlık', 'Sağlık ekibi yaralıyı hastaneye götürüyor.']
    case 'dispatch':
      return [
        'Duruşma bildirimi',
        'Yaralı hastaneye ulaştı. Duruşma ' +
          c.delay +
          ' oyun günü sonra. ' +
          (s.rehearsal
            ? 'Denemede zaman ileri alınacak.'
            : 'Bir oyun günü 12 dakika. Sürüşe devam edebilirsin.'),
        s.rehearsal ? 'Duruşmaya geç' : 'Sokağa dön',
      ]
    case 'court':
      return [
        'Duruşma başladı',
        c.street +
          ' · ' +
          c.speed +
          ' km/sa\nHâkim, olayın üzerinden ' +
          c.delay +
          ' gün geçtiğini belirtti. Tutanak, ifadeler ve hastane raporu okundu.',
        'Kararı dinle',
      ]
    case 'verdict':
      return c.guilty
        ? [
            'Mahkûmiyet',
            'Mahkeme kazada seni kusurlu buldu. Beş dakika cezaevinde kalacaksın.',
            'Cezayı başlat',
          ]
        : [
            'Beraat',
            'Mahkeme kusurun kanıtlanamadığına karar verdi. Ceza almadan işine dönebilirsin.',
            'Sokağa dön',
          ]
    case 'cell':
      return ['Cezaevi · B-12', 'Etrafına bakmak için sürükle. Tahliyeye kalan süre']
    case 'release':
      return [
        'Tahliye',
        'Cezanı tamamladın. Eşyalarını teslim alıp kaldığın yerden devam edebilirsin.',
        'Sokağa dön',
      ]
  }
}
