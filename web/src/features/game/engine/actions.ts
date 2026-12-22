import { CALLUS_DAYS, CURED, DIRTY_KNIFE_ROT, leafOdds, PEST_INFO, PODS_DAYS, POLLEN_KEEP, POLLINATION, REVERT, TREAT_EVERY, WET, type CureId } from './biology'
import { canCross, isVariegated, plain, seedling } from './genetics'
import { DECOR, decorOf, lookOf, type LookPart } from './decor'
import { count, give, newQuest, QUEST_SLOTS } from './goals'
import { rollSport } from './mutation'
import { shopPlant, SHOP_PLANTS } from './plants'
import { RARITIES, rarityOf, rarityOfPrice, rank, rollRarity, type Rarity } from './rarity'
import { chance, clamp, pick, roll } from './rng'
import { BUFFER, infest, levelOf, meet, newDemand, newLots, newOrder, newSwap, SLOTS } from './sim'
import type { Breed, DeviceId, GameState, Outcome, Plant, PotId, SoilId, SupplyId, Tone } from './types'
import { matches, sellPrice } from './value'
import { addWater, barrelOf, capacityOf, litresFor, nextBarrel, RINSE_LITRES, takeWater, waterLeft } from './water'

/** Ціни, скільки штук у пакунку й з якого рівня */
export const SUPPLY_SHOP: Record<SupplyId, { price: number; count: number; level: number }> = {
  peat: { price: 6, count: 4, level: 1 },
  pumice: { price: 12, count: 4, level: 1 },
  perlite: { price: 8, count: 4, level: 1 },
  zeolite: { price: 14, count: 4, level: 1 },
  potTerracotta: { price: 10, count: 2, level: 1 },
  potCeramic: { price: 18, count: 1, level: 2 },
  fertilizer: { price: 15, count: 5, level: 1 },
  alcohol: { price: 12, count: 8, level: 1 },
  soap: { price: 14, count: 5, level: 1 },
  systemic: { price: 30, count: 4, level: 2 },
  acaricide: { price: 28, count: 4, level: 2 },
  bti: { price: 16, count: 4, level: 1 },
  slugBait: { price: 12, count: 4, level: 1 },
  fungicide: { price: 24, count: 4, level: 1 },
  predators: { price: 45, count: 1, level: 3 },
}
export const DEVICE_SHOP: Record<DeviceId, { price: number; level: number }> = {
  brush: { price: 25, level: 1 },
  loupe: { price: 40, level: 1 },
  moisture: { price: 45, level: 1 },
  stand: { price: 70, level: 2 },
  shade: { price: 80, level: 2 },
  fan: { price: 110, level: 2 },
  heater: { price: 140, level: 2 },
  drip: { price: 320, level: 4 },
}
/** Ціна наступної лампи полиці: проста, потужна */
export const LAMP_PRICE = [0, 60, 150] as const
/** Теплиця росте: скільки полиць уміщає кожен розмір, скільки коштує й з якого рівня */
export const SIZES = [
  { size: 1, room: 4, price: 0, level: 1 },
  { size: 2, room: 6, price: 180, level: 2 },
  { size: 3, room: 10, price: 500, level: 4 },
  { size: 4, room: 16, price: 1200, level: 6 },
] as const
export const MAX_SHELVES = 16
export const roomOf = (s: GameState) => SIZES[s.size - 1].room
/** Звичайних полиць (лікарня місця полиці не займає) */
export const shelfCount = (s: GameState) => s.shelves.filter((x) => x.kind !== 'hospital').length
export const isHospital = (s: GameState, shelf: number) => s.shelves[shelf]?.kind === 'hospital'
export const hospitalShelf = (s: GameState) => s.shelves.findIndex((x) => x.kind === 'hospital')
export const nextSize = (s: GameState) => SIZES.find((x) => x.size === s.size + 1)
export const shelfPrice = (s: GameState) => 50 + Math.max(0, shelfCount(s) - 2) * 45
export const BOX_PRICE = 65
/** Шанси коробки-сюрпризу — показуємо гравцю чесно */
export const BOX_ODDS: Record<Rarity, number> = { common: 0.42, uncommon: 0.32, rare: 0.18, epic: 0.065, legendary: 0.015 }
/** Скільки компосту йде на одне підживлення й на мішок землі в крамниці */
export const COMPOST_FEED = 2
export const COMPOST_SOIL = 4
/** Раз на скільки днів у рослини набирається сухого листя */
export const TRIM_DAYS = 14
/** Скільки сіянців сходить у лотку */
export const BROOD = 6

/** З чого складається ґрунт */
export const SOIL_RECIPE: Record<SoilId, SupplyId[]> = {
  universal: ['peat'],
  mix: ['peat', 'pumice', 'perlite'],
  mineral: ['pumice', 'zeolite', 'peat'],
}

const fresh = (s: GameState): GameState => structuredClone(s)
const done = (state: GameState, tone: Tone, text: string): Outcome => ({ state, tone, text, ok: true })
const refuse = (state: GameState, text: string): Outcome => ({ state, tone: 'info', text, ok: false })
const find = (s: GameState, id: string) => s.plants.find((p) => p.id === id)!
const has = (s: GameState, id: SupplyId) => (s.supplies[id] ?? 0) > 0
const spend = (s: GameState, id: SupplyId) => {
  s.supplies[id] = (s.supplies[id] ?? 0) - 1
}
const pay = (s: GameState, price: number) => {
  if (s.coins < price) return false
  s.coins -= price
  return true
}

