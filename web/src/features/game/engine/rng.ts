import type { GameState } from './types'

/** Випадкове число 0…1; зерно лежить у стані, тож перезавантаженням сторінки долю не переграти */
export function roll(s: Pick<GameState, 'rng'>): number {
  s.rng = (s.rng + 0x6d2b79f5) | 0
  let t = s.rng
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const pick = <T>(s: Pick<GameState, 'rng'>, list: readonly T[]): T => list[Math.floor(roll(s) * list.length)]
export const chance = (s: Pick<GameState, 'rng'>, p: number) => roll(s) < p
export const clamp = (n: number, min = 0, max = 1) => Math.min(max, Math.max(min, n))
