import { useMemo } from 'react'
import { detectGenus, nameKey, parseForms, withoutStates } from '../../lib/plantName'
import { NAME_TAGS, PLANT_CATEGORY, STATE_TAGS } from '../../lib/plants'
import { slugify } from '../../lib/slug'
import type { PlantOrigin, Product } from '../../lib/types'
import { useAllProducts, useFixDismissals, useOriginChecks, type FixDismissal, type SavedCheck } from './api'
import { caseName, normalizeHabitat, normalizeName } from './dataRules'
import { ORIGIN_WORDS, parseOrigin } from './originCheck'
import { splitAliases, splitCultivar } from './productSchema'

/**
 * «Завдання для Claude» (/admin/tools): спільний інструмент для перевірки рослин і для нових рослин із фото замовлення.
 * 1) завдання + таблиця вибраних рослин копіюються в чат; 2) відповідь (така сама таблиця) вставляється назад;
 * 3) видно лише відмінності від магазину («Було → Стане») і нові рослини — записується те, що вибрала продавчиня.
 * Відповіді лежать у `originChecks`: fields — клітинки за колонками, applied — що вже застосовано чи створено,
 * cells — ті самі дані старими колонками (їх читають «Виправлення»).
 */

/** Колонки таблиці: ключ → заголовок. Порожня клітинка нічого не змінює, «—» — прибрати записане. */
export const TASK_COLUMNS = [
  ['code', 'Код'],
  ['name', 'Назва'],
  ['newName', 'Правильна назва'],
  ['origin', 'Походження'],
  ['p1', 'Батько 1'],
  ['p2', 'Батько 2'],
  ['habitat', 'Ареал'],
  ['breeder', 'Селекціонер'],
  ['aliases', 'Інші назви'],
  ['baseOrigin', 'Походження звичайної версії'],
  ['baseP1', 'Її батько 1'],
  ['baseP2', 'Її батько 2'],
  ['baseHabitat', 'Її ареал'],
  ['price', 'Ціна, грн'],
  ['stock', 'Кількість'],
  ['description', 'Опис'],
  ['source', 'Джерело'],
  ['note', 'Примітка'],
] as const
type Column = (typeof TASK_COLUMNS)[number][0]
export type TaskFields = Partial<Record<Column, string>>

const clean = (s?: string) => (s ?? '').replace(/[\t\r\n]+/g, ' ').trim()
const list = (xs?: string[]) => (xs ?? []).filter(Boolean)
const headerKey = (s: string) => s.toLowerCase().replace(/[^\p{L}\d]+/gu, ' ').trim()
const HEADERS = new Map<string, Column>([
  ...TASK_COLUMNS.map(([key, title]) => [headerKey(title), key] as [string, Column]),
  ['ціна', 'price'],
  ['залишок', 'stock'],
])

/* ---------- Копіювання ---------- */

/** Уся інформація про рослини таблицею; «Показано / У продажу / Фото» — лише для довідки. */
function plantsTable(products: Product[]): string {
  const yes = (b: boolean) => (b ? 'так' : 'ні')
  const rows = products.map((p) => {
    const parents = p.origin === 'natural' ? [] : list(p.parents)
    const bp = list(p.base?.parents)
    const f: TaskFields = {
      code: p.id,
      name: p.name.uk,
      origin: p.origin ? ORIGIN_WORDS[p.origin] : '',
      p1: parents[0],
      p2: parents[1],
      habitat: p.habitat,
      breeder: p.breeder,
      aliases: list(p.aliases).join(', '),
      baseOrigin: p.base?.origin ? ORIGIN_WORDS[p.base.origin] : '',
      baseP1: bp[0],
      baseP2: bp[1],
      baseHabitat: p.base?.habitat,
      price: String((p.price ?? 0) / 100),
      stock: String(p.stock ?? 0),
      description: p.description?.uk,
    }
    return [...TASK_COLUMNS.map(([key]) => f[key]), yes(p.isActive), yes(p.forSale !== false), String(p.images?.length ?? 0)].map(clean).join('\t')
  })
  return [[...TASK_COLUMNS.map(([, title]) => title), 'Показано', 'У продажу', 'Фото'].join('\t'), ...rows].join('\n')
}