/** Перше вільне місце (спершу на полиці `near`); у лікарню нових не ставимо, хіба що near — вона */
export function freeSlot(s: GameState, near?: number): { shelf: number; slot: number } | null {
  const order = [...s.shelves.keys()].filter((i) => !isHospital(s, i) || i === near).sort((a, b) => Number(b === near) - Number(a === near) || a - b)
  for (const shelf of order)
    for (let slot = 0; slot < SLOTS; slot++) if (!s.plants.some((p) => p.shelf === shelf && p.slot === slot)) return { shelf, slot }
  return null
}

function makePlant(s: GameState, breed: Breed, at: { shelf: number; slot: number }, over: Partial<Plant> = {}): Plant {
  const p: Plant = {
    id: `p${s.nextId++}`, breed, ...at, stage: 'young', growth: 0.3, soil: 0.3, soilType: 'universal', pot: 'plastic', hydration: 0.85, soggyDays: 0,
    rot: 0, stretch: 0, burn: 0, stress: 0.1, health: 90, fed: 0, overfed: 0, pest: null, bloomUntil: 0, lastBloom: s.day - 60, pods: null,
    callusUntil: 0, pups: 0, leafDay: 0, placedDay: s.day, bornDay: s.day, ...over,
  }
  s.plants.push(p)
  if (breed.shopId && !s.album.includes(breed.shopId)) {
    s.album.push(breed.shopId)
    s.xp += 3
  }
  return p
}
const shopBreed = (id: string): Breed => {
  const p = shopPlant(id)!
  return { shopId: p.id, name: p.name, genus: p.genus, look: p.look }
}

export function newGame(now: number, seed: number): GameState {
  const s: GameState = {
    v: 1, day: 0, coins: 120, compost: 2, pollen: 1, xp: 0, size: 1, quests: [], goals: [], done: {}, swap: null, rng: seed, nextId: 1, plants: [], shelves: [{ lamp: 0 }, { lamp: 0 }],
    supplies: { alcohol: 3, peat: 2, pumice: 2, perlite: 2 }, devices: [], knifeClean: true, seeds: [], orders: [], lots: [],
    trend: { kind: 'genus', value: 'Echeveria' }, log: [], album: [], cultivars: [], met: [],
    stats: { sold: 0, died: 0, bred: 0, leaves: 0, orders: 0 }, savedAt: now,
  }
  const cheap = SHOP_PLANTS.filter((p) => p.price <= 200 && p.look.variegation === 'none' && !p.look.crest)
  ;['Echeveria', 'Echeveria', 'Graptoveria'].forEach((genus, i) => {
    const one = pick(s, cheap.filter((p) => p.genus === genus && !s.album.includes(p.id)))
    // Перша доросла й трохи спрагла — щоб одразу було що полити й з чого взяти листок
    makePlant(s, shopBreed(one.id), { shelf: 0, slot: i }, i ? { growth: 0.5, soil: 0 } : { stage: 'adult', growth: 0.5, soil: 0, hydration: 0.4 })
  })
  fillIn(s)
  s.lots = newLots(s)
  // Перше замовлення — на рослину, якої ще немає: щоб не віддати одразу єдину дорослу
  let first = newOrder(s)
  while (s.plants.some((p) => matches(p.breed, first.wish, p.stress))) first = newOrder(s)
  s.orders = [first]
  return s
}

/** Старі збережені ігри не знають про нове — доповнюємо */
export function fillIn(s: GameState): GameState {
  s.size ??= SIZES.find((x) => x.room >= shelfCount(s))?.size ?? 4
  s.barrel ??= 1
  s.water ??= capacityOf(s)
  s.beds ??= 3
  s.garden ??= []
  s.look ??= {}
  s.looks ??= []
  s.demand = newDemand(s)
  s.compost ??= 2
  s.pollen ??= 1
  s.quests ??= []
  s.goals ??= []
  s.done ??= {}
  s.swap ??= newSwap(s)
  s.decor ??= []
  s.story ??= { chapter: 0, claimed: [], from: {} }
  s.story.claimed ??= []
  s.story.from ??= {}
  while (s.quests.length < QUEST_SLOTS) s.quests.push(newQuest(s))
  return s
}

/* ---- Догляд ---- */

export function water(prev: GameState, id: string): Outcome {
  const p0 = find(prev, id)
  // Гниль — від зайвої води: полив її лише прискорить
  if (p0.rot > 0.12 && p0.stage !== 'leaf') return refuse(prev, p0.rot > 0.35 ? 'waterRotBad' : 'waterRot')
  const s = fresh(prev)
  const p = find(s, id)
  const litres = litresFor(p)
  if (!takeWater(s, litres)) return refuse(prev, 'noWater')
  const wasWet = p.soil > WET
  p.soil = 1
  if (!wasWet) count(s, 'water')
  if (s.day < p.callusUntil) {
    p.rot = clamp(p.rot + (p.stage === 'cutting' ? 0.3 : 0.15))
    return done(s, 'bad', 'waterCallus')
  }
  if (wasWet) return done(s, 'bad', 'waterWet')
  // Полив шкідника не лікує — кажемо прямо, а декотрим вогкість ще й до вподоби
  if (p.pest?.seen) return done(s, 'info', `waterPest:${p.pest.id}`)
  if (p.soilType === 'universal' && p.pot !== 'terracotta') return done(s, 'info', 'waterPeat')
  return done(s, 'good', 'waterOk')
}
/** Час полити: ґрунт сухий, а листя вже не повне (гнилу не поливаємо) */
export const thirsty = (s: GameState, p: Plant) =>
  !p.dead && p.soil < 0.05 && s.day >= p.callusUntil && p.rot <= 0.12 && (p.hydration < 0.7 || p.stage === 'leaf' || p.stage === 'cutting')
