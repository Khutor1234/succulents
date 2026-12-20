import type { Degree, PlantLook } from '../look'
import { shopPlant, shopPlantByName } from './plants'
import { chance, clamp, pick, roll } from './rng'
import type { Breed, GameState, Genome } from './types'
import { COLD_VARIEGATED, GENUS_GROUP, SEED_ODDS } from './biology'

type Rng = Pick<GameState, 'rng'>
const DEGREES = ['edgeWidth', 'density', 'farina', 'fuzz', 'ruffle', 'bumps', 'tip'] as const
const COLORS = ['color', 'edge', 'stress', 'variegationColor', 'flower'] as const

const toRgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const toHex = (rgb: number[]) => '#' + rgb.map((n) => Math.round(clamp(n, 0, 255)).toString(16).padStart(2, '0')).join('')
/** Суміш двох кольорів; t — частка другого */
export const mix = (a: string, b: string, t = 0.5) => {
  const [x, y] = [toRgb(a), toRgb(b)]
  return toHex(x.map((n, i) => Math.sqrt(n * n * (1 - t) + y[i] * y[i] * t)))
}
const jitter = (s: Rng, hex: string, by: number) => toHex(toRgb(hex).map((n) => n + (roll(s) - 0.5) * 2 * by))
const step = (n: number) => Math.round(clamp(n, 0, 3)) as Degree

/**
 * Набори ознак рослини. У виведеної — свої; у гібрида з магазину — від його справжніх батьків, якщо вони відомі;
 * у природного виду обидва набори однакові, тож його сіянці схожі на нього.
 */
export function genomeOf(s: Rng, breed: Breed): Genome {
  if (breed.genome) return breed.genome
  const shop = shopPlant(breed.shopId)
  if (shop?.origin !== 'hybrid') return [breed.look, breed.look]
  const parents = shop.parents.map((n) => shopPlantByName(n)?.look)
  if (parents[0] && parents[1]) return [parents[0], parents[1]]
  // Батьки невідомі: гібрид усе одно «розщеплюється», тож набори трохи різні
  const vary = (): PlantLook => {
    const look = { ...breed.look }
    for (const k of DEGREES) if (chance(s, 0.35)) look[k] = step(look[k] + (chance(s, 0.5) ? 1 : -1))
    for (const k of ['color', 'edge', 'stress'] as const) look[k] = jitter(s, look[k], 22)
    return look
  }
  return [vary(), vary()]
}

/** Статева клітина: кожна ознака — випадково від одного з двох наборів */
function gamete(s: Rng, [a, b]: Genome): PlantLook {
  const out = { ...a } as Record<string, unknown>
  for (const k of Object.keys(a) as (keyof PlantLook)[]) if (chance(s, 0.5)) out[k] = b[k]
  return out as unknown as PlantLook
}

/** Як виглядає рослина з двома наборами: розміри й кольори — посередині між батьками, форма — одного з них */
function express(s: Rng, [a, b]: Genome): PlantLook {
  const look = { ...(chance(s, 0.5) ? a : b) }
  for (const k of DEGREES) look[k] = step((a[k] + b[k]) / 2 + (roll(s) - 0.5) * 0.98)
  for (const k of COLORS) look[k] = jitter(s, mix(a[k], b[k], 0.35 + roll(s) * 0.3), 8)
  look.clumping = a.clumping || b.clumping
  if (look.edgeWidth === 0 && Math.max(a.edgeWidth, b.edgeWidth) >= 2) look.edgeWidth = 1
  return look
}

/** Чи схрещуються роди: лише всередині однієї групи близьких родів */
export const canCross = (a: Breed, b: Breed) => {
  const g = GENUS_GROUP[a.genus]
  return !!g && g === GENUS_GROUP[b.genus]
}

/** Назва роду гібрида: у міжродових — своя */
const CROSS_GENUS: Record<string, string> = {
  'Echeveria+Graptopetalum': 'Graptoveria',
  'Echeveria+Pachyphytum': 'Pachyveria',
  'Echeveria+Sedum': 'Sedeveria',
  'Graptopetalum+Sedum': 'Graptosedum',
  'Pachyphytum+Sedum': 'Pachysedum',
  'Graptopetalum+Pachyphytum': 'Graptophytum',
  'Echeveria+Graptoveria': 'Graptoveria',
  'Graptopetalum+Graptoveria': 'Graptoveria',
  'Echeveria+Pachyveria': 'Pachyveria',
  'Pachyphytum+Pachyveria': 'Pachyveria',
  'Echeveria+Sedeveria': 'Sedeveria',
  'Sedeveria+Sedum': 'Sedeveria',
  'Graptopetalum+Graptosedum': 'Graptosedum',
  'Graptosedum+Sedum': 'Graptosedum',
}
export const crossGenus = (a: string, b: string) => (a === b ? a : CROSS_GENUS[[a, b].sort().join('+')] ?? a)

/** Один сіянець. Варієгатність передається лише від матері й рідко, гребінчастість — майже ніколи. */
export function seedling(s: Rng, mother: Breed, father: Breed): Breed {
  const genome: Genome = [gamete(s, genomeOf(s, mother)), gamete(s, genomeOf(s, father))]
  // Форми — не в наборах: вони не успадковуються як звичайні ознаки
  for (const g of genome) Object.assign(g, { variegation: 'none', crest: false, monstrose: false })
  const look = express(s, genome)
  const motherVar = mother.look.variegation !== 'none'
  let albino = false
  if (chance(s, motherVar ? SEED_ODDS.variegatedMother : SEED_ODDS.sport)) {
    look.variegation = pick(s, ['margin', 'center', 'streaks', 'streaks'] as const)
    look.variegationColor = motherVar ? mother.look.variegationColor : pick(s, COLD_VARIEGATED)
  } else if (motherVar && chance(s, SEED_ODDS.albinoFromVariegated)) albino = true
  if (chance(s, SEED_ODDS.crest * (mother.look.crest || father.look.crest ? 8 : 1))) look.crest = true
  const genus = crossGenus(mother.genus, father.genus)
  return { name: `${short(mother)} × ${short(father)}`, genus, look, genome, parents: [mother.name, father.name], ...(albino && { albino }) }
}

const short = (b: Breed) => b.name.replace(/^[A-Z][a-z]+ /, '').replace(/^.* × .*$/, 'гібрид')

export const isVariegated = (b: Breed) => b.look.variegation !== 'none'
/** Та сама рослина без світлих смуг (листок варієгатної зазвичай дає саме таку) */
export function plain(b: Breed): Breed {
  const name = b.name.replace(/ variegata\b/, '')
  const shop = shopPlantByName(name)
  return {
    ...b,
    shopId: shop && name !== b.name ? shop.id : undefined,
    name: name === b.name ? `${name} (зелена)` : name,
    look: { ...b.look, variegation: 'none' },
  }
}
