import { z } from 'zod'
import { detectGenus, parseForms, withForms, withoutStates } from '../../lib/plantName'
import { ALL_TAGS, DEFAULT_GENUS, PLANT_CATEGORY } from '../../lib/plants'
import { slugify } from '../../lib/slug'
import { ORIGINS, type Product } from '../../lib/types'
import type { ProductInput } from './api'

const localized = (required: boolean) =>
  z.object({
    uk: required ? z.string().trim().min(1, 'errors.required') : z.string().trim(),
    // Англійської на сайті зараз немає; старі значення в базі просто зберігаються як є.
    en: z.string().trim().optional(),
  })

export const productFormSchema = z.object({
  category: z.string().min(1, 'errors.required'),
  name: localized(true),
  description: localized(false),
  slug: z
    .string()
    .trim()
    .min(1, 'errors.required')
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'admin.fields.slugHint'),
  price: z.coerce.number<string>().positive('errors.required').max(1_000_000),
  stock: z.coerce.number<string>().int().min(0),
  isActive: z.boolean(),
  /** Продається: вимкнено — покупці бачать «немає в наявності», продавець — справжній залишок. */
  forSale: z.boolean(),
  /** Продавець сама перевірила рослину вручну (та сама галочка, що й у швидких кнопках). */
  verified: z.boolean(),
  /** '' — вид не вказано (напр. для ґрунту чи інструменту). */
  genus: z.string(),
  /** Лише у формі: сорт/назва рослини без виду й форм («Lola»). Повна назва складається з виду, сорту й форм. */
  cultivar: z.string(),
  /** Лише у формі: культивар — відбір від виду, у назві в лапках: «Echeveria» + «agavoides» + «Maria» → «Echeveria agavoides 'Maria'». */
  selection: z.string(),
  /** Інші назви одним рядком через кому; при збереженні стають списком. */
  aliases: z.string().max(500),
  /** Двоє батьків (гібрид): «Echeveria Lola» × «Echeveria Romeo». Порожні рядки — не вказано. */
  parents: z.tuple([z.string().trim().max(120), z.string().trim().max(120)]),
  /** Гібрид (один чи двоє батьків) або сорт від однієї рослини. */
  origin: z.enum(ORIGINS),
  /** Країна природного ареалу (лише для «З природи»). */
  habitat: z.string().trim().max(80),
  /** Селекціонер: людина чи компанія, що вивела гібрид або сорт. */
  breeder: z.string().trim().max(120),
  /** Походження звичайної версії (для форм і «hybrid»): природний вид / гібрид / відбір — як і в самої рослини. */
  baseOrigin: z.enum(ORIGINS),
  baseParents: z.tuple([z.string().trim().max(120), z.string().trim().max(120)]),
  baseHabitat: z.string().trim().max(80),
  // Група галочок у react-hook-form: жодної — false, одна чи більше — масив значень.
  tags: z.preprocess((v) => (Array.isArray(v) ? v : v ? [v] : []), z.array(z.enum(ALL_TAGS))),
  specs: z.array(z.object({ label: localized(true), value: localized(true) })),
})

export type ProductFormInput = z.input<typeof productFormSchema>
export type ProductFormData = z.output<typeof productFormSchema>

export function toFormValues(p: Product | null, defaultCategory: string): ProductFormInput {
  const category = p?.category ?? defaultCategory
  const newPlant = !p && category === PLANT_CATEGORY
  return {
    category,
    // Для рослин назву складає форма (вид + сорт + форми); у нового товару — поки лише вид.
    name: p?.name ?? { uk: newPlant ? DEFAULT_GENUS : '' },
    description: p?.description ?? { uk: '' },
    slug: p?.slug ?? '',
    price: p ? String(p.price / 100) : '',
    stock: p ? String(p.stock) : '0',
    // Новий товар спершу прихований і не на продаж — продавець вмикає, коли все готово.
    isActive: p?.isActive ?? false,
    forSale: p ? p.forSale !== false : false,
    verified: !!p?.verified,
    // Нова рослина одразу з видом Echeveria; у вже існуючого товару лишаємо те, що збережено.
    genus: p ? (p.genus ?? '') : newPlant ? DEFAULT_GENUS : '',
    tags: p?.tags ?? [],
    aliases: (p?.aliases ?? []).join(', '),
    parents: [p?.parents?.[0] ?? '', p?.parents?.[1] ?? ''],
    origin: p?.origin ?? 'hybrid',
    habitat: p?.habitat ?? '',
    breeder: p?.breeder ?? '',
    baseOrigin: p?.base?.origin ?? 'hybrid',
    baseParents: [p?.base?.parents?.[0] ?? '', p?.base?.parents?.[1] ?? ''],
    baseHabitat: p?.base?.habitat ?? '',
    ...nameFields(p, category),
    specs: p?.specs ?? [],
  }
}

