import { COLD_VARIEGATED } from './biology'
import { genomeOf } from './genetics'
import { shopPlant, shopPlantByName } from './plants'
import { chance, pick, roll } from './rng'
import type { Breed, GameState, Sport } from './types'

/**
 * Несподівані мутації («спорти») під час розмноження: нова рослина виходить варієгатною, гребінчастою чи монстрозною.
 *
 * Що кажуть джерела (докладно — docs/game/research-propagation.md, розділи 4 і 5):
 * - Варієгатність здебільшого з'являється сама, як мутація зеленої рослини; часто це химера — шари клітин верхівки
 *   генетично різні (RHS https://www.rhs.org.uk/advice/profile?PID=273;
 *   Nabeshima et al. 2017 https://www.frontiersin.org/articles/10.3389/fpls.2017.01749/full).
 * - Пагін із листка зазвичай починається з однієї клітини чи одного шару, тож химеру (смугастість) листок передає погано,
 *   а новий пагін виходить однорідним (Nabeshima et al. 2017; огляд про одноклітинне походження пагонів
 *   https://pmc.ncbi.nlm.nih.gov/articles/PMC5650975). Тому з листка варієгатна мутація в грі рідша, ніж з дітки чи верхівки,
 *   де точка росту вже має всі шари.
 * - Гребінь (фасціація) і монстрозність — випадкова мутація, пошкодження точки росту, бактерія Rhodococcus fascians,
 *   холод; часто причина невідома (Penn State https://extension.psu.edu/the-strange-magic-of-fasciation;
 *   Gardening Know How https://www.gardeningknowhow.com/ornamental/cacti-succulents/scgen/crested-succulent-mutations.htm).
 * - Через насіння строкатість передається рідко і лише від матері (RHS; American Hosta Society
 *   https://www.americanhostasociety.org/AHSMembers/OnlineJournals/44/Breeding.html) — це вже рахує genetics.ts (SEED_ODDS),
 *   тут лише дуже рідкісна власна мутація сіянця.
 *
 * Опублікованих відсотків для ехеверій немає: напрям справжній, числа підібрані для гри (щоб першу мутацію
 * гравець побачив десь на 3–5 рівні, а не щодня).
 */

export type Way = 'leaf' | 'pup' | 'cutting' | 'seed'

/** Шанс мутації на одну нову рослину */
export const MUTATION: Record<Way, number> = { leaf: 0.08, pup: 0.08, cutting: 0.04, seed: 0.03 }
/** Яка саме форма: з листка й насіння строкатість рідша (пагін з однієї клітини — без химери) */
const KIND: Record<Way, [Sport, number][]> = {
  leaf: [['variegata', 0.2], ['cristata', 0.45], ['monstrose', 0.35]],
  seed: [['variegata', 0.2], ['cristata', 0.45], ['monstrose', 0.35]],
  pup: [['variegata', 0.6], ['cristata', 0.25], ['monstrose', 0.15]],
  cutting: [['variegata', 0.55], ['cristata', 0.25], ['monstrose', 0.2]],
}
/** У скільки разів дорожча за звичайну (у магазині варієгатні й гребінчасті форми справді в рази дорожчі) */
export const SPORT_VALUE: Record<Sport, number> = { variegata: 2.2, cristata: 1.8, monstrose: 1.6 }

export const hasSport = (b: Breed, f: Sport) => (f === 'variegata' ? b.look.variegation !== 'none' : f === 'cristata' ? b.look.crest : b.look.monstrose)

/** Ця рослина з цією мутацією (назва з формою; є така в магазині — саме вона) */
export function withSport(s: Pick<GameState, 'rng'>, b: Breed, f: Sport): Breed {
  const look = { ...b.look }
  if (f === 'variegata') {
    look.variegation = pick(s, ['streaks', 'streaks', 'margin', 'center'] as const)
    look.variegationColor = pick(s, COLD_VARIEGATED)
  } else if (f === 'cristata') look.crest = true
  else look.monstrose = true
  const base = b.name.replace(/ \(зелена\)$/, '')
  const name = `${base} ${f}`
  const shop = shopPlantByName(name)
  const from = b.from ?? (shopPlant(b.shopId) ? b.shopId : undefined)
  return {
    ...b,
    name,
    look,
    // Набори ознак лишаються ті самі: форма в них не записується (genetics.ts)
    genome: genomeOf(s, b),
    sport: f,
    shopId: shop?.id,
    ...(from && !shop && { from }),
  }
}

/** Чи вийшла нова рослина мутантом. Повертає нову породу або null */
export function rollSport(s: Pick<GameState, 'rng'>, b: Breed, way: Way): Breed | null {
  if (b.albino || !chance(s, MUTATION[way])) return null
  const options = KIND[way].filter(([f]) => !hasSport(b, f))
  if (!options.length) return null
  let r = roll(s) * options.reduce((a, [, w]) => a + w, 0)
  const f = options.find(([, w]) => (r -= w) <= 0)?.[0] ?? options[0][0]
  return withSport(s, b, f)
}
