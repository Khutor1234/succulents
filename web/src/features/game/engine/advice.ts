import { blooming, broodReady, canPollen, canSell, canTrim, ill, DEVICE_SHOP, fits, freeSlot, LAMP_PRICE, MAX_SHELVES, nextSize, podsReady, roomOf, shelfCount, shelfPrice, SOIL_RECIPE, SUPPLY_SHOP, thirsty, type Cure } from './actions'
import { LIGHT_LOW, PEST_INFO } from './biology'
import { canCross } from './genetics'
import { canHarvestBed } from './garden'
import { levelOf, lightAt } from './sim'
import { litresFor, waterLeft } from './water'
import type { DeviceId, GameState, PestId, Plant, SupplyId } from './types'

/**
 * Порадник: що з рослиною не так і чим саме зарадити — щоб від проблеми до розв'язання був один дотик.
 * Чого для цього бракує, перелічено в `need`: екран веде в крамницю просто до цього товару.
 */

/** Те, що можна купити під конкретну справу; `lamp:2` — лампа на полицю з цим номером (від нуля) */
export type BuyId = SupplyId | DeviceId | 'shelf' | 'grow' | `lamp:${number}`

export interface Fix {
  do: 'treat' | 'repot' | 'behead' | 'inspect' | 'lamp' | 'equip' | 'move'
  cure?: Cure
  item?: DeviceId
  /** Наскільки добре діє саме на цю біду, 0…1 */
  power?: number
  need: BuyId[]
  /** З якого рівня продається те, чого бракує (гравець ще не доріс) */
  locked?: number
}
export type ProblemId = PestId | 'rot' | 'stretch' | 'burn' | 'weak'
export interface Problem {
  id: ProblemId
  fixes: Fix[]
}

const isSupply = (id: BuyId): id is SupplyId => id in SUPPLY_SHOP
const isDevice = (id: BuyId): id is DeviceId => id in DEVICE_SHOP
export const lampShelf = (id: BuyId) => (id.startsWith('lamp:') ? Number(id.slice(5)) : null)

export function priceOf(s: GameState, id: BuyId): number {
  if (isSupply(id)) return SUPPLY_SHOP[id].price
  if (isDevice(id)) return DEVICE_SHOP[id].price
  if (id === 'shelf') return shelfPrice(s)
  if (id === 'grow') return nextSize(s)?.price ?? 0
  const lamp = s.shelves[lampShelf(id)!]?.lamp ?? 2
  return lamp < 2 ? LAMP_PRICE[lamp + 1] : 0
}
/** Бракує місця: полиця, а якщо й для неї нема де — спершу більша теплиця */
export const placeWants = (s: GameState): BuyId[] => (owned(s, 'shelf') || shelfCount(s) < roomOf(s) ? ['shelf'] : ['grow', 'shelf'])
const levelFor = (s: GameState, id: BuyId) => (id === 'grow' ? (nextSize(s)?.level ?? 1) : isSupply(id) ? SUPPLY_SHOP[id].level : isDevice(id) ? DEVICE_SHOP[id].level : 1)
/** Чи цього вже не бракує (лампа — чи стало світла) */
export function owned(s: GameState, id: BuyId): boolean {
  if (isSupply(id)) return (s.supplies[id] ?? 0) > 0
  if (isDevice(id)) return s.devices.includes(id)
  if (id === 'grow') return shelfCount(s) < roomOf(s) || !nextSize(s)
  if (id === 'shelf') return !!freeSlot(s) || shelfCount(s) >= MAX_SHELVES
  return (s.shelves[lampShelf(id)!]?.lamp ?? 2) > 0
}

function fix(s: GameState, f: Omit<Fix, 'need' | 'locked'>, wants: BuyId[] = []): Fix {
  const need = wants.filter((x) => !owned(s, x))
  const level = Math.max(1, ...need.map((x) => levelFor(s, x)))
  return { ...f, need, ...(level > levelOf(s.xp) && { locked: level }) }
}
const repot = (s: GameState, power?: number) => fix(s, { do: 'repot', power }, SOIL_RECIPE.mix)
/** Зріз — лише чистим ножем: брудний заносить гниль */
const behead = (s: GameState) => fix(s, { do: 'behead' }, [...placeWants(s), ...(s.knifeClean || s.devices.includes('stand') ? [] : (['alcohol'] as const))])
const canBehead = (p: Plant) => p.stage === 'adult' || (p.stage === 'young' && p.growth >= 0.5)

