import { colourOf } from './colour'
import { SPORT_VALUE } from './mutation'
import { shopPlant } from './plants'
import type { Breed, GameState, Plant, Wish } from './types'

/** Скільки коштує здорова доросла рослина: магазинна — від справжньої ціни, виведена — від особливостей */
export function baseValue(b: Breed): number {
  const shop = shopPlant(b.shopId)
  if (shop) return Math.round(Math.max(shop.price, 60) ** 0.65 * 0.9)
  // Мутант рослини з магазину: від ціни тієї рослини, у рази дорожче (mutation.ts)
  const source = shopPlant(b.from)
  if (source && b.sport) return Math.round(Math.max(source.price, 60) ** 0.65 * 0.9 * SPORT_VALUE[b.sport])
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
    case 'sport':
      return b.sport === w.value || (w.value === 'cristata' && l.crest) || (w.value === 'monstrose' && !!l.monstrose) || (w.value === 'variegata' && l.variegation !== 'none')
  }
}

/** З чого складається ціна: кожна частина — скільки монет вона додала (+) чи забрала (−) */
export type QuoteKey =
  | 'base' | 'sport' | 'stage' | 'size' | 'health' | 'stretch' | 'burn' | 'rot' | 'colour' | 'pest' | 'bloom' | 'trend' | 'demand'
export interface SaleQuote {
  price: number
  parts: { key: QuoteKey; amount: number }[]
}

/**
 * Ціна саме цієї рослини зараз і чому така: від ціни в магазині (чи особливостей виведеної), далі стадія й розмір,
 * здоров'я, вигляд (витягнута, опік, гниль, яскраве забарвлення), цвітіння, попит тижня й попит дня.
 */
export function saleQuote(s: GameState, p: Plant): SaleQuote {
  if (p.dead) return { price: 0, parts: [] }
  const parts: { key: QuoteKey; amount: number }[] = []
  const full = baseValue(p.breed)
  const sport = p.breed.sport && !p.breed.shopId && shopPlant(p.breed.from) ? SPORT_VALUE[p.breed.sport] : 1
  let v = full / sport
  parts.push({ key: 'base', amount: v })
  const times = (key: QuoteKey, k: number) => {
    if (Math.abs(k - 1) < 1e-6) return
    parts.push({ key, amount: v * k - v })
    v *= k
  }
  times('sport', sport)
  times('stage', STAGE_VALUE[p.stage])
  if (p.stage === 'adult') times('size', 0.85 + p.growth * 0.5)
  times('health', 0.25 + 0.75 * (p.health / 100))
  times('stretch', 1 - p.stretch * 0.6)
  times('burn', 1 - p.burn * 0.4)
  times('rot', 1 - p.rot * 0.8)
  times('colour', 1 + p.stress * 0.35)
  if (p.pest?.seen) times('pest', 0.4)
  if (p.bloomUntil > s.day) times('bloom', 1.15)
  if (matches(p.breed, s.trend, p.stress)) times('trend', 1.5)
  const demand = demandBonus(s, p)
  if (demand) times('demand', 1 + demand)
  const price = Math.max(1, Math.round(v))
  // Округлюємо частини так, щоб їхня сума точно дорівнювала ціні
  const rounded = parts.map((x) => ({ key: x.key, amount: Math.round(x.amount) })).filter((x, i) => x.amount !== 0 || i === 0)
  const sum = rounded.reduce((a, x) => a + x.amount, 0)
  if (rounded.length) rounded[rounded.length - 1].amount += price - sum
  return { price, parts: rounded }
}
/** Надбавка попиту дня для цієї рослини (найбільша з підхожих), 0 — не шукають */
export const demandBonus = (s: GameState, p: Plant) =>
  Math.max(0, ...(s.demand?.day === s.day ? s.demand.wants : []).filter((w) => matches(p.breed, w.wish, p.stress)).map((w) => w.bonus))

/** Ціна саме цієї рослини зараз (докладно — saleQuote) */
export const sellPrice = (s: GameState, p: Plant): number => saleQuote(s, p).price