/** Полити всіх спраглих: спершу найспрагліших; води забракло — зупиняємось */
export function waterAll(prev: GameState): Outcome {
  const s = fresh(prev)
  const list = s.plants.filter((p) => thirsty(s, p)).sort((a, b) => a.hydration - b.hydration)
  if (!list.length) return refuse(prev, 'waterNone')
  let n = 0
  for (const p of list) {
    if (!takeWater(s, litresFor(p))) break
    p.soil = 1
    count(s, 'water')
    n++
  }
  if (!n) return refuse(prev, 'noWater')
  return n < list.length ? done(s, 'info', `waterAllShort:${n}:${list.length}`) : done(s, 'good', `waterAll:${n}`)
}
/** Скільки води піде, щоб полити всіх спраглих зараз */
export const waterAllNeed = (s: GameState) => Math.round(s.plants.filter((p) => thirsty(s, p)).reduce((a, p) => a + litresFor(p), 0) * 10) / 10

/** Сходити до криниці: одна ходка — відро (з кращою бочкою — більше, з насосом — одразу повна) */
export function drawWater(prev: GameState): Outcome {
  if (waterLeft(prev) >= capacityOf(prev) - 0.05) return refuse(prev, 'barrelFull')
  const s = fresh(prev)
  const put = addWater(s, barrelOf(s).trip)
  count(s, 'drawn')
  return done(s, 'good', `drawn:${Math.round(put)}:${Math.round(waterLeft(s))}:${capacityOf(s)}`)
}
/** Більша бочка: більше води про запас і більше за одну ходку */
export function buyBarrel(prev: GameState): Outcome {
  const next = nextBarrel(prev)
  if (!next) return refuse(prev, 'gone')
  if (levelOf(prev.xp) < next.from) return refuse(prev, 'locked')
  const s = fresh(prev)
  if (!pay(s, next.price)) return refuse(prev, 'noCoins')
  s.barrel = next.level
  return done(s, 'good', `barrelBought:${next.capacity}`)
}

export function feed(prev: GameState, id: string): Outcome {
  if (!has(prev, 'fertilizer')) return refuse(prev, 'need:fertilizer')
  const s = fresh(prev)
  const p = find(s, id)
  if (p.stage === 'leaf' || p.stage === 'cutting') return refuse(prev, 'feedNoRoots')
  spend(s, 'fertilizer')
  if (p.fed > 12) {
    p.overfed = 25
    return done(s, 'bad', 'feedTooMuch')
  }
  p.fed = 40
  count(s, 'feed')
  return done(s, 'good', 'feedOk')
}
/** Компост — м'якше за добриво: діє коротше, зате корені не обпалить */
export function feedCompost(prev: GameState, id: string): Outcome {
  const s = fresh(prev)
  const p = find(s, id)
  if (s.compost < COMPOST_FEED) return refuse(prev, 'needCompost')
  if (p.stage === 'leaf' || p.stage === 'cutting') return refuse(prev, 'feedNoRoots')
  if (p.fed > 12) return refuse(prev, 'feedLater')
  s.compost -= COMPOST_FEED
  p.fed = 25
  count(s, 'feed')
  return done(s, 'good', 'compostOk')
}

export const canTrim = (s: GameState, p: Plant) => !p.dead && (p.stage === 'young' || p.stage === 'adult') && s.day - (p.trimDay ?? p.bornDay) >= TRIM_DAYS
/** Прибрати сухе нижнє листя: під ним ховаються шкідники й сідає сіра гниль */
export function trim(prev: GameState, id: string): Outcome {
  const s = fresh(prev)
  const p = find(s, id)
  if (!canTrim(s, p)) return refuse(prev, 'trimLater')
  p.trimDay = s.day
  count(s, 'trim')
  s.xp += 1
  if (p.pest && PEST_INFO[p.pest.id].hidden !== 'roots') {
    p.pest.level *= 0.75
    if (!p.pest.seen) {
      p.pest.seen = true
      meet(s, p.pest.id)
      return done(s, 'bad', `trimFound:${p.pest.id}`)
    }
    // Листя хворої рослини в компост не кладуть
    return done(s, 'info', 'trimSick')
  }
  s.compost++
  return done(s, 'good', 'trimOk')
}

export const canPollen = (s: GameState, p: Plant) => blooming(s, p) && p.pollenOf !== p.bloomUntil
/** Пилку стільки, наскільки рідкісна рослина */
export const pollenFrom = (p: Plant) => 1 + rank(rarityOf(p.breed))
export function takePollen(prev: GameState, id: string): Outcome {
  if (!prev.devices.includes('brush')) return refuse(prev, 'need:brush')
  const s = fresh(prev)
  const p = find(s, id)
  if (!canPollen(s, p)) return refuse(prev, 'pollenNone')
  const n = pollenFrom(p)
  p.pollenOf = p.bloomUntil
  p.pollenDay = s.day
  s.pollen += n
  count(s, 'pollen', n)
  s.xp += 2
  return done(s, 'good', `pollenOk:${n}`)
}

