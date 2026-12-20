import { blooming } from './engine/actions'
import { LIGHT_BURN, LIGHT_GOOD, LIGHT_LOW } from './engine/biology'
import type { GameState, Plant } from './engine/types'
import type { PlantCondition } from './plantArtTypes'
import { T } from './texts'

/** Стан рослини в грі → як її намалювати */
export function conditionOf(s: GameState, p: Plant): PlantCondition {
  return {
    stage: p.stage,
    size: p.stage === 'adult' ? 0.65 + p.growth * 0.35 : p.growth,
    stretch: p.stretch,
    dry: Math.max(0, 1 - p.hydration / 0.5),
    soggy: Math.min(1, p.rot * 2),
    rot: Math.max(0, (p.rot - 0.2) / 0.8),
    burn: Math.min(1, p.burn * 1.6),
    stress: p.stress,
    bloom: blooming(s, p) || (!!p.pods && p.bloomUntil > s.day),
    pods: !!p.pods,
    // Білі плями борошнистої роси й пух сірої гнилі малюємо як інші дрібні позначки — є свій значок над рослиною
    pest: p.pest?.seen && p.pest.id !== 'mildew' && p.pest.id !== 'botrytis' ? p.pest.id : null,
    dead: p.dead,
  }
}

/** Стале число з id — щоб рослина щоразу малювалась однаково */
export const seedOf = (id: string) => [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) | 0, 7)

export const lightWord = (n: number) => T.lightWords[n < LIGHT_LOW * 0.75 ? 0 : n < LIGHT_LOW ? 1 : n < LIGHT_GOOD + 0.1 ? 2 : n < LIGHT_BURN ? 3 : 4]
export const soilWord = (n: number) => T.soilWords[n < 0.05 ? 0 : n < 0.25 ? 1 : n < 0.45 ? 2 : 3]
export const leavesWord = (n: number) => T.leavesWords[n < 0.35 ? 0 : n < 0.7 ? 1 : 2]