const HEADER_LINE = TASK_COLUMNS.map(([, title]) => title).join('\t')
/** Правила назв і походження магазину — однакові для обох завдань (так само їх перевіряють «Виправлення»). */
const SHOP_RULES = `ЯК ПИСАТИ НАЗВИ Й ПОХОДЖЕННЯ (правила магазину):
- Природний вид — з малої літери, без лапок: Echeveria purpusorum. Походження — «природний вид», з ареалом (країна українською: Мексика, ПАР, Китай), без батьків і селекціонера.
- Гібрид — власна назва в одинарних прямих лапках після роду: Echeveria 'Lola'. Походження — «гібрид», батьки — материнська рослина й батьківська.
- Культивар (відбір) виду — вид з малої, культивар у лапках: Echeveria agavoides 'Ebony'. Походження — «відбір або мутація», «Батько 1» — сам вид (Echeveria agavoides).
- Форма (variegata, cristata, monstrose) — одним словом у кінці, після лапок, без «f.» і «variegated»: Echeveria 'Lola' variegata. Походження — «відбір або мутація», «Батько 1» — та сама рослина без форми (Echeveria 'Lola'). Батьків цієї звичайної рослини — у «Походження звичайної версії», «Її батько 1 / 2», «Її ареал».
- Назви батьків — за цими ж правилами й точно так, як вони вже записані в магазині. Рід — повністю, не «E.», і той, що вже вживається в магазині (Senecio, а не Curio чи Caputia — нова наукова назва йде в «Інші назви»).
- Назва має бути логічною: описки й торгові назви — в «Інші назви» (без роду й лапок), а в «Назва» — правильна.
- Батьки невідомі або джерела суперечать одне одному — залиш порожніми й поясни в «Примітка».`

const COMMON_RULES = `- Відповідь — одна таблиця в блоці коду, клітинки розділені табуляцією, перший рядок — заголовки:
${HEADER_LINE}
- «Походження» — природний вид / гібрид / відбір або мутація.
- Нічого не вигадуй: лише те, що є в надійному джерелі. Посилання — у «Джерело», коротке пояснення — у «Примітка».`

/** Як писати описи — однаково для обох завдань. */
const TEXT_RULES = `ЯК ПИСАТИ ОПИСИ:
- 2–4 короткі речення грамотною українською: колір і форма листя, як змінюється на сонці чи в холод, як росте, коли і як цвіте.
- Розміри розеток (діаметр, висоту, сантиметри) НЕ вказуй.
- Лише звичайні, поширені слова, зрозумілі кожному покупцеві. Без рідкісних, книжних і вузьких ботанічних слів та дослівних перекладів: не «відміна», а «сорт»; не «куртина», а «група розеток»; не «дочірні розетки», а «дітки».
- Перед відповіддю перечитай кожен опис: правопис, відмінки, узгодження слів, розділові знаки, повтори. Речення мають звучати природно, ніби їх написала людина. Незграбне — перепиши.`

/** Запропоновані, але ще не розглянуті описи вибраних рослин — щоб і їх можна було перевірити й переписати. */
function proposedTexts(products: Product[], plan: ClaudePlan): string {
  const ids = new Set(products.map((p) => p.id))
  const rows = plan.plants
    .filter((g) => ids.has(g.product.id))
    .flatMap((g) => g.changes.filter((c) => c.field === 'description' && !c.hidden && c.to).map((c) => [g.product.id, g.product.name.uk, c.to, c.source].map(clean).join('\t')))
  return rows.length ? `\n\nЗАПРОПОНОВАНІ ОПИСИ, ЯКИХ ЩЕ НЕМАЄ В МАГАЗИНІ (${rows.length}) — перевір і їх:\nКод\tНазва\tОпис\tДжерело\n${rows.join('\n')}` : ''
}