/**
 * Нова рослина з відомими даними — плюсик продавця біля рослини, якої немає в магазині (картка «Походження»):
 * /admin/products/new?name=Echeveria Lola variegata&origin=hybrid&p1=…&p2=…&habitat=…
 * Назва розкладається на рід, сорт і галочки форм; форма без вказаного походження — «Від» звичайної версії.
 */
export function prefillPlant(params: URLSearchParams, values: ProductFormInput): ProductFormInput {
  const full = params.get('name')?.trim()
  if (!full) return values
  const { base, states } = parseForms(full)
  const words = base.split(/\s+/)
  // Рід — відомий або просто перше слово з великої літери («Pachyveria Glauca» → Pachyveria)
  const genus = detectGenus(base) ?? (words.length > 1 && /^\p{Lu}/u.test(words[0]) ? words[0] : '')
  const { cultivar, selection } = splitCultivar(genus ? words.slice(1).join(' ') : base)
  const given = params.get('origin') as Product['origin']
  // Форма — від звичайної версії; культивар виду («agavoides 'Maria'») — від самого виду
  const species = selection && cultivar ? [genus, cultivar].filter(Boolean).join(' ') : ''
  const origin = given && (ORIGINS as readonly string[]).includes(given) ? given : states.length || species ? 'cultivar' : values.origin
  const fromForm = origin === 'cultivar' && !given ? (states.length ? withoutStates(full) : species) : ''
  const name = withForms(plantBase(genus, cultivar, selection), states)
  return {
    ...values,
    category: PLANT_CATEGORY,
    genus,
    cultivar,
    selection,
    name: { uk: name },
    slug: slugify(name),
    tags: states,
    origin,
    parents: [fromForm || (params.get('p1') ?? ''), fromForm ? '' : (params.get('p2') ?? '')],
    habitat: params.get('habitat') ?? (origin === 'natural' ? 'Мексика' : ''),
    breeder: params.get('breeder') ?? values.breeder,
    aliases: params.get('aliases') ?? values.aliases,
  }
}

/** «Ослячий хвіст, Sedum morganianum; burro's tail» → три назви без повторів і порожніх. */
export function splitAliases(text: string): string[] {
  const seen = new Set<string>()
  return text
    .split(/[,;\n]/)
    .map((s) => s.trim().replace(/\s+/g, ' '))
    .filter((s) => s && !seen.has(s.toLowerCase()) && seen.add(s.toLowerCase()))
}

/**
 * Культивар окремо: «agavoides 'Maria'» → «agavoides» і культивар «Maria», «Debbie 'test'» → «Debbie» і «test».
 * Лише коли перед лапками є вид чи назва — «'Lola'» сама по собі лишається назвою (це назва гібрида).
 */
export function splitCultivar(rest: string): { cultivar: string; selection: string } {
  // Усередині лапок може бути апостроф («ovata 'Hummel's Sunset'»): культивар закриває лише лапка в самому кінці
  const m = rest.trim().match(/^(.+?)\s+['‘’"]((?:(?!['‘’"]\s).)+)['‘’"]$/u)
  return m ? { cultivar: m[1], selection: m[2].trim() } : { cultivar: rest, selection: '' }
}

/**
 * Повна назва без форм: рід + вид/назва + культивар у лапках.
 * Назва вже в лапках («'Monroe'») + культивар «Black» → одні лапки на двох: «Echeveria 'Monroe Black'».
 */
