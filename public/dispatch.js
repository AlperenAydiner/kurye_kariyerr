import { homes, shops, distance, roadDistance, spawn } from './world.js?v=12'

// Rank a short list using the actual one-way network. Avoid sending the rider
// back across the map for each pickup. Cycle through different delivery streets.
export function dispatch(s) {
  const from = s.riding ? s : s.park
  if (!s.offers && distance(from, spawn) < 10) return [shops[1], homes[345]]
  const shortlist = shops
    .slice()
    .sort((a, b) => distance(from, a.curb) - distance(from, b.curb))
    .slice(0, 5)
  const candidates = shortlist
    .map((shop) => ({
      shop,
      length: roadDistance(from, shop.curb) + (shop.id === s.lastShop ? 105 : 0),
    }))
    .sort((a, b) => a.length - b.length)
  const choices = candidates.filter((c) => c.length <= Math.max(195, candidates[0].length + 42))
  const { shop, length } = choices[s.offers % choices.length]
  const budget = Math.max(115, 320 - length)
  const radius = Math.min(240, budget + 25)
  let best,
    score = Infinity,
    checked = 0
  for (let j = 0; j < homes.length; j++) {
    const home = homes[(s.offers * 137 + 9 + j * 79) % homes.length]
    const direct = distance(shop.curb, home.curb)
    if (
      s.recentHomes?.includes(home.id) ||
      direct < 65 ||
      direct > radius ||
      distance(from, home.curb) < 50
    )
      continue
    const d = roadDistance(shop.curb, home.curb)
    const diff = Math.abs(d - budget) + Math.max(0, d - budget) * 2
    if (diff < score) {
      best = home
      score = diff
    }
    if (score < 32 || ++checked >= 14) break
  }
  return [shop, best || homes[(s.offers * 13 + 9) % homes.length]]
}
