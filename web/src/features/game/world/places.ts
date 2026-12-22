import { blooming, broodReady, podsReady, roomOf, shelfPrice, thirsty } from '../engine/actions'
import { shopPlant } from '../engine/plants'
import { levelOf, seasonOf, SLOTS } from '../engine/sim'
import type { GameState, Plant } from '../engine/types'
import { careAt, greenhouseScene, slotAt } from '../art/greenhouse'
import type { Ctx } from '../art/ink'
import { paintKeeper } from '../art/people'
import { auraBack, auraFront } from '../art/aura'
import { plantSprite } from '../art/plant'
import { rarityOf, type Rarity } from '../engine/rarity'
import type { Prop, Scene, Spot } from '../art/scene'
import { shopScene } from '../art/shop'
import { yardScene } from '../art/yard'
import { libraryScene } from '../art/library'
import { labScene } from '../art/lab'
import { expoScene } from '../art/expo'
import type { GreenhouseLook } from '../art/greenhouseLook'
import { currentLook } from '../engine/decor'
import { bedsOf, GARDEN_LEVEL } from '../engine/garden'
import { capacityOf, waterLeft } from '../engine/water'

/** Сад на подвір'ї: грядки з'являються з рівня GARDEN_LEVEL */
export const gardenOf = (s: GameState) =>
  levelOf(s.xp) < GARDEN_LEVEL
    ? { beds: 0, garden: [] }
    : { beds: bedsOf(s), garden: (s.garden ?? []).map((g) => ({ bed: g.bed, id: g.id, stage: g.stage, frost: !!g.covered, dead: !!g.dead })) }
import { conditionOf, seedOf } from '../view'
import type { MarkKind } from './marks'
import type { Mark, Things } from './stage'

/** Стан гри → місця, якими ходить героїня, і рослини в них */
export type Place = 'greenhouse' | 'yard' | 'shop' | 'library' | 'lab' | 'expo'
/** З якого рівня відкриваються будівлі на подвір'ї (так само на карті, MiniMap.tsx) */
export const OPENS: Partial<Record<Place, number>> = { library: 2, lab: 6, expo: 9 }
const shut = (s: GameState) => (['lab', 'expo'] as const).filter((p) => levelOf(s.xp) < OPENS[p]!)

/** Розмір рослини в теплиці: дно горщика — в (0, 0) */
const PLANT = { w: 96, h: 112 }

/** Де в рослини край горщика: нижче — горщик стоїть, вище — рослина хитається */
const RIM = -PLANT.h + 5 + 96 * (PLANT.h / 140)

/**
 * Жива рослина: ледь дихає й хитається (кожна у свому ритмі), рідкісні — з аурою.
 * Горщик стоїть на місці; хитається лише те, що над ним.
 */
function livePlant(c: Ctx, img: HTMLCanvasElement, time: number, seed: number, rarity: Rarity | null, scale: number) {
  const x = (-PLANT.w / 2) * scale
  const y = (-PLANT.h + 5) * scale
  const w = PLANT.w * scale
  const h = PLANT.h * scale
  const rim = RIM * scale
  const phase = (seed % 100) / 16
  if (rarity) auraBack(c, rarity, time, seed, scale)
  // Нижня частина — як є
  c.save()
  c.beginPath()
  c.rect(x - 20, rim, w + 40, h)
  c.clip()
  c.drawImage(img, x, y, w, h)
  c.restore()
  // Верхня — нахил від краю горщика й легкий вдих
  const lean = Math.sin(time * 0.9 + phase) * 0.035 + Math.sin(time * 2.3 + phase * 2) * 0.008
  const breath = 1 + Math.sin(time * 1.4 + phase) * 0.012
  c.save()
  c.beginPath()
  c.rect(x - 40, y - 40, w + 80, rim - y + 40)
  c.clip()
  c.translate(0, rim)
  c.transform(1, 0, -lean, breath, 0, 0)
  c.translate(0, -rim)
  c.drawImage(img, x, y, w, h)
  c.restore()
  if (rarity) auraFront(c, rarity, time, seed, scale)
}

/** scale — у руках рослина трохи менша, щоб не закривала обличчя */
export function plantPainter(s: GameState, p: Plant, scale = 1) {
  const o = { condition: conditionOf(s, p), seed: seedOf(p.id), pot: p.pot }
  // Аура — лише в здорової дорослої чи молодої рослини: у листка й паростка її не видно
  const rarity = p.dead || p.stage === 'leaf' || p.stage === 'seedling' ? null : rarityOf(p.breed)
  const seed = Math.abs(o.seed)
  return (c: Ctx, time = 0) => (p.dead ? c.drawImage(plantSprite(p.breed.look, o, 220), (-PLANT.w / 2) * scale, (-PLANT.h + 5) * scale, PLANT.w * scale, PLANT.h * scale) : livePlant(c, plantSprite(p.breed.look, o, 220), time, seed, rarity, scale))
}