/** Текст для чату: саме завдання, правила відповіді й таблиця рослин. */
export function checkTask(task: string, products: Product[], plan: ClaudePlan): string {
  return `ЗАВДАННЯ: ${task.trim()}

ЯК ВІДПОВІСТИ:
- Поверни лише рослини, у яких щось треба змінити. «Код» і «Назва» — без змін, як у таблиці.
- Заповни лише ті клітинки, які треба змінити; решту залиш порожніми. «—» — прибрати те, що записано.
- Неправильна назва — напиши правильну в колонці «Правильна назва».
${COMMON_RULES}

${SHOP_RULES}

${TEXT_RULES}

РОСЛИНИ (${products.length}):
${plantsTable(products)}${proposedTexts(products, plan)}`
}

/** Що вже є в магазині — коротко (код, назва, походження, чого бракує): щоб не пропонувати дублів, а доповнити наявне. */
function shopList(products: Product[]): string {
  const rows = products
    .filter((p) => p.category === PLANT_CATEGORY)
    .sort((a, b) => a.name.uk.localeCompare(b.name.uk))
    .map((p) => {
      const parents = list(p.parents)
      const form = p.tags?.some((t) => STATE_TAGS.includes(t))
      const missing = [
        !p.origin && 'походження',
        p.origin !== 'natural' && !parents.length && 'батьки',
        p.origin === 'natural' && !p.habitat && 'ареал',
        form && !p.base && 'батьки звичайної версії',
        !p.description?.uk?.trim() && 'опис',
      ].filter(Boolean)
      const origin = p.origin || parents.length ? lineageText({ origin: p.origin ?? 'hybrid', parents, habitat: p.habitat ?? '' }) : ''
      return [p.id, p.name.uk, origin, list(p.aliases).join(', '), missing.join(', ')].map(clean).join('\t')
    })
  return ['Код\tНазва\tПоходження\tІнші назви\tБракує', ...rows].join('\n')
}

/** Текст для чату, коли треба додати нові рослини з фото замовлення чи списку. */
export function newPlantsTask(task: string, products: Product[]): string {
  return `ЗАВДАННЯ: ${task.trim()}

ЯК ВІДПОВІСТИ:
- Один рядок — одна рослина. «Правильна назва» — порожня.
- Спершу шукай кожну рослину в списку «УЖЕ Є В МАГАЗИНІ» (і за іншими назвами). Є — постав її «Код» і «Назву» зі списку та заповни лише те, чого їй бракує чи що записано неправильно; ціну з фото для неї напиши в «Примітка», а не в «Ціна».
- Немає — нова рослина: «Код» порожній, решта — якнайповніше: походження, батьки, ареал, селекціонер, інші назви, короткий опис українською.
- Якщо є форми чи культивари тієї самої рослини, яким бракує батьків, — доповни й їх.
- «Ціна, грн» і «Кількість» — числа з фото. Не видно чи нерозбірливо — залиш порожньою й напиши про це в «Примітка».
${COMMON_RULES}

${SHOP_RULES}

${TEXT_RULES}

УЖЕ Є В МАГАЗИНІ:
${shopList(products)}`
}

/* ---------- Відповідь ---------- */

/** Рядок таблиці → клітинки: табуляція (Google-таблиця, блок коду) або «| a | b |». */
function splitLine(line: string): string[] | null {
  const tidy = (c: string) => c.replace(/\*\*/g, '').trim().replace(/\s+/g, ' ')
  if (line.includes('\t')) return line.split('\t').map(tidy)
  const s = line.trim()
  if (!s.startsWith('|')) return null
  const cells = s.replace(/^\|/, '').replace(/\|$/, '').split('|').map(tidy)
  return cells.every((c) => /^:?-{2,}:?$/.test(c)) ? null : cells
}

const LEGACY: Column[] = ['name', 'newName', 'origin', 'p1', 'p2', 'habitat', 'breeder', 'aliases', 'source', 'note', 'description']

