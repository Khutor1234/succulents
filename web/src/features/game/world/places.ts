import { blooming, broodReady, podsReady, roomOf, shelfPrice, thirsty } from '../engine/actions'
import { shopPlant } from '../engine/plants'
import { levelOf, seasonOf, SLOTS } from '../engine/sim'
import type { GameState, Plant } from '../engine/types'
import { careAt, greenhouseScene, slotAt } from '../art/greenhouse'
import type { Ctx } from '../art/ink'
import { paintKeeper } from '../art/people'
import { plantSprite } from '../art/plant'
import type { Prop, Scene, Spot } from '../art/scene'
import { shopScene } from '../art/shop'
import { yardScene } from '../art/yard'
import { conditionOf, seedOf } from '../view'
import type { MarkKind } from './marks'
import type { Mark, Things } from './stage'

/** Стан гри → місця, якими ходить героїня, і рослини в них */
export type Place = 'greenhouse' | 'yard' | 'shop'

/** Розмір рослини в теплиці: дно горщика — в (0, 0) */
const PLANT = { w: 96, h: 112 }

/** scale — у руках рослина трохи менша, щоб не закривала обличчя */
export function plantPainter(s: GameState, p: Plant, scale = 1) {
  const o = { condition: conditionOf(s, p), seed: seedOf(p.id), pot: p.pot }
  return (c: Ctx) => c.drawImage(plantSprite(p.breed.look, o, 220), (-PLANT.w / 2) * scale, (-PLANT.h + 5) * scale, PLANT.w * scale, PLANT.h * scale)
}

/** Найважливіше, що зараз із рослиною */
export function markOf(s: GameState, p: Plant): MarkKind | null {
  if (p.dead) return 'dead'
  if (p.pest?.seen) return 'bug'
  if (broodReady(p)) return 'gift'
  if (podsReady(s, p)) return 'seed'
  if (thirsty(s, p)) return 'drop'
  return blooming(s, p) ? 'flower' : null
}

export function sceneOf(place: Place, s: GameState, night: boolean): Scene {
  const look = { season: seasonOf(s.day), night }
  if (place === 'greenhouse') return greenhouseScene({ ...look, shelves: s.shelves, devices: s.devices, size: s.size }, roomOf(s))
  if (place === 'yard') return yardScene({ ...look, level: levelOf(s.xp), size: s.size })
  const plants = s.lots.map((l) => {
    const p = shopPlant(l.shopId)
    if (!p || l.sold) return null
    const o = { condition: {}, seed: seedOf(p.id), pot: 'terracotta' as const }
    return (c: Ctx) => c.drawImage(plantSprite(p.look, o, 220), -PLANT.w / 2, -PLANT.h + 5, PLANT.w, PLANT.h)
  })
  return shopScene({ ...look, plants, keeper: paintKeeper, orders: s.orders.length, shelf: shelfPrice(s) })
}
/** Від чого залежить вигляд місця: змінилось щось інше — сцену не перемальовуємо */
export const sceneKey = (place: Place, s: GameState, night: boolean) =>
  JSON.stringify([
    place, night, seasonOf(s.day),
    place === 'greenhouse' ? [s.shelves, s.devices, s.size] : place === 'yard' ? [levelOf(s.xp), s.size] : [s.lots.map((l) => [l.shopId, l.sold]), s.orders.length, s.shelves.length],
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
      bounds: [at.x - 50, at.y - 112, 100, 124],
      paint: (c) => {
        c.translate(at.x, at.y)
        paint(c)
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
