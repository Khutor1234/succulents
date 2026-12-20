import { SHOP_PLANTS } from './plants'
import { RARITIES, rarityOfPrice, type Rarity } from './rarity'
import type { GameState } from './types'

/**
 * Рослини магазину відкриваються поступово, з рівнем садівниці: спершу звичайні, далі дедалі рідкісніші.
 * Відкриту привозять у крамницю; у коробці-сюрпризі інколи трапляється й ще не відкрита.
 */

/** Від якого й до якого рівня відкривається кожна рідкісність */
const SPAN: Record<Rarity, readonly [number, number]> = { common: [1, 4], uncommon: [1, 6], rare: [2, 8], epic: [4, 9], legendary: [6, 10] }
export const LAST_UNLOCK = 10

const LEVELS = new Map<string, number>()
for (const r of RARITIES) {
  const [from, to] = SPAN[r]
  const list = SHOP_PLANTS.filter((p) => rarityOfPrice(p.price) === r).sort((a, b) => a.price - b.price || (a.id < b.id ? -1 : 1))
  list.forEach((p, i) => LEVELS.set(p.id, from + Math.floor((i / list.length) * (to - from + 1))))
}

export const unlockLevel = (id: string) => LEVELS.get(id) ?? 1
export const opensAt = (level: number) => SHOP_PLANTS.filter((p) => unlockLevel(p.id) === level).sort((a, b) => b.price - a.price)
/** Відкрита за рівнем — або вже жила в теплиці */
export const isOpen = (s: Pick<GameState, 'album'>, level: number, id: string) => unlockLevel(id) <= level || s.album.includes(id)