/**
 * Читає відповідь: колонки — за заголовками (у будь-якому порядку, зайві пропускаються), текст навколо таблиці не заважає.
 * Таблиць може бути кілька — кожна зі своїми заголовками. Без заголовків — колонки старої «Перевірки походження».
 */
export function parseAnswer(text: string): TaskFields[] {
  let columns: (Column | undefined)[] = LEGACY
  const rows: TaskFields[] = []
  for (const line of text.split(/\r?\n/)) {
    const cells = splitLine(line)
    if (!cells) continue
    const header = cells.map((c) => HEADERS.get(headerKey(c)))
    if (header.includes('name') && header.filter(Boolean).length > 1) {
      columns = header
      continue
    }
    const row: TaskFields = {}
    cells.forEach((c, i) => {
      const key = columns[i]
      if (key && c) row[key] = c
    })
    if (row.name || row.code) rows.push(row)
  }
  return rows
}

const ORIGIN_GROUP: Column[] = ['origin', 'p1', 'p2', 'habitat']
const BASE_GROUP: Column[] = ['baseOrigin', 'baseP1', 'baseP2', 'baseHabitat']
/** Що змінюється однією галочкою → які колонки за це відповідають */
const FIELD_COLUMNS = {
  name: ['newName'],
  origin: ORIGIN_GROUP,
  base: BASE_GROUP,
  breeder: ['breeder'],
  aliases: ['aliases'],
  price: ['price'],
  stock: ['stock'],
  description: ['description'],
} satisfies Record<string, Column[]>
export type ChangeField = keyof typeof FIELD_COLUMNS
export const CHANGE_FIELDS = Object.keys(FIELD_COLUMNS) as ChangeField[]
/** Позначка в applied: за цим рядком уже створено рослину */
export const CREATED = 'created'

const fieldsOf = (c: SavedCheck): TaskFields =>
  c.fields ?? Object.fromEntries(LEGACY.map((key, i) => [key, c.cells[i] ?? '']).filter(([, v]) => v))
const offers = (f: TaskFields, field: ChangeField) => FIELD_COLUMNS[field].some((c) => f[c])

/** Документ відповіді: за кодом рослини, а без коду — за назвою. */
const answerId = (f: TaskFields) => (f.code ? `code-${f.code.replace(/\//g, '-')}` : slugify(nameKey(f.name ?? '')).slice(0, 200) || 'row')

/** Нова відповідь доповнює попередню: про що в ній сказано — нове, решта ще не розглянутого лишається. */
export function mergeAnswers(rows: TaskFields[], saved: SavedCheck[]) {
  const old = new Map(saved.map((c) => [c.id, c]))
  const out = new Map<string, { id: string; fields: TaskFields; applied: string[]; cells: string[] }>()
  for (const row of rows) {
    const id = answerId(row)
    const was = out.get(id) ?? (old.has(id) ? { fields: fieldsOf(old.get(id)!), applied: old.get(id)!.applied ?? [] } : { fields: {}, applied: [] })
    const fields: TaskFields = { ...was.fields }
    const fresh = CHANGE_FIELDS.filter((field) => offers(row, field))
    for (const field of fresh) for (const c of FIELD_COLUMNS[field]) delete fields[c]
    Object.assign(fields, row)
    out.set(id, {
      id,
      fields,
      // За рядком уже створили рослину — пропонуємо лише те, що є в новій відповіді (напр., не стару ціну)
      applied: (was.applied.includes(CREATED) ? [...CHANGE_FIELDS] : was.applied).filter((a) => !fresh.includes(a as ChangeField)),
      cells: LEGACY.map((key) => fields[key] ?? ''),
    })
  }
  return [...out.values()]
}

/* ---------- Що змінюється ---------- */