export function problems(s: GameState, p: Plant): Problem[] {
  if (p.dead) return []
  const list: Problem[] = []
  const grown = p.stage === 'young' || p.stage === 'adult'
  if (p.pest?.seen) {
    const { id } = p.pest
    const fixes = Object.entries(PEST_INFO[id].cure).map(([how, power]) =>
      how === 'repot' ? repot(s, power) : fix(s, { do: 'treat', cure: how as Cure, power }, how === 'rinse' || how === 'pickOff' ? [] : [how as SupplyId]),
    )
    // Найдієвіше — першим; те, що вже є вдома, трохи вище, недоступне за рівнем — у кінець
    const rank = (f: Fix) => (f.power ?? 0) + (f.need.length ? 0 : 0.25) - (f.locked ? 2 : 0)
    fixes.sort((a, b) => rank(b) - rank(a))
    if ((id === 'mildew' || id === 'botrytis' || id === 'whitefly') && !s.devices.includes('fan')) fixes.push(fix(s, { do: 'equip', item: 'fan' }, ['fan']))
    list.push({ id, fixes })
  }
  if (p.rot > 0.12 && grown) {
    const fixes = canBehead(p) ? [behead(s)] : []
    list.push({ id: 'rot', fixes: p.rot < 0.45 ? [repot(s), ...fixes] : fixes.length ? fixes : [repot(s)] })
  }
  if (p.stretch > 0.2) {
    const fixes: Fix[] = []
    if (lightAt(s, p.shelf) < LIGHT_LOW && s.shelves[p.shelf].lamp === 0) fixes.push(fix(s, { do: 'lamp' }, [`lamp:${p.shelf}`]))
    if (canBehead(p)) fixes.push(behead(s))
    list.push({ id: 'stretch', fixes })
  }
  if (p.burn > 0.1) list.push({ id: 'burn', fixes: [...(s.devices.includes('shade') ? [] : [fix(s, { do: 'equip', item: 'shade' }, ['shade'])]), fix(s, { do: 'move' })] })
  // Слабшає, а причини не видно: або дрібнота, яку бачить лише лупа, або хтось у ґрунті
  if (!list.length && grown && p.health < 55 && p.hydration > 0.35) list.push({ id: 'weak', fixes: [fix(s, { do: 'inspect' }, ['loupe']), repot(s)] })
  return list
}

/** Одна справа для гравця; найважливіші — першими */
export type Task =
  | { kind: 'problem'; plant: Plant; problem: Problem }
  | { kind: 'seedlings' | 'harvest' | 'order' | 'discard' | 'pollen'; plant: Plant }
  | { kind: 'water' | 'trim'; count: number }
  | { kind: 'sow' | 'cross' | 'sell' | 'buy' | 'grow' | 'well' | 'garden' }

export function tasks(s: GameState): Task[] {
  const list: Task[] = []
  const each = (kind: 'seedlings' | 'harvest' | 'order' | 'discard' | 'pollen', test: (p: Plant) => boolean) => s.plants.filter(test).forEach((plant) => list.push({ kind, plant }))
  const sick = s.plants.flatMap((plant) => problems(s, plant).map((problem) => ({ kind: 'problem' as const, plant, problem })))
  // Витягнута чи обпечена не загине — нагадуємо, лише поки цьому можна зарадити просто зараз
  const urgent = (x: (typeof sick)[number]) => x.problem.id !== 'stretch' && x.problem.id !== 'burn'
  list.push(...sick.filter(urgent))
  const dry = s.plants.filter((p) => thirsty(s, p)).length
  // Води в бочці не вистачить навіть на одну — спершу до криниці
  if (dry) list.push(waterLeft(s) < Math.min(...s.plants.filter((p) => thirsty(s, p)).map(litresFor)) ? { kind: 'well' } : { kind: 'water', count: dry })
  each('seedlings', broodReady)
  each('harvest', (p) => podsReady(s, p))
  for (const o of s.orders) {
    const plant = s.plants.find((p) => fits(s, p).includes(o))
    if (plant && !list.some((t) => t.kind === 'order' && t.plant === plant)) list.push({ kind: 'order', plant })
  }
  each('discard', (p) => !!p.dead)
  if (s.seeds.length) list.push({ kind: 'sow' })
  list.push(...sick.filter((x) => x.problem.id === 'stretch' && x.problem.fixes[0]?.do === 'lamp'))
  const flowers = s.plants.filter((p) => blooming(s, p))
  if (s.devices.includes('brush') && flowers.some((a) => flowers.some((b) => a !== b && canCross(a.breed, b.breed)))) list.push({ kind: 'cross' })
  if (s.devices.includes('brush')) each('pollen', (p) => canPollen(s, p))
  if ((s.garden ?? []).some((g) => canHarvestBed(s, g))) list.push({ kind: 'garden' })
  const dusty = s.plants.filter((p) => canTrim(s, p)).length
  if (dusty) list.push({ kind: 'trim', count: dusty })
  if (list.length) return list
  const cheapest = Math.min(...s.lots.filter((l) => !l.sold).map((l) => l.price), Infinity)
  if (freeSlot(s) && s.coins >= cheapest) return [{ kind: 'buy' }]
  if (s.plants.filter((p) => canSell(p) && !ill(p)).length > 2) return [{ kind: 'sell' }]
  return [{ kind: 'grow' }]
}
