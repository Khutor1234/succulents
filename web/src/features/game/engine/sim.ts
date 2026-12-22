import {
  ACCLIMATE, BLOOM_DAYS, COLD, DAYLIGHT, DRYING, FAN_COOLING, HEATER_MIN, HOT, LAMP_LIGHT, LEAF_VARIEGATED, LIGHT_BURN, LIGHT_GOOD,
  LIGHT_LOW, PEST_INFO, POT_DRYING, RAIN, RAIN_LITRES, SEASON_DAYS, SOGGY_LIMIT, SPORT, STAGE_DAYS, TEMPERATURE, WET, leafOdds, shelfLight,
} from './biology'
import { gardenDay, nightLow } from './garden'
import { addWater, litresFor, takeWater } from './water'
import { colourOf } from './colour'
import { isVariegated, plain } from './genetics'
import { count } from './goals'
import { rollSport, withSport } from './mutation'
import { SHOP_PLANTS } from './plants'
import { lotOdds, rank, RARITY_POLLEN, rarityOfPrice, rollRarity } from './rarity'
import { chance, clamp, pick, roll } from './rng'
import { PESTS, SEASONS, type GameState, type Lot, type Order, type PestId, type Plant, type Season, type Tone, type Wish } from './types'
import { isOpen, unlockLevel } from './unlock'
import { baseValue } from './value'

export const SLOTS = 4
export const seasonOf = (day: number): Season => SEASONS[Math.floor(day / SEASON_DAYS) % 4]
export const levelOf = (xp: number) => Math.floor(Math.sqrt(xp / 25)) + 1
export const xpFor = (level: number) => (level - 1) ** 2 * 25

/** Температура й вітер зараз */
export function climate(s: GameState) {
  const season = seasonOf(s.day)
  const fan = s.devices.includes('fan')
  let temp = TEMPERATURE[season]
  // Більша теплиця — більше повітря, тож спека й холод у ній м'якші (greenhouseLevelInfo в actions.ts)
  const calm = BUFFER[(s.size ?? 1) - 1] ?? 0
  if (temp < 15) temp += calm
  else if (temp > 24) temp -= calm
  if (s.devices.includes('heater')) temp = Math.max(temp, HEATER_MIN)
  if (fan && temp > 24) temp -= FAN_COOLING
  return { season, temp, fan }
}
type Climate = ReturnType<typeof climate>
/**
 * На скільки градусів теплиця кожного рівня пом'якшує спеку й холод. Більший об'єм повітря краще гасить перепади
 * температури (Alabama Extension, ANR-2925: https://www.aces.edu/blog/topics/crop-production/controlling-the-greenhouse-environment-for-vegetable-crops/).
 * Скільки саме градусів — підібрано для гри.
 */
export const BUFFER = [0, 1, 2, 2] as const

/** Скільки світла дістається полиці */
export function lightAt(s: GameState, shelf: number) {
  // Лікарня — шафа зі своєю лампою, сонця в ній як на середній полиці
  let sun = DAYLIGHT[seasonOf(s.day)] * (s.shelves[shelf]?.kind === 'hospital' ? 0.75 : shelfLight(shelf))
  // Сітка притіняє лише тоді, коли сонця забагато
  if (s.devices.includes('shade')) sun = Math.min(sun, 0.86)
  return Math.min(1.1, sun + LAMP_LIGHT[s.shelves[shelf]?.lamp ?? 0] * (1.15 - sun))
}

/** За скільки днів ґрунт цієї рослини висохне */
export function dryIn(s: GameState, p: Plant) {
  const c = climate(s)
  return Math.ceil(p.soil / (DRYING[p.soilType] * POT_DRYING[p.pot] * (0.35 + c.temp / 30) * (c.fan ? 1.2 : 1)))
}

/** Запис у щоденник: ключ тексту й дані через «:» (тексти — texts.ts) */
export function note(s: GameState, tone: Tone, text: string) {
  s.log.unshift({ day: s.day, tone, text })
  if (s.log.length > 40) s.log.length = 40
}
export const meet = (s: GameState, what: string) => {
  if (!s.met.includes(what)) s.met.push(what)
}

