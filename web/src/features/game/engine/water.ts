import { WET } from './biology'
import type { GameState, Plant, Stage } from './types'

/**
 * Вода: бочка під ринвою теплиці. Дощ сам доливає її (sim.ts), а коли бракує — садівниця носить воду з криниці
 * (drawWater в actions.ts). Полив витрачає воду: що більша рослина й сухіший ґрунт, то більше.
 * Дощова вода для сукулентів найкраща — без вапна, тож на листі й горщиках немає білого нальоту.
 */

/** Рівні бочки: скільки вміщає, скільки води за одну ходку до криниці, ціна й з якого рівня гравця */
export const BARRELS = [
  { level: 1, capacity: 20, trip: 10, price: 0, from: 1 },
  { level: 2, capacity: 40, trip: 20, price: 90, from: 2 },
  { level: 3, capacity: 80, trip: 40, price: 220, from: 4 },
  { level: 4, capacity: 150, trip: 150, price: 520, from: 6 },
] as const
export const barrelOf = (s: GameState) => BARRELS[Math.min(BARRELS.length, Math.max(1, s.barrel ?? 1)) - 1]
export const capacityOf = (s: GameState) => barrelOf(s).capacity
export const nextBarrel = (s: GameState) => BARRELS.find((b) => b.level === (s.barrel ?? 1) + 1)
export const waterLeft = (s: GameState) => s.water ?? capacityOf(s)

/** Скільки літрів іде на повний полив (горщик у кожної стадії свій) */
const STAGE_LITRES: Record<Stage, number> = { leaf: 0.1, seedling: 0.3, cutting: 0.2, young: 0.5, adult: 1 }
/** Скільки води треба цій рослині зараз: долити ґрунт до повного, щонайменше 0,1 л */
export const litresFor = (p: Plant) => Math.max(0.1, Math.round(STAGE_LITRES[p.stage] * (1 - p.soil) * 10) / 10)
/** Змити шкідників струменем — пів літра */
export const RINSE_LITRES = 0.5

/** Узяти воду з бочки; false — не вистачає (нічого не взято) */
export function takeWater(s: GameState, litres: number): boolean {
  const have = waterLeft(s)
  if (have + 1e-9 < litres) return false
  s.water = Math.max(0, Math.round((have - litres) * 10) / 10)
  return true
}
export function addWater(s: GameState, litres: number): number {
  const have = waterLeft(s)
  const put = Math.max(0, Math.min(capacityOf(s) - have, litres))
  s.water = Math.round((have + put) * 10) / 10
  return put
}

/**
 * Стан ґрунту словами (для екрана): dry — сухий, damp — ледь вологий, moist — вологий, wet — мокрий,
 * soggy — мокрий уже кілька днів (корені задихаються, починається гниль).
 */
export type SoilState = 'dry' | 'damp' | 'moist' | 'wet' | 'soggy'
export const soilState = (p: Plant): SoilState =>
  p.soil > WET ? (p.soggyDays >= 4 ? 'soggy' : 'wet') : p.soil > 0.2 ? 'moist' : p.soil >= 0.05 ? 'damp' : 'dry'
