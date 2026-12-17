import { crew, arrivalProgress } from './crew.js?v=13'
import { companyCast } from './cast.js?v=13'
import { guard } from './estate.js?v=13'

const clamp = (t) => Math.max(0, Math.min(t, 1))
const ease = (t) => clamp(t) ** 2 * (3 - 2 * clamp(t))
const pulse = (t, peak, end) => ease(t / peak) * (1 - ease((t - peak) / (end - peak)))
function stance(actor, t, hand, attack, cover, recoil, kick = 0) {
  const { torso, head, limbs } = actor
  const sway = Math.sin(t * 0.007)
  torso.position.y -= 0.085 + 0.028 * sway + 0.07 * recoil
  torso.rotation.x = -0.2 - 0.16 * attack + 0.47 * recoil + 0.28 * kick
  torso.rotation.y = hand * (0.6 * attack - 0.19) + 0.09 * sway
  torso.rotation.z = 0.19 * hand * recoil
  head.rotation.x = 0.17 + 0.23 * recoil
  head.rotation.y = -torso.rotation.y * 0.8
  for (const { arm, leg, forearm, shin, side } of limbs) {
    const jab = side === hand ? attack : 0
    arm.rotation.x = 0.63 + 0.19 * cover + jab * 0.98 + 0.056 * side * sway
    arm.rotation.z = side * (0.21 - 0.34 * cover - 0.23 * jab)
    forearm.rotation.x = 1.78 + 0.28 * cover - 1.69 * jab
    leg.rotation.x = 0.31 + side * 0.27 + 0.06 * sway
    leg.rotation.z = side * 0.19
    shin.rotation.x = -0.57 - 0.08 * sway
    if (side === hand) {
      leg.rotation.x += kick * 1.34
      shin.rotation.x += kick * 0.44
    }
  }
}
function fall(actor, elapsed) {
  const drop = ease(elapsed / 510),
    roll = ease((elapsed - 290) / 580)
  const { torso, limbs, head } = actor
  torso.position.y = 0.9 - 0.51 * drop - 0.15 * roll
  torso.position.x = -0.32 * roll
  torso.rotation.z = 1.39 * roll
  torso.rotation.x = -0.62 * drop + 0.32 * roll
  head.rotation.x = 0.18 * drop
  for (const { leg, arm, forearm, shin, side } of limbs) {
    leg.position.y = torso.position.y
    leg.position.x = side * 0.128 + torso.position.x
    leg.rotation.x = 1.47 * drop + 0.24 * roll
    leg.rotation.z = side * 0.24 - 0.72 * roll
    shin.rotation.x = -2.14 * drop + 1.52 * roll
    arm.rotation.x = side === 1 ? 1.1 * drop : 0.37 * drop
    forearm.rotation.x = side === 1 ? 1.45 * drop : 0.88 * drop
  }
}
const formation = [
  [-1.04, 0.22],
  [1.02, 0.36],
  [-1.58, 1.28],
  [1.62, 1.15],
  [-2.29, 0.38],
  [2.54, 0.39],
  [-2.25, 2.22],
  [2.28, 2.28],
  [-1.46, 3.18],
  [1.37, 3.14],
]
export function gateCrowd(root, officer, shadow) {
  const friends = companyCast(root, true)
  const shadows = friends.actors.map(() => shadow(root))
  function animate(s, player, time) {
    const site = s.site,
      f = site.fight,
      down = s.stage === 'injured'
    const show = site.called && !site.resolved
    officer.root.visible = !site.resolved
    officer.root.position.set(guard.x, 0, guard.y)
    officer.root.rotation.y = Math.atan2(guard.x - s.x, guard.y - s.y)
    officer.stride(time, false)
    if (f && !down) {
      const range = Math.hypot(s.x - guard.x, s.y - guard.y)
      const lunge = Math.max(0, range - 0.94)
      const since = f.time - f.punch
      const swing = pulse(since, 168, 425)
      const impact = range <= 2.2 ? pulse(since - 135, 103, 416) : 0
      const counter =
        range <= 2.2 ? pulse(f.time - (f.next - f.time < 153 ? f.next : f.hit) + 153, 157, 440) : 0
      const raised = pulse(f.time - f.cover, 110, 665)
      const flinch = f.blocked ? 0 : pulse(f.time - f.hit, 123, 396)
      const step = Math.min(lunge, 1.1)
      const kick = f.combo % 3 === 0 ? swing : 0
      player.root.rotation.y = Math.atan2(s.x - guard.x, s.y - guard.y)
      player.root.translateZ(-step * swing + 0.18 * flinch)
      officer.root.translateZ(-step * counter + 0.18 * impact)
      stance(player, f.time, f.combo % 2 === 1 ? 1 : -1, swing - kick, raised, flinch, kick)
      stance(officer, f.time + 300, -1, counter, 0, impact)
      officer.torso.rotation.y += 0.37 * pulse(560 - (f.next - f.time), 335, 560)
    } else if (down) {
      officer.root.rotation.y = Math.PI
      fall(officer, site.since)
    } else if (show) {
      officer.limbs[0].arm.rotation.x = 1.19 + Math.sin(time * 0.008) * 0.18
    }
    friends.root.visible = !!show
    for (const [i, a] of friends.actors.entries()) {
      const progress = arrivalProgress(i, site.arrival)
      shadows[i].visible = a.root.visible = !!show && progress > 0
      if (!a.root.visible) continue
      const [u, v] = formation[i],
        side = Math.sign(u)
      const t = progress * 0.86 + 0.14 * ease(progress)
      const urgency = f && !down ? Math.sin((time + i * 780) * 0.0048) : 0
      const stepBack = down ? ease(site.since / 810) : 0
      const x =
        guard.x + u + stepBack * side * 0.94 + side * (1 - t) * (2 + i * 0.22) + 0.09 * urgency
      const z = guard.y + v + stepBack * 0.44 + 11 * (1 - t) + 0.09 * urgency
      a.root.position.set(x, 0, z)
      shadows[i].position.set(x, 0.014, z)
      a.root.rotation.y = Math.atan2(x - guard.x, z - guard.y)
      a.stride(time + i * 83, progress < 1 || (down && stepBack < 1))
      a.head.rotation.x = down ? 0.45 : 0.06 * Math.sin(i + time * 0.002)
      if (progress === 1 && f && !down && i < 2) {
        const jab = pulse(((f.time + 750 * i) % 1580) - 420, 180, 490)
        stance(a, f.time + 300 * i, side, jab, 0, 0)
        a.root.translateZ(-jab * 0.27)
      } else if (progress === 1) {
        a.torso.rotation.y = Math.sin(time * 0.003 + i) * 0.19
        const arm = a.limbs[i % 2]
        arm.arm.rotation.x = down ? 0.16 : 0.67 + Math.sin(time * 0.005 + i) * 0.48
        arm.forearm.rotation.x = down ? 0.24 : 0.8
      }
    }
    if (show) friends.sync()
  }
  function speaker(s, player) {
    const { site, stage } = s
    const ms = site.since || 0
    const guardLine = (line) => [officer.head, 'Güvenlik', line]
    const self = (line) => [player.head, 'Sen', line]
    const friend = (i, line) => [friends.actors[i].head, crew[i].name, line]
    if (stage === 'gate' && s.y < 13) return guardLine('Dur! Motor giremez.')
    if (stage === 'meet') {
      if (site.arrival < 1800) return self('Beş yüz lira gitti lan!')
      if (site.arrival < 3600) return friend(0, 'Ne oluyor burada be?')
      return friend(1, 'Yeter lan, aç şu kapıyı!')
    }
    if (stage === 'confront')
      return ms % 4200 < 2100
        ? guardLine('Siktirin gidin kapıdan!')
        : self('Sen kime bağırıyorsun lan?')
    if (stage === 'fight') {
      const n = Math.floor(site.fight.time / 1450) % 4
      return [
        friend(0, 'Lan, bi’ sakin ol!'),
        guardLine('Çekil lan üstümden!'),
        friend(3, 'Bokunu çıkardınız!'),
        self('Bırak kolumu!'),
      ][n]
    }
    if (stage === 'injured')
      return ms < 2000 ? guardLine('Ah! Kolum! Bacağım!') : friend(1, 'Ben 112’yi arıyorum!')
  }
  return { animate, speaker }
}