export function repot(prev: GameState, id: string, soil: SoilId, pot: PotId): Outcome {
  const s = fresh(prev)
  const p = find(s, id)
  const need: SupplyId[] = [...SOIL_RECIPE[soil]]
  if (pot !== p.pot && pot === 'terracotta') need.push('potTerracotta')
  if (pot !== p.pot && pot === 'ceramic') need.push('potCeramic')
  const missing = need.find((n) => !has(s, n))
  if (missing) return refuse(prev, `need:${missing}`)
  need.forEach((n) => spend(s, n))
  Object.assign(p, { soilType: soil, pot, soil: 0.1, soggyDays: 0, overfed: 0, callusUntil: Math.max(p.callusUntil, s.day + 4) })
  // Корені на виду: зрізаємо підгнилі й знаходимо шкідників у ґрунті
  count(s, 'repot')
  if (p.rot > 0 && p.rot < 0.45) p.rot = Math.max(0, p.rot - 0.3)
  const power = p.pest ? PEST_INFO[p.pest.id].cure.repot : undefined
  if (!p.pest || !power) return done(s, 'good', `repot:${soil}`)
  const found = p.pest.id
  meet(s, found)
  p.pest.seen = true
  p.pest.first ??= p.pest.level
  p.pest.level *= 1 - power
  p.pest.treated = s.day
  p.pest.last = 'repot'
  p.pest.next = s.day + TREAT_EVERY.repot
  if (p.pest.level < CURED) {
    p.pest = null
    count(s, 'cured')
  }
  return done(s, 'info', `repotFound:${found}`)
}

export type Cure = CureId
/** Скільки днів до наступної обробки (до pest.next будь-який засіб марний: лишились самі яйця) */
export const treatWait = (s: GameState, p: Plant) => (p.pest?.next !== undefined ? Math.max(0, p.pest.next - s.day) : 0)
/**
 * Обробка: кожна правильна зменшує шкідника рівно на силу засобу (PEST_INFO.cure), і до наступної (TREAT_EVERY днів)
 * шкідників не більшає. Раніше — відмова без витрат: нові ще не вилупились, тож обробляти нікого.
 */
export function treat(prev: GameState, id: string, how: Cure): Outcome {
  const p0 = find(prev, id)
  const wait = treatWait(prev, p0)
  if (wait > 0 && p0.pest && (PEST_INFO[p0.pest.id].cure[how] ?? 0) > 0) return refuse(prev, `treatEarly:${how}:${wait}`)
  const s = fresh(prev)
  const p = find(s, id)
  if (how === 'rinse') {
    // Струменем по листю, горщик нахилений: ґрунт лише трохи вогкий
    if (!takeWater(s, RINSE_LITRES)) return refuse(prev, 'noWater')
    p.soil = Math.max(p.soil, 0.25)
  } else if (how !== 'pickOff') {
    if (!has(s, how)) return refuse(prev, `need:${how}`)
    spend(s, how)
  }
  if (!p.pest) return done(s, 'info', 'treatNothing')
  const was = p.pest.id
  const power = PEST_INFO[was].cure[how] ?? 0
  if (!power) return done(s, 'bad', `treatWrong:${how}:${was}`)
  p.pest.seen = true
  p.pest.first ??= p.pest.level
  p.pest.level *= 1 - power
  p.pest.treated = s.day
  p.pest.last = how
  p.pest.next = s.day + TREAT_EVERY[how]
  if (p.pest.level >= CURED) return done(s, 'info', `treatLeft:${Math.round(p.pest.level * 100)}:${TREAT_EVERY[how]}:${how}`)
  p.pest = null
  s.xp += 5
  count(s, 'cured')
  return done(s, 'good', `treatDone:${was}`)
}

export function inspect(prev: GameState, id: string): Outcome {
  if (!prev.devices.includes('loupe')) return refuse(prev, 'need:loupe')
  const s = fresh(prev)
  const p = find(s, id)
  count(s, 'inspect')
  if (!p.pest || PEST_INFO[p.pest.id].hidden === 'roots') return done(s, 'good', 'inspectClean')
  p.pest.seen = true
  meet(s, p.pest.id)
  return done(s, 'bad', `found:${p.pest.id}`)
}

/* ---- Розмноження ---- */

export function cleanKnife(prev: GameState): Outcome {
  const s = fresh(prev)
  if (!has(s, 'alcohol')) return refuse(prev, 'need:alcohol')
  spend(s, 'alcohol')
  s.knifeClean = true
  return done(s, 'good', 'knifeClean')
}
/** Зріз брудним ножем може занести гниль; після зрізу ніж знову брудний */
function cut(s: GameState, ...plants: Plant[]) {
  const stand = s.devices.includes('stand')
  const dirty = !s.knifeClean && !stand
  if (dirty) for (const p of plants) if (chance(s, DIRTY_KNIFE_ROT)) p.rot = Math.max(p.rot, 0.4)
  s.knifeClean = stand
  return dirty
}

export const canLeaf = (s: GameState, p: Plant) => p.stage === 'adult' && s.day >= p.leafDay && !p.dead
export function takeLeaf(prev: GameState, id: string): Outcome {
  const at = freeSlot(prev, find(prev, id).shelf)
  if (!at) return refuse(prev, 'noSpace')
  const s = fresh(prev)
  const p = find(s, id)
  if (!canLeaf(s, p)) return refuse(prev, 'leafRest')
  p.leafDay = s.day + 12
  count(s, 'leaf')
  p.health = Math.max(5, p.health - 4)
  makePlant(s, p.breed, at, { stage: 'leaf', growth: 0, soil: 0.1, soilType: 'mix', hydration: 1 })
  const odds = leafOdds(p.breed.genus, p.breed.look.ruffle)
  return done(s, odds < 0.2 ? 'info' : 'good', odds < 0.2 ? 'leafNever' : isVariegated(p.breed) ? 'leafVarTaken' : 'leafTaken')
}