function wishPool(s: GameState): Wish[] {
  const p = pick(s, SHOP_PLANTS)
  const level = levelOf(s.xp)
  const list: Wish[] = [
    { kind: 'genus', value: pick(s, ['Echeveria', 'Echeveria', 'Graptoveria', 'Graptopetalum', 'Sedum', 'Crassula', 'Pachyphytum']) },
    { kind: 'leaf', value: p.look.leaf },
    { kind: 'colour', value: colourOf(p.look.color) },
    { kind: 'edge' },
    { kind: 'farina' },
    { kind: 'stress' },
  ]
  if (level >= 2) list.push({ kind: 'ruffle' }, { kind: 'fuzz' }, { kind: 'own' })
  if (level >= 3) list.push({ kind: 'bumps' }, { kind: 'variegated' })
  return list
}
const HARD: Partial<Record<Wish['kind'], number>> = { variegated: 110, bumps: 60, own: 60, ruffle: 50, fuzz: 45 }

export function newOrder(s: GameState): Order {
  const wish = pick(s, wishPool(s))
  const reward = Math.round((HARD[wish.kind] ?? 34) * (1.1 + roll(s) * 0.5))
  return { id: `o${s.nextId++}`, who: Math.floor(roll(s) * 1000), wish, reward, until: s.day + 45 }
}

const shopValue = (p: (typeof SHOP_PLANTS)[number]) => baseValue({ shopId: p.id, name: p.name, genus: p.genus, look: p.look })

/** Що привезли на ринок цього тижня: лише вже відкриті рослини, рідкісніші — з вищим рівнем, одна — зі щойно відкритих */
export function newLots(s: GameState): Lot[] {
  const level = levelOf(s.xp)
  const odds = lotOdds(level)
  const open = SHOP_PLANTS.filter((x) => isOpen(s, level, x.id))
  const fresh = open.filter((x) => unlockLevel(x.id) === level && !s.album.includes(x.id))
  const lots: Lot[] = []
  while (lots.length < 6) {
    const rarity = rollRarity(s, odds)
    const p = pick(s, !lots.length && fresh.length ? fresh : open.filter((x) => rarityOfPrice(x.price) === rarity))
    if (!p || lots.some((l) => l.shopId === p.id)) continue
    const risky = lots.length >= 4
    lots.push({ shopId: p.id, risky, price: Math.round(shopValue(p) * (risky ? 0.7 : 1.15)) })
  }
  return lots
}
/** Рослина на обмін за пилок: завжди рідкісна, з рівнем — рідкісніша; може бути на рівень попереду */
export function newSwap(s: GameState): GameState['swap'] {
  const level = levelOf(s.xp)
  const top = level < 3 ? 2 : level < 6 ? 3 : 4
  const p = pick(s, SHOP_PLANTS.filter((x) => rank(rarityOfPrice(x.price)) >= 2 && rank(rarityOfPrice(x.price)) <= top && unlockLevel(x.id) <= level + 1 && !s.album.includes(x.id))) ?? pick(s, SHOP_PLANTS)
  return { shopId: p.id, pollen: RARITY_POLLEN[rarityOfPrice(p.price)] }
}

export const infest = (p: Plant, id: PestId, level = 0.12) => {
  p.pest = { id, level, seen: false }
}

/** Один день теплиці. calm — поки гравця не було: нічого не гине й нові шкідники не з'являються. */
export function nextDay(prev: GameState, calm = false): GameState {
  const s = structuredClone(prev)
  const before = seasonOf(s.day)
  s.day++
  const c = climate(s)
  if (before !== c.season) note(s, 'info', `season:${c.season}`)
  weather(s, c.season)
  for (const p of s.plants) if (!p.dead) live(s, p, c, calm)
  if (!calm) spread(s, c)
  gardenDay(s, s.weather!.low, s.weather!.kind === 'rain', calm)
  s.demand = newDemand(s)
  if (s.day % 7 === 0) {
    s.lots = newLots(s)
    s.swap = newSwap(s)
    s.trend = pick(s, wishPool(s))
  }
  s.orders = s.orders.filter((o) => o.until > s.day)
  if (s.orders.length < 3 && chance(s, 0.12)) s.orders.push(newOrder(s))
  return s
}

