import { shopPlant } from './plants'
import { roll } from './rng'
import type { Breed, GameState } from './types'
import { baseValue } from './value'

/**
 * Рідкісність — від справжньої ціни рослини в магазині (прохання власниці 20.12.2026).
 * Виведена в грі ціни не має — для неї береться ціна гри, перерахована за тією самою шкалою.
 */
export const RARITIES = ['common', 'uncommon', 'rare', 'epic', 'legendary'] as const
export type Rarity = (typeof RARITIES)[number]

/** Від якої ціни в гривнях починається */
export const RARITY_FROM: Record<Rarity, number> = { common: 0, uncommon: 250, rare: 500, epic: 1000, legendary: 2000 }
/** Очки в рейтинг за рослину в альбомі чи виведений сорт */
export const RARITY_POINTS: Record<Rarity, number> = { common: 2, uncommon: 5, rare: 12, epic: 30, legendary: 80 }
/** Скільки пилку просять за рослину на обмін */
export const RARITY_POLLEN: Record<Rarity, number> = { common: 2, uncommon: 4, rare: 8, epic: 16, legendary: 32 }

export const rarityOfPrice = (price: number): Rarity => RARITIES.findLast((r) => price >= RARITY_FROM[r])!
export const rarityOf = (b: Breed): Rarity => rarityOfPrice(shopPlant(b.shopId)?.price ?? (baseValue(b) / 0.9) ** (1 / 0.65))
export const rank = (r: Rarity) => RARITIES.indexOf(r)

/** Шанси рослин тижня залежать від рівня: що вищий, то частіше трапляється рідкісне. Показуємо їх гравцю. */
export function lotOdds(level: number): Record<Rarity, number> {
  const w = { common: 60, uncommon: 20 + level * 4, rare: Math.max(0, level - 1) * 5, epic: Math.max(0, level - 3) * 3, legendary: Math.max(0, level - 5) * 1.2 }
  const all = Object.values(w).reduce((a, b) => a + b, 0)
  return Object.fromEntries(RARITIES.map((r) => [r, w[r] / all])) as Record<Rarity, number>
}
export function rollRarity(s: Pick<GameState, 'rng'>, odds: Record<Rarity, number>): Rarity {
  let r = roll(s)
  return RARITIES.find((x) => (r -= odds[x]) < 0) ?? 'common'
}