export interface Change {
  /** Ключ галочки й «Неактуально» (fixDismissals) */
  key: string
  field: ChangeField
  from: string
  to: string
  patch: Record<string, unknown>
  sig: string
  hidden: boolean
  source: string
  note: string
  /** Усі відповіді, де про це сказано, — після «Застосувати» позначаються виконаними */
  answers: string[]
}
export interface PlantChanges {
  product: Product
  changes: Change[]
}
export interface NewPlant {
  key: string
  sig: string
  hidden: boolean
  answerId: string
  name: string
  origin?: PlantOrigin
  parents: string[]
  habitat: string
  breeder: string
  aliases: string[]
  /** Походження звичайної версії (для форми) чи виду (для культивару): з відповіді або з картки в магазині */
  base: Lineage | null
  description: string
  /** У гривнях; null — не вказано */
  price: number | null
  stock: number | null
  source: string
  note: string
}
export interface ClaudePlan {
  plants: PlantChanges[]
  /** Нові рослини (з ціною чи кількістю) */
  created: NewPlant[]
  /** Рослини, яких немає в магазині, без ціни: зазвичай батьки — довідково */
  related: NewPlant[]
  /** Про кого вже є відповідь */
  checked: Set<string>
}

/** undefined — клітинка порожня (не чіпати), '' — «—» (прибрати). */
const cell = (f: TaskFields, key: Column) => {
  const v = f[key]?.trim()
  return !v ? undefined : /^[—–-]$/.test(v) ? '' : v
}
const toNumber = (s?: string) => {
  const n = parseFloat((s ?? '').replace(/[\s ]/g, '').replace(',', '.').replace(/^[^\d]+/, ''))
  return Number.isFinite(n) && n >= 0 ? n : null
}

export type Lineage = { origin: PlantOrigin; parents: string[]; habitat: string }
export const lineageText = (l: Lineage) => {
  const word = ORIGIN_WORDS[l.origin]
  const rest = l.origin === 'natural' ? l.habitat : l.parents.join(' × ')
  return (word[0].toUpperCase() + word.slice(1)) + (rest ? `: ${rest}` : '')
}

/** Походження після відповіді: чого в ній немає — лишається як було. */
function nextLineage(was: Lineage, f: TaskFields, [o, p1, p2, h]: Column[]): Lineage {
  const origin = parseOrigin(f[o] ?? '') ?? (cell(f, p1) || cell(f, p2) ? (was.origin === 'natural' ? 'hybrid' : was.origin) : was.origin)
  const parents = origin === 'natural' ? [] : [cell(f, p1) ?? was.parents[0] ?? '', cell(f, p2) ?? was.parents[1] ?? ''].filter(Boolean)
  return { origin, parents: origin === 'cultivar' ? parents.slice(0, 1) : parents, habitat: origin === 'natural' ? (cell(f, h) ?? was.habitat) : '' }
}

type Diff = Pick<Change, 'from' | 'to' | 'patch'> | null