function live(s: GameState, p: Plant, c: Climate, calm: boolean) {
  const light = lightAt(s, p.shelf)
  const variegated = isVariegated(p.breed)
  const rooted = p.stage !== 'cutting' && p.stage !== 'leaf'

  // Вода: крапельний полив сам поливає з бочки, коли ґрунт висох і листя вже не повне
  if (s.devices.includes('drip') && p.soil < 0.04 && p.hydration < 0.75 && p.callusUntil <= s.day && p.rot <= 0.12) {
    if (takeWater(s, litresFor(p))) p.soil = 1
    else if (s.dripDryDay === undefined || s.day - s.dripDryDay >= 7) {
      s.dripDryDay = s.day
      note(s, 'bad', 'dripDry')
    }
  }
  p.soil = Math.max(0, p.soil - DRYING[p.soilType] * POT_DRYING[p.pot] * (0.35 + c.temp / 30) * (c.fan ? 1.2 : 1))
  const wet = p.soil > WET
  p.soggyDays = wet ? p.soggyDays + 1 : Math.max(0, p.soggyDays - 2)
  const drink = p.soil > 0.06 && rooted && p.rot < 0.6
  p.hydration = clamp(p.hydration + (drink ? 0.14 : p.stage === 'leaf' ? -0.004 : p.stage === 'cutting' ? -0.012 : -0.045))

  // Гниль: мокро довше, ніж терплять корені; у холоді — ще швидше
  if (p.soggyDays > SOGGY_LIMIT * (c.temp < 12 ? 0.75 : 1)) p.rot = clamp(p.rot + 0.035 + (c.temp > 25 ? 0.02 : 0))
  else if (p.rot > 0.35) p.rot = clamp(p.rot + 0.025) // запущена гниль сама не зупиниться
  else if (p.rot > 0) p.rot = clamp(p.rot - 0.01)
  if (p.rot > 0.12) meet(s, 'rot')

  // Світло: замало — витягується (назад не стиснеться), забагато без звикання — опік
  if (p.stage !== 'leaf') {
    if (light < LIGHT_LOW && c.temp > 8) {
      p.stretch = clamp(p.stretch + (LIGHT_LOW - light) * 0.07)
      if (p.stretch > 0.2) meet(s, 'stretch')
    }
    const burnAt = LIGHT_BURN - (variegated ? 0.07 : 0) + p.breed.look.farina * 0.015
    if (light > burnAt && (s.day - p.placedDay < ACCLIMATE || c.temp >= HOT) && chance(s, 0.1)) {
      p.burn = clamp(p.burn + 0.07)
      if (p.burn > 0.1) meet(s, 'burn')
    } else if (p.burn > 0) p.burn = clamp(p.burn - 0.004) // обпечене листя поступово змінюється новим
  }
  // Яскраві кольори: світло, прохолода, легка спрага
  const colourful = clamp((light - LIGHT_GOOD) * 2.2 + (c.temp < 16 ? 0.35 : 0) + (p.hydration < 0.7 ? 0.2 : 0) - (p.fed ? 0.1 : 0))
  p.stress = clamp(p.stress + (colourful - p.stress) * 0.06)

  if (p.fed > 0) p.fed--
  if (p.overfed > 0) p.overfed--
  if (p.pest) pestDay(s, p, c, wet)

  // Без бід рослина відновлюється швидше: нове листя замінює пошкоджене
  let h = !p.pest && p.rot < 0.12 && p.hydration > 0.3 && c.temp >= COLD ? 1.5 : 0.9
  if (p.hydration < 0.15) h -= 2.2
  h -= p.rot * 5
  if (p.pest) h -= p.pest.level * PEST_INFO[p.pest.id].harm
  if (c.temp < COLD) h -= 1.2
  if (p.overfed > 0) h -= 1.2
  if (p.breed.albino) h -= 3.4
  p.health = clamp(p.health + h, 0, 100)
  if (p.health <= 0 || p.rot >= 1) {
    if (!calm) {
      p.dead = true
      s.stats.died++
      const why = p.breed.albino ? 'albino' : p.rot >= 0.6 ? 'rot' : p.hydration < 0.15 ? 'dry' : p.pest ? p.pest.id : c.temp < COLD ? 'cold' : 'weak'
      note(s, 'bad', `dead:${why}:${p.breed.name}`)
      return
    }
    p.health = Math.max(p.health, 4)
    p.rot = Math.min(p.rot, 0.95)
  }
  grow(s, p, c, light)
}