/** Зрізати верхівку: вона стає новою рослиною (рівною, без гнилі), а пеньок дає дітки */
export function behead(prev: GameState, id: string): Outcome {
  const at = freeSlot(prev, find(prev, id).shelf)
  if (!at) return refuse(prev, 'noSpace')
  const s = fresh(prev)
  const p = find(s, id)
  // Гниль зайшла далеко — здорового стебла може вже не бути
  const saved = p.rot < 0.7 || chance(s, 0.35)
  const rescue = p.rot > 0.12
  const reverted = isVariegated(p.breed) && chance(s, REVERT.cutting)
  const mutant = saved ? rollSport(s, reverted ? plain(p.breed) : p.breed, 'cutting') : null
  const top = makePlant(s, mutant ?? (reverted ? plain(p.breed) : p.breed), at, {
    stage: 'cutting', growth: 0, soil: 0, soilType: 'mix', hydration: p.hydration, rot: saved ? 0 : 0.5, callusUntil: s.day + CALLUS_DAYS,
    health: Math.max(50, p.health), burn: p.burn, stress: p.stress,
  })
  // Шкідники з листя переїжджають разом із верхівкою, а ґрунтові лишаються в горщику
  if (p.pest && !['rootMealybug', 'fungusGnat', 'weevil'].includes(p.pest.id)) infest(top, p.pest.id, p.pest.level)
  Object.assign(p, { stage: 'young', growth: 0.1, stretch: 0, bloomUntil: 0, pods: null, pups: Math.min(3, p.pups + (rescue ? 0 : 1 + Math.floor(roll(s) * 2))) })
  const dirty = cut(s, top, p)
  s.xp += 3
  count(s, 'cut')
  if (mutant) return mutated(s, mutant, dirty)
  return done(s, !saved || dirty ? 'bad' : 'good', dirty ? 'cutDirty' : !saved ? 'cutLate' : rescue ? 'cutRescue' : 'cutOk')
}

export function takePup(prev: GameState, id: string): Outcome {
  const at = freeSlot(prev, find(prev, id).shelf)
  if (!at) return refuse(prev, 'noSpace')
  const s = fresh(prev)
  const p = find(s, id)
  if (p.pups < 1) return refuse(prev, 'noPups')
  p.pups--
  const reverted = isVariegated(p.breed) && chance(s, REVERT.pup)
  const mutant = rollSport(s, reverted ? plain(p.breed) : p.breed, 'pup')
  const pup = makePlant(s, mutant ?? (reverted ? plain(p.breed) : p.breed), at, { stage: 'cutting', growth: 0.3, soil: 0, soilType: 'mix', hydration: 0.8, callusUntil: s.day + 3 })
  if (p.pest) infest(pup, p.pest.id, p.pest.level * 0.6)
  const dirty = cut(s, pup, p)
  count(s, 'pup')
  if (mutant) return mutated(s, mutant, dirty)
  return done(s, dirty ? 'bad' : 'good', dirty ? 'cutDirty' : reverted ? 'pupReverted' : 'pupOk')
}
/** Нова рослина вийшла мутантом: рахуємо й радіємо */
function mutated(s: GameState, b: Breed, dirty = false): Outcome {
  count(s, 'mutant')
  s.xp += 10
  return done(s, 'wow', `mutant:${b.sport}:${b.name}${dirty ? ':dirty' : ''}`)
}

export const blooming = (s: GameState, p: Plant) => !p.dead && p.bloomUntil > s.day && !p.pods
/**
 * Чи може рослина бути татом: цвіте зараз або з неї зібрали пилок не пізніше ніж POLLEN_KEEP днів тому
 * (пилок у холоді живе кілька днів — біологія в biology.ts). Мама має цвісти.
 */