function diffField(p: Product, field: ChangeField, f: TaskFields): Diff {
  switch (field) {
    case 'name': {
      const to = cell(f, 'newName')
      if (!to || to === p.name.uk.trim()) return null
      const { base, states } = parseForms(to)
      const patch: Record<string, unknown> = { 'name.uk': to }
      const genus = detectGenus(to) ?? to.split(' ')[0]
      if (p.category === PLANT_CATEGORY) {
        if (genus !== p.genus) patch.genus = genus
        if (p.cultivarName) patch.cultivarName = splitCultivar(base.split(' ').slice(1).join(' ')).selection
        // Форма в назві й галочки форм — завжди разом
        const tags = [...(p.tags ?? []).filter((t) => !NAME_TAGS.includes(t)), ...states]
        if ([...tags].sort().join() !== [...(p.tags ?? [])].sort().join()) patch.tags = tags
      }
      return { from: p.name.uk, to, patch }
    }
    case 'origin': {
      const was: Lineage = { origin: p.origin ?? 'hybrid', parents: p.origin === 'natural' ? [] : list(p.parents), habitat: p.origin === 'natural' ? (p.habitat ?? '') : '' }
      const next = nextLineage(was, f, ORIGIN_GROUP)
      if (lineageText(was) === lineageText(next)) return null
      return {
        from: p.origin || was.parents.length ? lineageText(was) : '',
        to: lineageText(next),
        // Селекціонера природний вид не має — так само зберігає форма товару
        patch: { ...next, ...(next.origin === 'natural' && p.breeder ? { breeder: '' } : {}) },
      }
    }
    case 'base': {
      const b = p.base
      const was: Lineage = { origin: b?.origin ?? 'hybrid', parents: list(b?.parents), habitat: b?.habitat ?? '' }
      const next = nextLineage(was, f, BASE_GROUP)
      if (b && lineageText(was) === lineageText(next)) return null
      if (next.origin !== 'natural' && next.parents.length === 0) return b ? { from: lineageText(was), to: '', patch: { base: null } } : null
      return { from: b ? lineageText(was) : '', to: lineageText(next), patch: { base: next } }
    }
    case 'breeder': {
      const to = cell(f, 'breeder')
      // Природний вид ніхто не виводив
      const natural = (parseOrigin(f.origin ?? '') ?? p.origin) === 'natural'
      if (to === undefined || to === (p.breeder ?? '').trim() || (natural && to)) return null
      return { from: p.breeder ?? '', to, patch: { breeder: to } }
    }
    case 'aliases': {
      const was = list(p.aliases)
      const to = cell(f, 'aliases')
      if (to === '') return was.length ? { from: was.join(', '), to: '', patch: { aliases: [] } } : null
      // Лише додаємо: записані (напр. українські) не губляться; власна назва — не «інша»
      const own = new Set([p.name.uk, f.newName ?? '', ...was].map(nameKey))
      const added = splitAliases(to ?? '').filter((a) => !own.has(nameKey(a)) && own.add(nameKey(a)))
      const all = [...was, ...added]
      return added.length ? { from: was.join(', '), to: all.join(', '), patch: { aliases: all } } : null
    }
    case 'price': {
      const to = toNumber(f.price)
      if (!to || Math.round(to * 100) === p.price) return null
      return { from: p.price ? `${p.price / 100} грн` : '', to: `${to} грн`, patch: { price: Math.round(to * 100) } }
    }
    case 'stock': {
      const to = toNumber(f.stock)
      if (to === null || Math.round(to) === p.stock) return null
      return { from: `${p.stock} шт.`, to: `${Math.round(to)} шт.`, patch: { stock: Math.round(to) } }
    }
    case 'description': {
      const to = cell(f, 'description')
      const was = (p.description?.uk ?? '').trim()
      if (to === undefined || to === clean(was).replace(/\s+/g, ' ')) return null
      return { from: was, to, patch: { 'description.uk': to } }
    }
  }
}

/**
 * Назва нової рослини за правилами магазину: вид з малої, гібрид і культивар у лапках, форма одним словом.
 * `parent` — від кого відбір: слова виду в назві лишаються з малої.
 */
function shopName(raw: string, origin: PlantOrigin | undefined, parent: string): string {
  const name = normalizeName(raw)
  const species = origin === 'cultivar' && parent ? parseForms(parent).base.split(' ').slice(1).filter((w) => /^\p{Ll}/u.test(w)) : []
  return caseName(name, { mode: origin === 'natural' ? 'natural' : 'quote', species })
}

const known = (l: Lineage) => l.origin === 'natural' || l.parents.length > 0
const productLineage = (p: Product): Lineage => ({ origin: p.origin ?? 'hybrid', parents: p.origin === 'natural' ? [] : list(p.parents), habitat: p.origin === 'natural' ? (p.habitat ?? '') : '' })

const sigOf = (text: string) => `${text.length}:${text.slice(0, 400)}`

