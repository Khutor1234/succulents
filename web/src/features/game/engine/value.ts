import { colourOf } from './colour'
import { shopPlant } from './plants'
import type { Breed, GameState, Plant, Wish } from './types'

/** Скільки коштує здорова доросла рослина: магазинна — від справжньої ціни, виведена — від особливостей */
export function baseValue(b: Breed): number {
  const shop = shopPlant(b.shopId)
  if (shop) return Math.round(Math.sqrt(Math.max(shop.price, 60)) * 2)
  const l = b.look
  let v = 16 + l.farina * 3 + l.ruffle * 5 + l.bumps * 7 + l.edgeWidth * 3 + l.density * 3 + l.fuzz * 4
  if (l.crest) v += 24
  if (l.monstrose) v += 14
  if (b.parents) v += 8
  if (l.variegation !== 'none') v = v * 1.9 + 14
  return Math.round(v)
}

const STAGE_VALUE = { leaf: 0.08, seedling: 0.2, cutting: 0.4, young: 0.55, adult: 1 } as const

/** Чи відповідає рослина побажанню */
export function matches(b: Breed, w: Wish, stress = 0): boolean {
  const l = b.look
  switch (w.kind) {
    case 'genus':
      return b.genus === w.value
    case 'leaf':
      return l.leaf === w.value
    case 'colour':
      return colourOf(l.color) === w.value
    case 'edge':
      return l.edgeWidth >= 2
    case 'farina':
      return l.farina >= 2
    case 'ruffle':
      return l.ruffle >= 2
    case 'bumps':
      return l.bumps >= 1
    case 'fuzz':
      return l.fuzz >= 1
    case 'variegated':
      return l.variegation !== 'none'
    case 'own':
      return !!b.parents
    case 'stress':
      return stress >= 0.5
  }
}

/** Ціна саме цієї рослини зараз: стан, розмір, забарвлення, попит тижня */
export function sellPrice(s: GameState, p: Plant): number {
  if (p.dead) return 0
  let v = baseValue(p.breed) * STAGE_VALUE[p.stage]
  if (p.stage === 'adult') v *= 0.85 + p.growth * 0.5
  v *= 0.25 + 0.75 * (p.health / 100)
  v *= (1 - p.stretch * 0.6) * (1 - p.burn * 0.4) * (1 - p.rot * 0.8) * (1 + p.stress * 0.35)
  if (p.pest?.seen) v *= 0.4
  if (p.bloomUntil > s.day) v *= 1.15
  if (matches(p.breed, s.trend, p.stress)) v *= 1.5
  return Math.max(1, Math.round(v))
}