export const canFather = (s: GameState, p: Plant) => !p.dead && (p.bloomUntil > s.day || (p.pollenDay !== undefined && s.day <= p.pollenDay + POLLEN_KEEP))
/** Ким можна запилити цю маму: квітучі й ті, чий пилок ще свіжий, близьких родів */
export const fathersFor = (s: GameState, mother: Plant) => s.plants.filter((p) => p !== mother && canFather(s, p) && canCross(mother.breed, p.breed))
export function pollinate(prev: GameState, motherId: string, fatherId: string): Outcome {
  if (!prev.devices.includes('brush')) return refuse(prev, 'need:brush')
  const s = fresh(prev)
  const [m, f] = [find(s, motherId), find(s, fatherId)]
  if (!blooming(s, m) || !canFather(s, f)) return refuse(prev, 'noBloomNow')
  if (!canCross(m.breed, f.breed)) return refuse(prev, `noCross:${m.breed.genus}:${f.breed.genus}`)
  // Пилку немає — беремо просто з квітки тата
  if (s.pollen < 1 && canPollen(s, f)) {
    f.pollenOf = f.bloomUntil
    f.pollenDay = s.day
    s.pollen += pollenFrom(f)
  }
  if (s.pollen < 1) return refuse(prev, 'needPollen')
  s.pollen--
  // Квітка вже не свіжа, але спробувати з наступною можна, поки рослина цвіте
  if (!chance(s, POLLINATION)) {
    m.bloomUntil = Math.max(s.day, m.bloomUntil - 4)
    return done(s, 'info', 'pollinateFail')
  }
  m.pods = { readyDay: s.day + PODS_DAYS, father: f.breed }
  m.bloomUntil = Math.min(m.bloomUntil, s.day + 4)
  s.xp += 5
  count(s, 'crossed')
  return done(s, 'good', 'pollinated')
}
export const podsReady = (s: GameState, p: Plant) => !p.dead && !!p.pods && p.pods.readyDay <= s.day
export function harvest(prev: GameState, id: string): Outcome {
  const s = fresh(prev)
  const p = find(s, id)
  if (!p.pods || !podsReady(s, p)) return refuse(prev, 'podsNotReady')
  s.seeds.push({ id: `s${s.nextId++}`, mother: p.breed, father: p.pods.father })
  p.pods = null
  return done(s, 'good', 'harvested')
}
export function sow(prev: GameState, seedId: string): Outcome {
  const at = freeSlot(prev)
  if (!at) return refuse(prev, 'noSpace')
  const s = fresh(prev)
  const lot = s.seeds.find((x) => x.id === seedId)!
  s.seeds = s.seeds.filter((x) => x !== lot)
  const brood = Array.from({ length: BROOD }, () => {
    const one = seedling(s, lot.mother, lot.father)
    return rollSport(s, one, 'seed') ?? one
  })
  makePlant(s, brood[0], at, { stage: 'seedling', growth: 0, soil: 0.6, soilType: 'mix', brood })
  count(s, 'sown')
  return done(s, 'good', 'sown')
}
export const broodReady = (p: Plant) => p.stage === 'seedling' && p.growth >= 1 && !p.dead
/** Вибрати сіянці, які лишаємо (перший — на місці лотка); решту забирають оптом */
export function keepSeedlings(prev: GameState, id: string, keep: { index: number; name: string }[]): Outcome {
  const s = fresh(prev)
  const tray = find(s, id)
  const brood = tray.brood ?? []
  s.plants = s.plants.filter((p) => p !== tray)
  let at: { shelf: number; slot: number } | null = { shelf: tray.shelf, slot: tray.slot }
  let kept = 0
  for (const { index, name } of keep) {
    if (!at) break
    const named = name.replace(/['’"«»]/g, '').trim().slice(0, 40)
    const breed: Breed = { ...brood[index], ...(named && { name: `${brood[index].genus} '${named}'${brood[index].sport ? ' ' + brood[index].sport : ''}` }) }
    makePlant(s, breed, at, { growth: 0, soilType: 'mix' })
    if (named) count(s, 'named')
    if (brood[index].sport) count(s, 'mutant')
    if (named) s.cultivars.unshift({ name: breed.name, parents: breed.parents!, look: breed.look, genus: breed.genus, day: s.day })
    if (s.cultivars.length > 60) s.cultivars.length = 60
    kept++
    at = freeSlot(s, tray.shelf)
  }
  s.stats.bred += kept
  s.xp += 10 + kept * 5
  const rest = (brood.length - kept) * 4
  s.coins += rest
  return done(s, 'wow', `kept:${kept}:${rest}`)
}

/* ---- Місце й гроші ---- */

export function move(prev: GameState, id: string, shelf: number, slot: number): Outcome {
  const s = fresh(prev)
  const p = find(s, id)
  const from = { shelf: p.shelf, slot: p.slot }
  const other = s.plants.find((x) => x.shelf === shelf && x.slot === slot && x !== p)
  const put = (x: Plant, to: { shelf: number; slot: number }) => {
    // На тій самій полиці світло те саме — звикати не треба
    if (x.shelf !== to.shelf) x.placedDay = s.day
    Object.assign(x, to)
  }
  if (other) put(other, from)
  put(p, { shelf, slot })
  return done(s, 'info', 'moved')
}

/** Лишились без рослин і грошей — сусідка ділиться: програти назавжди не можна */
function helpOut(s: GameState): Outcome | null {
  if (s.plants.some((p) => !p.dead) || s.coins >= 40) return null
  const p = pick(s, SHOP_PLANTS.filter((x) => x.price <= 150 && x.look.variegation === 'none'))
  s.plants = []
  makePlant(s, shopBreed(p.id), { shelf: 0, slot: 0 })
  s.coins += 30
  return done(s, 'good', 'helped')
}
export function discard(prev: GameState, id: string): Outcome {
  const s = fresh(prev)
  const p = find(s, id)
  s.plants = s.plants.filter((x) => x !== p)
  // Хворе — у смітник: інакше шкідники й грибки повернуться з компостом
  const clean = !p.pest && p.rot < 0.6
  if (clean) s.compost += p.stage === 'adult' ? 3 : 1
  return helpOut(s) ?? done(s, 'info', clean ? 'composted' : 'discarded')
}

export const canSell = (p: Plant) => !p.dead && (p.stage === 'young' || p.stage === 'adult')
/** Хворих не продаємо й не віддаємо на замовлення */
export const ill = (p: Plant) => !!p.pest?.seen || p.rot > 0.12 || p.health < 40
/** Крамар оглядає рослину під лупою: прихованого шкідника теж знайде */
function checkUp(prev: GameState, id: string): Outcome | null {
  if (ill(find(prev, id))) return refuse(prev, 'sick')
  if (!find(prev, id).pest) return null
  const s = fresh(prev)
  const pest = find(s, id).pest!
  pest.seen = true
  meet(s, pest.id)
  return { state: s, tone: 'bad', text: `sickFound:${pest.id}`, ok: false }
}
export function sell(prev: GameState, id: string): Outcome {
  const no = checkUp(prev, id)
  if (no) return no
  const s = fresh(prev)
  const p = find(s, id)
  const price = sellPrice(s, p)
  s.coins += price
  s.xp += 4
  s.stats.sold++
  count(s, 'sold')
  s.plants = s.plants.filter((x) => x !== p)
  return helpOut(s) ?? done(s, 'good', `sold:${price}`)
}
/** Замовлення, яким ця рослина підходить: лише здорова доросла, без шкідників і не витягнута */
export const fits = (s: GameState, p: Plant) =>
  p.stage === 'adult' && !p.dead && p.health >= 60 && !ill(p) && p.stretch < 0.4 ? s.orders.filter((o) => matches(p.breed, o.wish, p.stress)) : []
export function fulfil(prev: GameState, orderId: string, id: string): Outcome {
  const no = checkUp(prev, id)
  if (no) return no
  const s = fresh(prev)
  const order = s.orders.find((o) => o.id === orderId)
  const p = find(s, id)
  if (!order) return refuse(prev, 'gone')
  const total = order.reward + sellPrice(s, p)
  s.coins += total
  s.xp += 12
  s.stats.orders++
  s.stats.sold++
  count(s, 'orders')
  count(s, 'sold')
  s.orders = s.orders.filter((o) => o !== order)
  s.plants = s.plants.filter((x) => x !== p)
  return done(s, 'good', `order:${total}`)
}

export function buyLot(prev: GameState, shopId: string): Outcome {
  const s = fresh(prev)
  const lot = s.lots.find((l) => l.shopId === shopId && !l.sold)
  const at = freeSlot(s)
  if (!lot) return refuse(prev, 'gone')
  if (!at) return refuse(prev, 'noSpace')
  if (!pay(s, lot.price)) return refuse(prev, 'noCoins')
  lot.sold = true
  count(s, 'planted')
  const p = makePlant(s, shopBreed(shopId), at)
  if (chance(s, lot.risky ? 0.25 : 0)) infest(p, pick(s, ['mealybug', 'mealybug', 'rootMealybug', 'spiderMite', 'thrips', 'scale'] as const))
  return done(s, 'good', lot.risky ? 'boughtRisky' : 'bought')
}
export function openBox(prev: GameState): Outcome {
  const s = fresh(prev)
  const at = freeSlot(s)
  if (!at) return refuse(prev, 'noSpace')
  if (!pay(s, BOX_PRICE)) return refuse(prev, 'noCoins')
  const kind = rollRarity(s, BOX_ODDS)
  const plant = makePlant(s, shopBreed(pick(s, SHOP_PLANTS.filter((p) => rarityOfPrice(p.price) === kind)).id), at)
  count(s, 'planted')
  count(s, 'box')
  return done(s, RARITIES.indexOf(kind) < 2 ? 'good' : 'wow', `box:${kind}:${plant.breed.name}`)
}
/** Виміняти рослину тижня за пилок */
export function swapPollen(prev: GameState): Outcome {
  const s = fresh(prev)
  const at = freeSlot(s)
  if (!s.swap || s.swap.sold) return refuse(prev, 'gone')
  if (!at) return refuse(prev, 'noSpace')
  if (s.pollen < s.swap.pollen) return refuse(prev, 'needPollen')
  s.pollen -= s.swap.pollen
  s.swap.sold = true
  const p = makePlant(s, shopBreed(s.swap.shopId), at)
  count(s, 'planted')
  count(s, 'swapped')
  return done(s, 'wow', `swapped:${p.breed.name}`)
}
export function compostToSoil(prev: GameState): Outcome {
  const s = fresh(prev)
  if (s.compost < COMPOST_SOIL) return refuse(prev, 'needCompost')
  s.compost -= COMPOST_SOIL
  s.supplies.peat = (s.supplies.peat ?? 0) + 4
  return done(s, 'good', 'compostSoil')
}
/** Продавець поповнює собі рахунок (для перевірки гри); на очки рейтингу не впливає */
export function topUp(prev: GameState): Outcome {
  const s = fresh(prev)
  give(s, { coins: 1000, compost: 20, pollen: 20 })
  return done(s, 'good', 'toppedUp')
}
export function labelShelf(prev: GameState, shelf: number, label: string): Outcome {
  const s = fresh(prev)
  s.shelves[shelf].label = label.trim().slice(0, LABEL_MAX) || undefined
  return done(s, 'good', 'labelled')
}
export const LABEL_MAX = 16
export function buySupply(prev: GameState, id: SupplyId): Outcome {
  const s = fresh(prev)
  const item = SUPPLY_SHOP[id]
  if (levelOf(s.xp) < item.level) return refuse(prev, 'locked')
  if (!pay(s, item.price)) return refuse(prev, 'noCoins')
  s.supplies[id] = (s.supplies[id] ?? 0) + item.count
  return done(s, 'good', 'boughtItem')
}
export function buyDevice(prev: GameState, id: DeviceId): Outcome {
  const s = fresh(prev)
  if (s.devices.includes(id)) return refuse(prev, 'gone')
  if (levelOf(s.xp) < DEVICE_SHOP[id].level) return refuse(prev, 'locked')
  if (!pay(s, DEVICE_SHOP[id].price)) return refuse(prev, 'noCoins')
  s.devices.push(id)
  return done(s, 'good', 'boughtItem')
}
export function buyShelf(prev: GameState): Outcome {
  const s = fresh(prev)
  if (shelfCount(s) >= roomOf(s)) return refuse(prev, shelfCount(s) >= MAX_SHELVES ? 'gone' : 'noRoom')
  if (!pay(s, shelfPrice(prev))) return refuse(prev, 'noCoins')
  // Лікарня завжди остання: нову полицю ставимо перед нею
  const h = hospitalShelf(s)
  if (h < 0) s.shelves.push({ lamp: 0 })
  else {
    s.shelves.splice(h, 0, { lamp: 0 })
    for (const p of s.plants) if (p.shelf >= h) p.shelf++
  }
  return done(s, 'good', 'boughtShelf')
}
/** Добудувати теплицю: місце для нових полиць */
export function expand(prev: GameState): Outcome {
  const s = fresh(prev)
  const next = nextSize(s)
  if (!next) return refuse(prev, 'gone')
  if (levelOf(s.xp) < next.level) return refuse(prev, 'locked')
  if (!pay(s, next.price)) return refuse(prev, 'noCoins')
  s.size = next.size
  s.xp += 15
  return done(s, 'wow', `expanded:${next.room}`)
}
export function buyLamp(prev: GameState, shelf: number): Outcome {
  const s = fresh(prev)
  const next = s.shelves[shelf].lamp + 1
  if (next > 2) return refuse(prev, 'gone')
  if (!pay(s, LAMP_PRICE[next])) return refuse(prev, 'noCoins')
  s.shelves[shelf].lamp = next as 1 | 2
  return done(s, 'good', 'boughtLamp')
}

/* ---- Рівень теплиці ---- */

/**
 * Теплиця має 4 рівні (це її розміри, SIZES): більше місця для полиць, а більший об'єм повітря пом'якшує
 * спеку й холод (BUFFER у sim.ts, джерело там). Для екрана — усе одним об'єктом.
 */
export function greenhouseLevelInfo(s: GameState) {
  const now = SIZES[s.size - 1]
  const next = nextSize(s)
  const level = levelOf(s.xp)
  return {
    level: s.size as number,
    max: SIZES.length,
    room: now.room,
    shelves: shelfCount(s),
    /** На скільки градусів м'якші спека й холод */
    buffer: BUFFER[s.size - 1] as number,
    next: next ? { level: next.size as number, room: next.room, price: next.price, fromLevel: next.level, buffer: BUFFER[next.size - 1] as number } : null,
    /** Чому не можна підняти рівень зараз: 'max' | 'locked' | 'noCoins' | null — можна */
    why: !next ? 'max' : level < next.level ? 'locked' : s.coins < next.price ? 'noCoins' : null,
  } as const
}

/* ---- Прикраси ---- */

export const hasDecor = (s: GameState, id: string) => (s.decor ?? []).includes(id)
/** Прикраси, які вже можна купити (за рівнем), і ще не куплені */
export const decorForSale = (s: GameState) => DECOR.filter((d) => d.level <= levelOf(s.xp) && !hasDecor(s, d.id))
export function buyDecor(prev: GameState, id: string): Outcome {
  const item = decorOf(id)
  if (!item) return refuse(prev, 'gone')
  if (hasDecor(prev, id)) return refuse(prev, 'decorOwned')
  if (levelOf(prev.xp) < item.level) return refuse(prev, `decorLocked:${item.level}`)
  const s = fresh(prev)
  if (!pay(s, item.price)) return refuse(prev, 'noCoins')
  s.decor = [...(s.decor ?? []), id]
  count(s, 'decor')
  s.xp += 2
  return done(s, 'good', `decorBought:${id}`)
}

/* ---- Лікарня для хворих ---- */

/**
 * Лікарня — закрита шафа на 4 місця зі своєю лампою: шкідники з неї й на неї не переходять (spread у sim.ts).
 * Відокремити хвору рослину — перше, що радять при шкідниках (Iowa State Extension, «Houseplant pests: mealybugs»:
 * https://yardandgarden.extension.iastate.edu/article/2022/03/houseplant-pests-mealybugs; University of Kentucky, EF406:
 * https://entomology.ca.uky.edu/files/ef406.pdf). Швидше рослина в ній не видужує — лише не заражає інших.
 * Місця полиці в теплиці не займає, лише одна.
 */
export const HOSPITAL = { price: 160, level: 3 } as const
export const hospitalPrice = () => HOSPITAL.price
/** Чому не можна купити: 'owned' | 'locked' | 'noCoins' | null — можна */
export const hospitalWhy = (s: GameState) => (hospitalShelf(s) >= 0 ? 'owned' : levelOf(s.xp) < HOSPITAL.level ? 'locked' : s.coins < HOSPITAL.price ? 'noCoins' : null)
export function buyHospital(prev: GameState): Outcome {
  if (hospitalShelf(prev) >= 0) return refuse(prev, 'hospitalOwned')
  if (levelOf(prev.xp) < HOSPITAL.level) return refuse(prev, `hospitalLocked:${HOSPITAL.level}`)
  const s = fresh(prev)
  if (!pay(s, HOSPITAL.price)) return refuse(prev, 'noCoins')
  s.shelves.push({ lamp: 1, kind: 'hospital' })
  s.xp += 5
  return done(s, 'good', 'hospitalBought')
}

/* ---- Вигляд теплиці ---- */

/** Купити варіант підлоги чи рами (раз), далі перемикати безкоштовно */
export function buyLook(prev: GameState, part: LookPart, value: string): Outcome {
  const item = lookOf(part, value)
  if (!item) return refuse(prev, 'gone')
  const key = `${part}:${value}`
  const owned = item.price === 0 || (prev.looks ?? []).includes(key)
  if (!owned && levelOf(prev.xp) < item.level) return refuse(prev, `lookLocked:${item.level}`)
  const s = fresh(prev)
  if (!owned) {
    if (!pay(s, item.price)) return refuse(prev, 'noCoins')
    s.looks = [...(s.looks ?? []), key]
    count(s, 'decor')
  }
  s.look = { ...s.look, [part]: value } as GameState['look']
  return done(s, 'good', owned ? 'lookSet' : `lookBought:${part}:${value}`)
}