/** Відповіді (новіші першими) → зміни по рослинах і нові рослини. */
export function planAnswers(products: Product[], answers: SavedCheck[], dismissals: FixDismissal[]): ClaudePlan {
  const dismissed = new Map(dismissals.map((d) => [d.id, d.sig]))
  const byId = new Map(products.map((p) => [p.id, p]))
  const byKey = new Map<string, Product>()
  const byAlias = new Map<string, Product>()
  for (const p of products) if (!byKey.has(nameKey(p.name.uk))) byKey.set(nameKey(p.name.uk), p)
  // Інші назви в магазині записані без роду («Michella») — знаходимо й «Echeveria Michella»
  for (const p of products)
    for (const k of list(p.aliases).flatMap((a) => [nameKey(a), nameKey(`${p.genus ?? ''} ${a}`)])) if (!byKey.has(k) && !byAlias.has(k)) byAlias.set(k, p)

  const groups = new Map<string, { product: Product; rows: { id: string; f: TaskFields; applied: string[] }[] }>()
  const plan: ClaudePlan = { plants: [], created: [], related: [], checked: new Set() }
  for (const answer of answers) {
    const f = fieldsOf(answer)
    const applied = answer.applied ?? []
    const own = [f.name ?? '', f.newName ?? ''].filter(Boolean)
    const genusName = (own[0] ?? '').split(' ')[0]
    // Інша назва з відповіді може бути назвою картки в магазині; спільна інша назва двох рослин — ще не та сама рослина
    const names = [...own, ...splitAliases(f.aliases ?? '').flatMap((a) => [a, `${genusName} ${a}`])].map(nameKey)
    const product = (f.code && byId.get(f.code)) || names.map((k) => byKey.get(k)).find(Boolean) || own.map((n) => byAlias.get(nameKey(n))).find(Boolean)
    if (product) {
      plan.checked.add(product.id)
      const g = groups.get(product.id) ?? { product, rows: [] }
      g.rows.push({ id: answer.id, f, applied })
      groups.set(product.id, g)
      continue
    }
    // Був код, але товару вже немає (видалили), або за рядком уже створювали рослину — не пропонуємо знову
    if (f.code || applied.includes(CREATED)) continue
    const raw = normalizeName(f.newName || f.name || '')
    const isForm = parseForms(raw).states.some((s) => STATE_TAGS.includes(s))
    // Форма — завжди мутація від звичайної версії
    const origin = parseOrigin(f.origin ?? '') ?? (isForm ? 'cultivar' : undefined)
    const p1 = cell(f, 'p1') || (isForm && origin === 'cultivar' ? withoutStates(raw) : '')
    const name = shopName(raw, origin, p1)
    // Батько вже є в магазині — пишемо точно як там
    const spelled = (n: string) => byKey.get(nameKey(n))?.name.uk ?? normalizeName(n)
    const isPlain = isForm && nameKey(p1) === nameKey(withoutStates(name))
    const parent1 = p1 && isPlain ? (byKey.get(nameKey(p1))?.name.uk ?? withoutStates(name)) : p1 && spelled(p1)
    const told = nextLineage({ origin: 'hybrid', parents: [], habitat: '' }, f, BASE_GROUP)
    const plant: NewPlant = {
      key: `new__${answer.id}`,
      sig: 'new',
      hidden: dismissed.has(`new__${answer.id}`),
      answerId: answer.id,
      name,
      origin,
      parents: origin === 'natural' ? [] : [parent1, origin === 'cultivar' ? '' : spelled(cell(f, 'p2') ?? '')].filter(Boolean),
      habitat: origin === 'natural' ? normalizeHabitat(cell(f, 'habitat') ?? '') : '',
      breeder: origin === 'natural' ? '' : (cell(f, 'breeder') ?? ''),
      aliases: splitAliases(cell(f, 'aliases') ?? '').filter((a) => nameKey(a) !== nameKey(name)),
      base: origin === 'cultivar' && known(told) ? { ...told, parents: told.parents.map(spelled) } : null,
      description: cell(f, 'description') ?? '',
      price: toNumber(f.price),
      stock: toNumber(f.stock),
      source: f.source ?? '',
      note: f.note ?? '',
    }
    ;(f.price || f.stock ? plan.created : plan.related).push(plant)
  }

  // Від кого форма чи культивар, уже відомо (картка в магазині або інша рослина з відповіді) — доповнюємо його походженням
  const fresh = new Map([...plan.created, ...plan.related].map((n) => [nameKey(n.name), n]))
  for (const n of fresh.values()) {
    if (n.origin !== 'cultivar' || n.base || !n.parents[0]) continue
    const p = byKey.get(nameKey(n.parents[0]))
    const other = fresh.get(nameKey(n.parents[0]))
    const from = p ? productLineage(p) : other?.origin ? { origin: other.origin, parents: other.parents, habitat: other.habitat } : null
    if (from && known(from)) n.base = from
  }

  for (const { product, rows } of groups.values()) {
    const changes: Change[] = []
    for (const field of CHANGE_FIELDS) {
      const about = rows.filter((r) => offers(r.f, field))
      const latest = about[0]
      // Діє найновіша відповідь; уже застосоване не пропонуємо знову, навіть якщо продавчиня потім змінила поле сама
      if (!latest || latest.applied.includes(field) || latest.applied.includes(CREATED)) continue
      const diff = diffField(product, field, latest.f)
      if (!diff) continue
      const key = `${product.id}__claude_${field}`
      const sig = sigOf(diff.to)
      changes.push({ ...diff, key, field, sig, hidden: dismissed.get(key) === sig, source: latest.f.source ?? '', note: latest.f.note ?? '', answers: about.map((r) => r.id) })
    }
    if (changes.length) plan.plants.push({ product, changes })
  }
  plan.plants.sort((a, b) => a.product.name.uk.localeCompare(b.product.name.uk))
  plan.created.sort((a, b) => a.name.localeCompare(b.name))
  plan.related.sort((a, b) => a.name.localeCompare(b.name))
  return plan
}

