import { OUTDOOR_LOW } from './biology'
import { count } from './goals'
import { roll } from './rng'
import { levelOf, note, seasonOf } from './sim'
import type { GameState, GardenPlant, Outcome } from './types'
import { takeWater } from './water'

/**
 * Сад на подвір'ї: рослини й дерева, що ростуть поруч з ехеверіями в Мексиці — Чихуахуанська пустеля,
 * посушливі зони Ідальго, Керетаро, Сан-Луїс-Потосі, долина Теуакан у Пуеблі, сосново-дубові ліси гір.
 * У рослин гравця (з крамниці) таких немає — це окремий сад. Надворі — український клімат (OUTDOOR_LOW у biology.ts):
 * узимку морози, тож ніжні треба накривати агроволокном, а частина й під ним не переживе сильного морозу.
 * Джерела — docs/game/README.md, розділ «Сад». Морозостійкість — приблизна, з довідників розплідників і ботсадів
 * (для сухої зимівлі; у мокрому ґрунті рослини мерзнуть раніше).
 */
export interface GardenKind {
  id: string
  latin: string
  /** З якого рівня гравця */
  level: number
  price: number
  /** Скільки днів до дорослої (у теплі пори) */
  days: number
  /** До якої нічної температури витримує без укриття, °C */
  hardy: number
  /** Скільки пити: low — посухостійка, лише в спеку; medium — у посуху полити */
  water: 'low' | 'medium'
  /** Що дає доросла і раз на скільки днів (у теплі пори), монет */
  yield: { what: 'pups' | 'pads' | 'seeds' | 'cuttings' | 'nuts' | 'acorns' | 'flowers'; every: number; coins: number }
}

export const GARDEN: readonly GardenKind[] = [
  { id: 'sedum', latin: 'Sedum moranense', level: 1, price: 25, days: 40, hardy: -15, water: 'medium', yield: { what: 'cuttings', every: 30, coins: 6 } },
  { id: 'opuntia', latin: 'Opuntia phaeacantha', level: 1, price: 40, days: 70, hardy: -18, water: 'low', yield: { what: 'pads', every: 45, coins: 10 } },
  { id: 'agave', latin: 'Agave parryi', level: 2, price: 60, days: 120, hardy: -15, water: 'low', yield: { what: 'pups', every: 68, coins: 16 } },
  { id: 'mammillaria', latin: 'Mammillaria compressa', level: 2, price: 45, days: 80, hardy: -5, water: 'low', yield: { what: 'pups', every: 60, coins: 10 } },
  { id: 'hechtia', latin: 'Hechtia texensis', level: 3, price: 55, days: 90, hardy: -9, water: 'low', yield: { what: 'pups', every: 75, coins: 12 } },
  { id: 'yucca', latin: 'Yucca filifera', level: 3, price: 80, days: 150, hardy: -12, water: 'low', yield: { what: 'flowers', every: 90, coins: 14 } },
  { id: 'dasylirion', latin: 'Dasylirion wheeleri', level: 4, price: 90, days: 150, hardy: -12, water: 'low', yield: { what: 'seeds', every: 90, coins: 14 } },
  { id: 'fouquieria', latin: 'Fouquieria splendens', level: 4, price: 100, days: 140, hardy: -12, water: 'low', yield: { what: 'cuttings', every: 75, coins: 16 } },
  { id: 'echinocactus', latin: 'Echinocactus platyacanthus', level: 5, price: 130, days: 220, hardy: -6, water: 'low', yield: { what: 'seeds', every: 105, coins: 22 } },
  { id: 'beaucarnea', latin: 'Beaucarnea recurvata', level: 5, price: 120, days: 200, hardy: -4, water: 'low', yield: { what: 'seeds', every: 120, coins: 20 } },
  { id: 'pinyon', latin: 'Pinus cembroides', level: 6, price: 160, days: 260, hardy: -12, water: 'medium', yield: { what: 'nuts', every: 135, coins: 26 } },
  { id: 'oak', latin: 'Quercus rugosa', level: 7, price: 180, days: 280, hardy: -12, water: 'medium', yield: { what: 'acorns', every: 135, coins: 22 } },
]
export const gardenKind = (id: string) => GARDEN.find((g) => g.id === id)