function pestDay(s: GameState, p: Plant, c: Climate, wet: boolean) {
  const pest = p.pest!
  const info = PEST_INFO[pest.id]
  const happy = info.likes({ ...c, wet, bloom: p.bloomUntil > s.day }) > 0.3
  // Після обробки лишились лише яйця: до наступної (pest.next) шкідників не більшає
  if (pest.next === undefined || s.day >= pest.next) pest.level = clamp(pest.level + info.speed * (0.4 + pest.level) * (happy ? 1 : 0.4))
  const showAt = info.hidden === 'roots' ? 0.75 : s.devices.includes('loupe') ? 0.1 : info.hidden === 'tiny' ? 0.5 : 0.28
  if (pest.seen || pest.level < showAt) return
  pest.seen = true
  pest.first = pest.level
  meet(s, pest.id)
  note(s, 'bad', `pest:${pest.id}:${p.breed.name}`)
}

function grow(s: GameState, p: Plant, c: Climate, light: number) {
  const warm = c.temp < 8 ? 0.15 : c.temp < 14 ? 0.6 : c.temp >= HOT ? 0.55 : 1
  let speed = warm * clamp(0.25 + light, 0.2, 1.1) * (p.hydration > 0.3 ? 1 : 0.2) * (p.health > 50 ? 1 : 0.5)
  if (p.fed) speed *= 1.35
  if (isVariegated(p.breed)) speed *= 0.75
  if (p.stage === 'cutting' && s.day < p.callusUntil) speed = 0
  // Листок і зріз пускають корені лише в ледь вологому ґрунті
  if ((p.stage === 'leaf' || p.stage === 'cutting') && p.soil < 0.02) speed *= 0.4
  p.growth = clamp(p.growth + speed / STAGE_DAYS[p.stage])

  // Лоток чекає, поки гравець вибере сіянці
  if (p.growth >= 1 && p.stage !== 'adult' && p.stage !== 'seedling') ripen(s, p)
  if (p.stage !== 'adult' || p.dead) return

  if (p.breed.look.clumping && p.growth > 0.4 && p.pups < 3 && chance(s, 0.018 * warm)) p.pups++
  const when = { spring: 0.05, summer: 0.02, autumn: 0.012, winter: 0.008 }[c.season]
  const rested = s.day - p.lastBloom > 80 && p.bloomUntil <= s.day && !p.pods
  if (rested && p.growth > 0.35 && light > LIGHT_LOW && p.health > 60 && chance(s, when)) {
    p.bloomUntil = s.day + BLOOM_DAYS
    p.lastBloom = p.bloomUntil
    note(s, 'good', `bloom:${p.breed.name}`)
  }
  // Мутація: на звичайній рослині сама з'явилась світла смуга
  if (!isVariegated(p.breed) && !p.breed.look.crest && !p.breed.albino && chance(s, SPORT / 60)) {
    p.breed = withSport(s, p.breed, 'variegata')
    count(s, 'mutant')
    note(s, 'wow', `sport:${p.breed.name}`)
  }
}

/** Стадія закінчилась: листок дав рослинку (чи ні), зріз вкоренився, молода підросла */
function ripen(s: GameState, p: Plant) {
  if (p.stage === 'young') {
    p.stage = 'adult'
    p.growth = 0.15
    s.xp += 4
    count(s, 'grown')
    return
  }
  if (p.stage === 'leaf' && !leafResult(s, p)) return
  if (p.stage === 'cutting') note(s, 'good', `rooted:${p.breed.name}`)
  if (!p.breed.albino) count(s, 'rooted')
  p.stage = 'young'
  p.growth = 0
  p.hydration = Math.max(p.hydration, 0.6)
}

function leafResult(s: GameState, p: Plant): boolean {
  s.stats.leaves++
  const source = p.breed
  if (!chance(s, leafOdds(source.genus, source.look.ruffle))) {
    p.dead = true
    note(s, 'info', `leafFail:${source.name}`)
    return false
  }
  if (!isVariegated(source)) note(s, 'good', `leafOk:${source.name}`)
  else {
    const r = roll(s)
    if (r < LEAF_VARIEGATED.variegated) note(s, 'wow', `leafVariegated:${source.name}`)
    else if (r < LEAF_VARIEGATED.variegated + LEAF_VARIEGATED.albino) {
      p.breed = { ...source, shopId: undefined, albino: true, look: { ...source.look, color: source.look.variegationColor, variegation: 'none' } }
      note(s, 'info', `leafAlbino:${source.name}`)
    } else {
      p.breed = plain(source)
      note(s, 'info', `leafGreen:${source.name}`)
    }
  }
  // Гребінчастість листком зазвичай не передається
  if (p.breed.look.crest) p.breed = { ...p.breed, shopId: undefined, name: p.breed.name.replace(/ cristata/, ''), look: { ...p.breed.look, crest: false } }
  // Інколи пагін з листка — мутант (mutation.ts)
  const mutant = rollSport(s, p.breed, 'leaf')
  if (mutant) {
    p.breed = mutant
    count(s, 'mutant')
    s.xp += 10
    note(s, 'wow', `mutant:${mutant.sport}:${mutant.name}`)
  }
  return true
}