/** Усі відповіді Claude разом із магазином (і вимкненими рослинами — щоб не створити дубль). */
export function useClaudePlan() {
  const { data: products } = useAllProducts(true)
  const { data: answers } = useOriginChecks()
  const { data: dismissals } = useFixDismissals()
  const plan = useMemo(() => (products && answers && dismissals ? planAnswers(products, answers, dismissals) : null), [products, answers, dismissals])
  const count = plan ? plan.plants.filter((p) => p.changes.some((c) => !c.hidden)).length + plan.created.filter((n) => !n.hidden).length : undefined
  return { products, answers, plan, count }
}

/* ---------- Нова рослина ---------- */

/** Те, що продавчиня може виправити перед додаванням */
export interface NewPlantDraft {
  name: string
  price: string
  stock: string
}
export const draftOf = (n: NewPlant): NewPlantDraft => ({ name: n.name, price: n.price === null ? '' : String(n.price), stock: n.stock === null ? '' : String(Math.round(n.stock)) })

/** Нова картка — прихована й не на продаж: спершу продавчиня додасть фото. `used` — зайняті id та адреси. */
export function newProduct(n: NewPlant, draft: NewPlantDraft, used: Set<string>): { id: string; data: Record<string, unknown> } {
  const name = draft.name.trim().replace(/\s+/g, ' ')
  const { base, states } = parseForms(name)
  const words = base.split(' ')
  const genus = detectGenus(base) ?? (words.length > 1 && /^\p{Lu}/u.test(words[0]) ? words[0] : '')
  const slug = slugify(name) || 'plant'
  let id = slug
  for (let i = 2; used.has(id); i++) id = `${slug}-${i}`
  used.add(id)
  return {
    id,
    data: {
      category: PLANT_CATEGORY,
      slug: id,
      name: { uk: name },
      description: { uk: n.description },
      price: Math.round((toNumber(draft.price) ?? 0) * 100),
      stock: Math.round(toNumber(draft.stock) ?? 0),
      isActive: false,
      forSale: false,
      images: [],
      genus,
      cultivarName: genus ? splitCultivar(words.slice(1).join(' ')).selection : '',
      tags: states,
      specs: [],
      aliases: n.aliases,
      ...(n.origin ? { origin: n.origin } : {}),
      parents: n.parents,
      base: n.base,
      habitat: n.habitat,
      breeder: n.breeder,
      importedFrom: 'claude',
    },
  }
}