/** Грядки: спершу 3, далі докуповуються до 8 */
export const BEDS_START = 3
export const BEDS_MAX = 8
export const bedsOf = (s: GameState) => s.beds ?? BEDS_START
export const bedPrice = (s: GameState) => 60 + (bedsOf(s) - BEDS_START) * 40
/** Укриття на зиму (дуги з агроволокном і суха мульча): на скільки градусів тепліше під ним. RHS: укриття береже від легких морозів (https://www.rhs.org.uk/garden-jobs/protect-plants-frost) — скільки саме градусів, підібрано */
export const COVER_PRICE = 15
export const COVER_GAIN = 5
/** Полив грядки з бочки, л */
export const BED_LITRES = 2

export const gardenAt = (s: GameState, bed: number) => (s.garden ?? []).find((g) => g.bed === bed)
/** Сад відкривається з рівня 2 */
export const GARDEN_LEVEL = 2

const done = (state: GameState, tone: Outcome['tone'], text: string): Outcome => ({ state, tone, text, ok: true })
const refuse = (state: GameState, text: string): Outcome => ({ state, tone: 'info', text, ok: false })

export function plantGarden(prev: GameState, bed: number, id: string): Outcome {
  const kind = gardenKind(id)
  if (!kind) return refuse(prev, 'gone')
  const level = levelOf(prev.xp)
  if (level < GARDEN_LEVEL) return refuse(prev, `gardenLocked:${GARDEN_LEVEL}`)
  if (level < kind.level) return refuse(prev, `gardenLocked:${kind.level}`)
  if (bed < 0 || bed >= bedsOf(prev)) return refuse(prev, 'noBed')
  if (gardenAt(prev, bed)) return refuse(prev, 'bedBusy')
  if (seasonOf(prev.day) === 'winter') return refuse(prev, 'gardenWinter')
  if (prev.coins < kind.price) return refuse(prev, 'noCoins')
  const s = structuredClone(prev)
  s.coins -= kind.price
  s.garden = [...(s.garden ?? []), { bed, id, planted: s.day, stage: 'young', grow: 0, health: 90, soil: 0.6, harvestDay: 0 }]
  s.xp += 3
  count(s, 'garden')
  return done(s, 'good', `gardenPlanted:${id}`)
}

export function waterBed(prev: GameState, bed: number): Outcome {
  const g = gardenAt(prev, bed)
  if (!g || g.dead) return refuse(prev, 'gone')
  if (g.soil > 0.45) return refuse(prev, 'bedWet')
  const s = structuredClone(prev)
  if (!takeWater(s, BED_LITRES)) return refuse(prev, 'noWater')
  gardenAt(s, bed)!.soil = 1
  return done(s, 'good', 'bedWatered')
}

export function coverBed(prev: GameState, bed: number, on = true): Outcome {
  const g = gardenAt(prev, bed)
  if (!g || g.dead) return refuse(prev, 'gone')
  if (!!g.covered === on) return refuse(prev, on ? 'coverAlready' : 'gone')
  const season = seasonOf(prev.day)
  if (on && season !== 'autumn' && season !== 'winter') return refuse(prev, 'coverNotYet')
  const s = structuredClone(prev)
  if (on) {
    if (s.coins < COVER_PRICE) return refuse(prev, 'noCoins')
    s.coins -= COVER_PRICE
  }
  gardenAt(s, bed)!.covered = on
  return done(s, 'good', on ? 'covered' : 'uncovered')
}

export const canHarvestBed = (s: GameState, g: GardenPlant) =>
  !g.dead && g.stage === 'adult' && s.day >= g.harvestDay && seasonOf(s.day) !== 'winter' && g.health >= 50
export function harvestBed(prev: GameState, bed: number): Outcome {
  const g = gardenAt(prev, bed)
  const kind = g && gardenKind(g.id)
  if (!g || !kind) return refuse(prev, 'gone')
  if (!canHarvestBed(prev, g)) return refuse(prev, 'bedNotReady')
  const s = structuredClone(prev)
  const x = gardenAt(s, bed)!
  x.harvestDay = s.day + kind.yield.every
  s.coins += kind.yield.coins
  s.xp += 2
  count(s, 'gardenHarvest')
  return done(s, 'good', `bedHarvest:${kind.yield.what}:${kind.yield.coins}`)
}