export function plantBase(genus: string, cultivar: string, selection: string): string {
  const c = cultivar.trim()
  const s = selection.trim()
  const quoted = !!s && /['‘’"].*['‘’"]$/u.test(c)
  const rest = quoted ? `${c.slice(0, -1)} ${s}${c.slice(-1)}` : [c, s ? `'${s}'` : ''].filter(Boolean).join(' ')
  return [genus, rest].filter(Boolean).join(' ')
}

/** Назва без культивару в лапках: «Echeveria agavoides 'Maria'» → «Echeveria agavoides». */
export const withoutSelection = (name: string) => parseForms(name).base.replace(/\s+['‘’"](?:(?!['‘’"]\s).)+['‘’"]$/u, '').trim()

/**
 * Поля «Вид або назва» й «Культивар» для форми. Культивар — лише якщо його вже перенесли в поле (cultivarName у товарі,
 * вкладка «Культивари» в «Виправити форми» або збереження форми); інакше слово в лапках лишається в «Вид або назва».
 */
function nameFields(p: Product | null, category: string): { cultivar: string; selection: string } {
  const rest = p && category === PLANT_CATEGORY ? cultivarOf(p.name.uk, p.genus) : ''
  const selection = p?.cultivarName?.trim() ?? ''
  const split = splitCultivar(rest)
  if (selection && split.selection === selection) return split
  // Культивар у спільних лапках з назвою: «'Monroe Black'» → «'Monroe'» і культивар «Black»
  const tail = ` ${selection}`
  const close = rest.slice(-1)
  if (selection && /^['‘’"]/u.test(rest) && /['‘’"]/u.test(close) && rest.slice(0, -1).endsWith(tail) && rest.length - 1 - tail.length > 1)
    return { cultivar: rest.slice(0, -1 - tail.length) + close, selection }
  return { cultivar: rest, selection: '' }
}

/**
 * Сорт зі збереженої назви: «Echeveria Lola variegata» → «Lola» (вид і форми відкидаємо).
 * `genus` — рід товару: так відкидається й рід, доданий як «новий» (його немає серед відомих).
 */
export function cultivarOf(name: string, genus = ''): string {
  const { base } = parseForms(name)
  const first = base.split(/\s+/)[0] ?? ''
  const own = !!genus && first.toLowerCase() === genus.toLowerCase()
  return own || detectGenus(base) ? base.split(/\s+/).slice(1).join(' ') : base
}

/** Чи є в рослини «звичайна версія», чиє походження можна вказати: форма-мутація чи «hybrid» від неї. */
export const hasBase = (origin: string, parent: string, tags: readonly string[]) =>
  !!parent.trim() && (origin === 'cultivar' || tags.includes('hybridName'))

function toBase(data: ProductFormData): ProductInput['base'] {
  if (!hasBase(data.origin, data.parents[0], data.tags)) return null
  const { baseOrigin: origin, baseParents, baseHabitat } = data
  const parents = (origin === 'natural' ? [] : origin === 'cultivar' ? baseParents.slice(0, 1) : baseParents).filter(Boolean)
  // Нічого не заповнено — не зберігаємо (на сайті тоді візьмемо з картки звичайної версії)
  if (origin !== 'natural' && parents.length === 0) return null
  return origin === 'natural' ? { origin, parents, habitat: baseHabitat } : { origin, parents }
}

export function toProductInput(form: ProductFormData, images: string[], kindPhotos: { cutting?: string; baby?: string } = {}): ProductInput {
  const { cultivar: _cultivar, selection: _selection, baseOrigin: _origin, baseParents: _parents, baseHabitat: _habitat, ...data } = form
  return {
    ...data,
    base: toBase(form),
    // Культивар окремим полем — щоб форма показала його в «Культивар» (назва й так містить його в лапках)
    cultivarName: data.category === PLANT_CATEGORY ? form.selection.trim() : '',
    aliases: splitAliases(data.aliases),
    // Сорт походить від однієї рослини — другого батька не зберігаємо, навіть якщо його вписали до перемикання.
    // Природна рослина батьків не має; сорт — лише одну вихідну рослину.
    parents: (data.origin === 'natural' ? [] : data.origin === 'cultivar' ? data.parents.slice(0, 1) : data.parents).filter(Boolean),
    habitat: data.origin === 'natural' ? data.habitat : '',
    // Природний вид ніхто не «виводив» — селекціонера в нього немає.
    breeder: data.origin === 'natural' ? '' : data.breeder,
    // Ціна в базі — у копійках, щоб не було помилок округлення.
    price: Math.round(data.price * 100),
    images,
    // Фото живця й дітки — лише якщо вони ще серед фото товару (їх могли видалити)
    cuttingPhoto: kindPhotos.cutting && images.includes(kindPhotos.cutting) ? kindPhotos.cutting : '',
    babyPhoto: kindPhotos.baby && images.includes(kindPhotos.baby) ? kindPhotos.baby : '',
  }
}
