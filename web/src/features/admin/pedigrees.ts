import { baseKey, familyKey, makeNameResolver, nameKey, withoutStates } from '../../lib/plantName'
import { PLANT_CATEGORY, STATE_TAGS } from '../../lib/plants'
import type { Product } from '../../lib/types'

/**
 * Підбірки для сторінки «Родоводи» (лише для продавця): що з колекції пов'язане між собою.
 * - трійки: усі відомі «мама × тато → дитина» — і з рослинами, яких у магазині немає (тоді лише назва);
 * - нащадки: рослина-батько й усе, що від неї пішло: спершу її власні форми (variegata, cristata, monstrose),
 *   далі відбори й культивари від неї («agavoides 'Maria'»), далі гібриди; у кожної дитини — її форми.
 *   Вкладку «Форми» прибрано (08.12.2026): форми рослини тепер тут. Немає звичайної версії в магазині —
 *   батько пунктирною карткою з плюсиком «Створити».
 * Назви батьків зіставляються з товарами без огляду на лапки, регістр і дрібні описки (lib/plantName).
 */
/** Рослина в трійці: товар з магазину або лише назва (такої рослини в магазині немає). */
export interface PlantNode {
  name: string
  product?: Product
}
export interface Trio {
  key: string
  child: PlantNode
  parents: [PlantNode, PlantNode]
}
/** Дитина батька разом із її формами: «Echeveria 'Blue Surprise'» → «… variegata». */
export interface FamilyGroup {
  child: Product
  /** Гібрид — як записаний другий батько (або порожньо); хто з двох мама, а хто тато, часто невідомо */
  other: string
  /** selection — відбір чи мутація від батька (культивар), hybrid — гібрид */
  kind: 'selection' | 'hybrid'
  /** Сама дитина — форма, звичайної версії якої в магазині немає («Lola variegata»): від якої рослини */
  formOf?: string
  /**
   * Звичайної версії дитини в магазині немає («'Casio' variegata» без «'Casio'», «Orion hybrid» без «Orion») —
   * на сторінці пунктирна картка з плюсиком «Створити» (з відомим походженням), стрілкою від неї — сама дитина й решта
   */
  missing?: { name: string; origin?: string; parents?: string[]; habitat?: string }
  /** Що пішло від цієї дитини: її форми, культивари («'Champagne Watermelon' variegata») і «hybrid» («Orion hybrid»); на сторінці — стрілкою від неї */
  derived: Derived[]
}
/** Похідна рослина: form — та сама рослина в іншій формі, selection — культивар (відбір), hybrid — «… hybrid» */
export interface Derived {
  p: Product
  kind: 'form' | 'selection' | 'hybrid'
}
/** Рослина-батько (або лише назва, якщо її в магазині немає), її форми й усі діти з колекції. */
export interface Family {
  key: string
  parent: PlantNode
  /** Форми самого батька: «lilacina cristata», «lilacina variegata» — перші нащадки */
  forms: Product[]
  groups: FamilyGroup[]
}

const forms = (p: Product) => STATE_TAGS.filter((t) => p.tags?.includes(t))
// Серед однакових назв — спершу показаний товар і звичайна форма
const better = (a: Product, b: Product) => Number(b.isActive) - Number(a.isActive) || forms(a).length - forms(b).length