/** Найважливіше, що зараз із рослиною */
export function markOf(s: GameState, p: Plant): MarkKind | null {
  if (p.dead) return 'dead'
  if (p.pest?.seen) return `pest:${p.pest.id}`
  if (broodReady(p)) return 'gift'
  if (podsReady(s, p)) return 'seed'
  if (thirsty(s, p)) return 'drop'
  return blooming(s, p) ? 'flower' : null
}

export function sceneOf(place: Place, s: GameState, night: boolean): Scene {
  const look = { season: seasonOf(s.day), night }
  const frame = currentLook(s) as GreenhouseLook
  if (place === 'greenhouse') return greenhouseScene({ ...look, shelves: s.shelves, devices: s.devices, size: s.size, decor: s.decor, look: frame, water: waterLeft(s) / capacityOf(s) }, roomOf(s))
  if (place === 'yard') return yardScene({ ...look, level: levelOf(s.xp), size: s.size, decor: s.decor, look: frame, ...gardenOf(s), locked: shut(s) })
  if (place === 'library') return libraryScene({ ...look, decor: s.decor })
  if (place === 'lab') return labScene({ ...look, decor: s.decor })
  if (place === 'expo') return expoScene({ ...look, decor: s.decor })
  const plants = s.lots.map((l) => {
    const p = shopPlant(l.shopId)
    if (!p || l.sold) return null
    const o = { condition: {}, seed: seedOf(p.id), pot: 'terracotta' as const }
    const rarity = rarityOf({ shopId: p.id } as never)
    return (c: Ctx, time = 0) => livePlant(c, plantSprite(p.look, o, 220), time, Math.abs(o.seed), rarity, 1)
  })
  return shopScene({ ...look, plants, keeper: paintKeeper, orders: s.orders.length, shelf: shelfPrice(s), decor: s.decor })
}
/** Від чого залежить вигляд місця: змінилось щось інше — сцену не перемальовуємо */
export const sceneKey = (place: Place, s: GameState, night: boolean) =>
  JSON.stringify([
    place, night, seasonOf(s.day),
    s.decor,
    s.look,
    place === 'greenhouse' ? [s.shelves, s.devices, s.size, Math.round((waterLeft(s) / capacityOf(s)) * 20)] : place === 'yard' ? [levelOf(s.xp), s.size, gardenOf(s)] : place === 'library' || place === 'lab' || place === 'expo' ? [] : [s.lots.map((l) => [l.shopId, l.sold]), s.orders.length, s.shelves.length],
  ])

export const plantSpot = (p: Plant): Spot => {
  const at = slotAt(p.shelf, p.slot)
  return { id: p.id, label: p.breed.name, area: [at.x - 48, at.y - 102, 96, 112], stand: careAt(p.shelf, p.slot) }
}

/** Рослини на столах; `hidden` — ті, що зараз у руках або ще їдуть із крамниці */
export function thingsOf(s: GameState, hidden: ReadonlySet<string>, selected: string | null, moving: boolean): Things {
  const props: Prop[] = []
  const spots: Spot[] = []
  const marks: Mark[] = []
  let chosen: Things['selected']
  for (const p of s.plants) {
    if (hidden.has(p.id)) continue
    const at = slotAt(p.shelf, p.slot)
    const spot = plantSpot(p)
    const paint = plantPainter(s, p)
    props.push({
      base: at.base + p.slot * 0.01,
      bounds: [at.x - 64, at.y - 132, 128, 146],
      paint: (c, time) => {
        c.translate(at.x, at.y)
        paint(c, time)
      },
    })
    spots.push(spot)
    const kind = markOf(s, p)
    if (kind) marks.push({ kind, x: at.x + 30, y: at.y - 104 })
    if (p.id === selected) chosen = spot.area
  }
  const targets = moving
    ? s.shelves.flatMap((_, shelf) =>
        Array.from({ length: SLOTS }, (__, slot) => ({ shelf, slot }))
          .filter((t) => !s.plants.some((p) => !hidden.has(p.id) && p.shelf === t.shelf && p.slot === t.slot))
          .map((t) => {
            const at = slotAt(t.shelf, t.slot)
            spots.push({ id: `slot:${t.shelf}:${t.slot}`, label: 'Поставити сюди', area: [at.x - 48, at.y - 92, 96, 100], stand: careAt(t.shelf, t.slot) })
            return [at.x - 44, at.y - 84, 88, 92] as const
          }),
      )
    : []
  return { props, spots, marks, targets, selected: chosen }
}