/**
 * Нові шкідники й перехід на сусідів по полиці. Навмисно рідко (прохання власниці 20.12.2026): хвороба — подія,
 * а не щоденна робота. Поки хтось уже хворіє чи щойно видужав, нова біда не приходить.
 */
const PEST_PAUSE = 30
const SPREAD = 0.4
function spread(s: GameState, c: Climate) {
  const alive = s.plants.filter((p) => !p.dead && p.stage !== 'leaf')
  // Лікарня закрита: звідти не виходить і туди не заходить
  const open = (p: Plant) => s.shelves[p.shelf]?.kind !== 'hospital'
  for (const p of alive) {
    if (!p.pest || !open(p)) continue
    const { id, level } = p.pest
    for (const other of alive)
      if (!other.pest && open(other) && other.shelf === p.shelf && Math.abs(other.slot - p.slot) === 1 && chance(s, PEST_INFO[id].spreads * level * SPREAD)) infest(other, id)
  }
  // Перші три тижні — спокійні, щоб звикнути
  if (s.day < 21 || !alive.length || alive.some((p) => p.pest)) return
  if (s.day - (s.pestDay ?? 0) < PEST_PAUSE || !chance(s, 0.008 + alive.length * 0.0005)) return
  const p = pick(s, alive)
  if (p.pest) return
  const chances = PESTS.map((id) => PEST_INFO[id].likes({ ...c, wet: p.soil > WET, bloom: p.bloomUntil > s.day }))
  let r = roll(s) * chances.reduce((a, b) => a + b, 0)
  const at = chances.findIndex((n) => (r -= n) <= 0)
  infest(p, PESTS[Math.max(0, at)])
  s.pestDay = s.day
}

/**
 * Погода: дощ (узимку сніг) і нічна температура надворі. Дощ збирається з даху теплиці в бочку й поливає сад;
 * сніг бочку не доливає. Вологість у самій теплиці погода не міняє.
 */
function weather(s: GameState, season: Season) {
  const wet = chance(s, RAIN[season])
  const low = nightLow(s)
  const kind = wet ? (season === 'winter' ? 'snow' : 'rain') : roll(s) < 0.35 ? 'cloud' : 'sun'
  const litres = kind === 'rain' ? addWater(s, Math.round(RAIN_LITRES[0] + roll(s) * (RAIN_LITRES[1] - RAIN_LITRES[0]))) : 0
  s.weather = { kind, litres, low }
}

/** Попит дня: один-два роди чи форми, за які покупці сьогодні платять більше */
export const DEMAND_BONUS = [0.3, 0.15] as const
export function newDemand(s: GameState): NonNullable<GameState['demand']> {
  if (s.demand?.day === s.day) return s.demand
  const genera = [...new Set(s.plants.filter((p) => !p.dead).map((p) => p.breed.genus)), 'Echeveria', 'Graptoveria', 'Pachyphytum', 'Sedum', 'Crassula']
  const pool: Wish[] = [
    { kind: 'genus', value: pick(s, genera) },
    { kind: 'genus', value: pick(s, genera) },
    { kind: 'farina' },
    { kind: 'stress' },
    { kind: 'edge' },
  ]
  if (levelOf(s.xp) >= 3) pool.push({ kind: 'variegated' }, { kind: 'sport', value: pick(s, ['cristata', 'monstrose']) })
  const first = pick(s, pool)
  const wants: { wish: Wish; bonus: number }[] = [{ wish: first, bonus: DEMAND_BONUS[0] }]
  if (chance(s, 0.5)) {
    const second = pick(s, pool.filter((w) => w.kind !== first.kind || w.value !== first.value))
    if (second) wants.push({ wish: second, bonus: DEMAND_BONUS[1] })
  }
  return { day: s.day, wants }
}