export function buildPedigrees(products: Product[]) {
  const plants = products.filter((p) => p.category === PLANT_CATEGORY)
  const byKey = new Map<string, Product[]>()
  for (const p of plants) {
    const k = nameKey(p.name.uk)
    byKey.set(k, [...(byKey.get(k) ?? []), p])
  }
  for (const list of byKey.values()) list.sort(better)
  const resolve = makeNameResolver([...byKey.keys()])
  // Батько — лише в тій самій формі, що й дитина (точний збіг фенотипу): звичайна дитина — від звичайних батьків.
  // Записано «Lola», а в колекції лише «Lola variegata» — такого батька в колекції немає.
  const formSig = (p: Product) => forms(p).join('+')
  const find = (name: string, child: Product | string) =>
    byKey.get(resolve(name))?.find((p) => formSig(p) === (typeof child === 'string' ? child : formSig(child)))
  const node = (name: string, product?: Product): PlantNode => ({ name: product?.name.uk ?? name, product })

  const trios: Trio[] = []
  const isForm = (p: Product) => forms(p).length > 0 && !p.disabled
  // Звичайна версія рослини в магазині (без форм) — за назвою без форм
  const plainOf = (name: string) =>
    plants.filter((p) => forms(p).length === 0 && baseKey(p.name.uk) === baseKey(name)).sort(better)[0]
  // Записано «'Deresina' variegata», а в магазині лише звичайна «'Deresina'» — теж вона
  const anyForm = (n: string) => find(n, '') ?? plainOf(n) ?? byKey.get(resolve(n))?.[0]

  // Родини — за звичайною версією батька; немає її в магазині — за назвою без форм (пунктирна картка)
  type Entry = Omit<FamilyGroup, 'derived'>
  const families = new Map<string, { key: string; parent: PlantNode; direct: Map<string, Entry> }>()
  const familyOf = (parent: Product | undefined, name: string) => {
    const plain = parent && forms(parent).length === 0 ? parent : plainOf(parent?.name.uk ?? name)
    const key = plain ? plain.id : `name:${baseKey(name)}`
    let f = families.get(key)
    if (!f) {
      f = { key, parent: plain ? node(plain.name.uk, plain) : node(withoutStates(name)), direct: new Map() }
      families.set(key, f)
    }
    return f
  }
  const addChild = (parent: Product | undefined, name: string, e: Entry) => {
    const f = familyOf(parent, name)
    if (f.parent.product?.id === e.child.id || baseKey(e.child.name.uk) === baseKey(f.parent.name)) return
    if (!f.direct.has(e.child.id)) f.direct.set(e.child.id, e)
  }

  // Та сама трійка для різних форм дитини (Lola й Lola variegata з тими самими батьками) — показуємо раз
  const seen = new Set<string>()
  const trioSig = (child: string, names: string[]) => `${baseKey(child)}|${names.map((n) => resolve(n)).sort().join('|')}`
  // Спершу звичайні форми: трійку «Lola» з батьками показуємо замість такої ж «Lola variegata»
  for (const child of [...plants].sort((a, b) => forms(a).length - forms(b).length || better(a, b))) {
    // Відбір чи мутація — не гібрид: такі рослини окремо, нижче (відбори й форми батька)
    if (child.origin === 'cultivar') continue
    // Вимкнена рослина (тимчасово немає) сама трійок не дає, але як батько знаходиться — і веде на свою сторінку
    if (child.disabled) continue
    const names = (child.parents ?? []).map((x) => x.trim()).filter(Boolean)
    if (names.length === 0) continue
    const found = names.map((n) => find(n, child))
    const sig = trioSig(child.name.uk, names)
    if (seen.has(sig)) continue
    seen.add(sig)
    // «Нащадки»: дитина — до кожного батька, який є в колекції, в будь-якій його формі
    // («Lola variegata» від звичайної lilacina — теж її дитина; для трійок — лише однакова форма)
    names.forEach((n, i) => {
      const parent = found[i] ?? anyForm(n)
      if (parent) addChild(parent, n, { child, other: names.length === 2 ? names[1 - i] : '', kind: 'hybrid' })
    })
    // Трійка — коли записані обидва батьки, навіть якщо їх (чи когось одного) у магазині немає
    if (names.length === 2 && found.every((p) => p?.id !== child.id)) {
      trios.push({ key: sig, child: node(child.name.uk, child), parents: [node(names[0], found[0]), node(names[1], found[1])] })
    }
  }
  // Походження звичайної версії з картки форми: «Lola variegata» — від «Lola», а та — lilacina × derenbergii.
  // Самої «Lola» в магазині може й не бути — тоді трійка з її назвою.
  for (const p of [...plants].sort(better)) {
    const plain = p.parents?.[0]?.trim()
    const names = (p.base?.origin === 'hybrid' ? p.base.parents : []).map((x) => x.trim()).filter(Boolean)
    if (p.origin !== 'cultivar' || !plain || names.length !== 2) continue
    const sig = trioSig(plain, names)
    if (seen.has(sig)) continue
    seen.add(sig)
    trios.push({ key: sig, child: node(plain, find(plain, '')), parents: [node(names[0], find(names[0], '')), node(names[1], find(names[1], ''))] })
  }

  // Відбори й культивари від рослини («Від» у картці): «agavoides 'Maria'» — дитина agavoides.
  // Форма самої рослини («lilacina variegata» від lilacina) — не дитина, а форма батька (нижче)
  for (const c of plants) {
    const src = c.parents?.[0]?.trim()
    if (c.disabled || c.origin !== 'cultivar' || !src || baseKey(c.name.uk) === baseKey(src)) continue
    addChild(anyForm(src), src, { child: c, other: '', kind: 'selection' })
  }
  // Форма, звичайної версії якої в магазині немає, але відомі її батьки (блок «Походження …» у картці форми):
  // «Lola variegata» — у нащадках lilacina, з підписом «форма Echeveria 'Lola'»
  for (const f of plants) {
    const plain = f.parents?.[0]?.trim()
    const names = (f.base?.origin === 'hybrid' ? f.base.parents : []).map((x) => x.trim()).filter(Boolean)
    if (f.origin !== 'cultivar' || !isForm(f) || !plain || names.length === 0 || plainOf(plain)) continue
    names.forEach((n, i) => {
      const parent = anyForm(n)
      if (parent) addChild(parent, n, { child: f, other: names.length === 2 ? names[1 - i] : '', kind: 'hybrid', formOf: plain })
    })
  }
  // Рослина з формами — своя родина (замість колишньої вкладки «Форми»): «Echeveria 'Kim'» → cristata, variegata;
  // звичайної версії в магазині немає — пунктирна картка з її назвою
  for (const f of plants) {
    if (!isForm(f)) continue
    const src = f.origin === 'cultivar' && f.parents?.[0]?.trim()
    familyOf(undefined, src && baseKey(src) === baseKey(f.name.uk) ? src : f.name.uk)
  }

  // Родина назви (як колишня вкладка «Форми», lib/plantName familyKey): форми, культивари в лапках і «hybrid».
  // Лише коли сама рослина — корінь родини: у культивару «'Ruby Blush'» родина — це його вид, а не він
  const famKey = (p: Product) => familyKey(p.name.uk, p.cultivarName)
  const isRoot = (p: Product) => nameKey(p.name.uk) === famKey(p)
  const kindOf = (p: Product, head: string): Derived['kind'] =>
    baseKey(p.name.uk) === baseKey(head) ? 'form' : p.tags?.includes('hybridName') || /hybrid/i.test(p.name.uk) ? 'hybrid' : 'selection'
  const derivedOf = (head: Product): Derived[] =>
    (isRoot(head)
      ? plants.filter((p) => !p.disabled && p.id !== head.id && famKey(p) === famKey(head))
      : formsOf(head.name.uk, head.id)
    )
      .map((p) => ({ p, kind: kindOf(p, head.name.uk) }))
      .sort((a, b) => Number(a.kind !== 'form') - Number(b.kind !== 'form') || a.p.name.uk.localeCompare(b.p.name.uk))

  const formsOf = (name: string, except?: string) =>
    plants.filter((p) => isForm(p) && p.id !== except && baseKey(p.name.uk) === baseKey(name)).sort((a, b) => forms(a).length - forms(b).length || a.name.uk.localeCompare(b.name.uk))
  const rank = { selection: 0, hybrid: 1 }
  const familyList: Family[] = []
  for (const { key, parent, direct } of families.values()) {
    // Культивари й «hybrid» самого батька теж його діти, навіть якщо «Від» у картці не вписано
    if (parent.product && isRoot(parent.product)) {
      for (const d of derivedOf(parent.product)) {
        if (d.kind !== 'form' && !direct.has(d.p.id)) direct.set(d.p.id, { child: d.p, other: '', kind: d.kind === 'hybrid' ? 'hybrid' : 'selection' })
      }
    }
    // Діти однієї рослини в різних формах — одна група: спершу звичайна (або найпростіша форма), далі її форми
    const byBase = new Map<string, Entry[]>()
    for (const e of direct.values()) {
      const k = baseKey(e.child.name.uk)
      byBase.set(k, [...(byBase.get(k) ?? []), e])
    }
    const all: FamilyGroup[] = [...byBase.values()].map((list) => {
      const first = [...list].sort((a, b) => forms(a.child).length - forms(b.child).length || better(a.child, b.child))[0]
      // Звичайна версія є в магазині, але сама «Від» не вписала — усе одно вона голова групи
      const plain = forms(first.child).length ? plainOf(first.child.name.uk) : undefined
      const head = plain && !plain.disabled ? { ...first, child: plain, formOf: undefined } : first
      if (forms(head.child).length) {
        // Лише форма — звичайна версія пунктиром, від неї стрілкою ця форма й інші
        const name = head.formOf ?? withoutStates(head.child.name.uk)
        const b = head.child.base
        return {
          ...head,
          formOf: undefined,
          missing: { name, origin: b?.origin, parents: b?.parents, habitat: b?.habitat },
          derived: [head.child, ...formsOf(head.child.name.uk, head.child.id)].map((p) => ({ p, kind: 'form' as const })),
        }
      }
      // «Orion hybrid», а самої «Orion» немає — так само
      const root = head.child.name.uk.replace(/s+hybrid/i, '').trim()
      if (root !== head.child.name.uk && baseKey(root) !== baseKey(parent.name) && !byKey.has(nameKey(root))) {
        return { ...head, missing: { name: root }, derived: [{ p: head.child, kind: 'hybrid' as const }, ...derivedOf(head.child)] }
      }
      return { ...head, derived: derivedOf(head.child) }
    })
    // Дитина, що вже стоїть стрілкою в іншої дитини («Orion hybrid» у «Orion»), окремою групою не показується
    const nested = new Set(all.flatMap((g) => g.derived.filter((d) => d.p.id !== g.child.id).map((d) => d.p.id)))
    const groups = all.filter((g) => !nested.has(g.child.id))
    groups.sort((a, b) => rank[a.kind] - rank[b.kind] || baseKey(a.child.name.uk).localeCompare(baseKey(b.child.name.uk)))
    const own = formsOf(parent.name, parent.product?.id)
    // Як колишня вкладка «Форми»: потрібні хоч дві різні рослини — звичайної в магазині немає й лише одна форма — нема що показувати
    if (groups.length === 0 && own.length < (parent.product ? 1 : 2)) continue
    familyList.push({ key, parent, forms: own, groups })
  }

  // Трійки: спершу повні (усі троє в магазині), далі — за назвою дитини
  const missing = (x: Trio) => [x.child, ...x.parents].filter((n) => !n.product).length
  const trioOrder = (a: Trio, b: Trio) => missing(a) - missing(b) || a.child.name.localeCompare(b.child.name)
  // Спершу ті, в кого найбільше дітей (різних рослин), далі — з формами, далі за назвою
  familyList.sort(
    (a, b) =>
      b.groups.length - a.groups.length ||
      b.forms.length - a.forms.length ||
      Number(!a.parent.product) - Number(!b.parent.product) ||
      a.parent.name.localeCompare(b.parent.name),
  )
  return { trios: trios.sort(trioOrder), families: familyList }
}