export function removeGarden(prev: GameState, bed: number): Outcome {
  const g = gardenAt(prev, bed)
  if (!g) return refuse(prev, 'gone')
  const s = structuredClone(prev)
  s.garden = (s.garden ?? []).filter((x) => x.bed !== bed)
  if (!g.dead) s.compost += 1
  return done(s, 'info', g.dead ? 'bedCleared' : 'bedRemoved')
}

export function buyBed(prev: GameState): Outcome {
  if (levelOf(prev.xp) < GARDEN_LEVEL) return refuse(prev, `gardenLocked:${GARDEN_LEVEL}`)
  if (bedsOf(prev) >= BEDS_MAX) return refuse(prev, 'gone')
  const price = bedPrice(prev)
  if (prev.coins < price) return refuse(prev, 'noCoins')
  const s = structuredClone(prev)
  s.coins -= price
  s.beds = bedsOf(prev) + 1
  return done(s, 'good', 'bedBought')
}

/**
 * Один день саду (з nextDay). low — нічна температура надворі; rain — чи був дощ.
 * Ростуть лише в тепло; мерзнуть, коли ніч холодніша за їхню межу (з укриттям — на COVER_GAIN тепліше),
 * у мокрому ґрунті — на 3 °C раніше. Посухостійким полив потрібен лише в довгу посуху влітку.
 */
export function gardenDay(s: GameState, low: number, rain: boolean, calm: boolean) {
  const season = seasonOf(s.day)
  for (const g of s.garden ?? []) {
    const kind = gardenKind(g.id)
    if (!kind || g.dead) continue
    g.soil = rain ? 1 : Math.max(0, g.soil - (season === 'summer' ? 0.08 : season === 'winter' ? 0.01 : 0.04))
    let h = 0.6
    // Укриття ще й тримає землю сухою, а в мокрій рослина мерзне на 3 °C раніше
    const limit = g.covered ? kind.hardy - COVER_GAIN : kind.hardy + (g.soil > 0.45 ? 3 : 0)
    if (low < limit) h -= 1 + (limit - low) * 1.5
    if (g.soil < 0.02 && season === 'summer') h -= kind.water === 'medium' ? 1.5 : 0.3
    g.health = Math.min(100, Math.max(0, g.health + h))
    if (g.health <= 0) {
      if (calm) g.health = 4
      else {
        g.dead = true
        note(s, 'bad', `gardenDead:${g.id}:${low < limit ? 'cold' : 'dry'}`)
        continue
      }
    }
    if (g.stage === 'young' && season !== 'winter' && low > 0) {
      g.grow = Math.min(1, g.grow + (season === 'autumn' ? 0.5 : 1) / kind.days * (g.soil > 0.02 ? 1 : 0.5))
      if (g.grow >= 1) {
        g.stage = 'adult'
        g.harvestDay = s.day + Math.round(kind.yield.every / 2)
        s.xp += 4
        note(s, 'good', `gardenGrown:${g.id}`)
      }
    }
  }
  // Навесні агроволокно знімаємо: під ним рослина перегріється й загниє
  if (season === 'spring' && s.day % 90 === 0) for (const g of s.garden ?? []) if (g.covered) g.covered = false
}

/** Нічна температура сьогодні: середня сезону ± 3 °C, інколи похолодання ще на 7 °C */
export const nightLow = (s: GameState) => Math.round(OUTDOOR_LOW[seasonOf(s.day)] + (roll(s) - 0.5) * 6 - (roll(s) < 0.06 ? 7 : 0))

/**
 * Чи переживе зиму надворі (нічні морози в грі зазвичай −8…−2 °C, інколи похолодання до −15 °C): hardy — без укриття,
 * cover — лише під агроволокном і в сухому ґрунті, tender — не переживе й під укриттям (у природі морозів не знає).
 */
export const winterRisk = (k: GardenKind): 'hardy' | 'cover' | 'tender' => (k.hardy <= -9 ? 'hardy' : k.hardy - COVER_GAIN <= -9 ? 'cover' : 'tender')
