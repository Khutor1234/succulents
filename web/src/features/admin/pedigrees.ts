import { baseKey, familyKey, familyName, makeNameResolver, nameKey } from '../../lib/plantName'
import { PLANT_CATEGORY, STATE_TAGS } from '../../lib/plants'
import type { Product } from '../../lib/types'

/**
 * Підбірки для сторінки «Родоводи» (лише для продавця): що з колекції пов'язане між собою.
 * - трійки: усі відомі «мама × тато → дитина» — і з рослинами, яких у магазині немає (тоді лише назва);
 * - форми: та сама рослина в кількох формах (звичайна, variegata, cristata…), разом із її культиварами й «hybrid»
 *   («Echeveria chihuahuaensis», «… 'Ruby Blush'», «… variegata»; «Orion» і «Orion hybrid») — lib/plantName: familyKey;
 * - нащадки: рослина-батько й усі її діти з колекції.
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
export interface FormGroup {
  name: string
  items: Product[]
}
/** Рослина-батько й усі її відомі діти з колекції. */
export interface Family {
  parent: Product
  /** Форми самого батька з магазину: «lilacina cristata», «lilacina variegata» — показуємо поруч із ним */
  parentForms: Product[]
  children: {
    child: Product
    /** Як записаний другий батько (або порожньо). Хто з двох мама, а хто тато, — часто невідомо, тож не показуємо */
    other: string
    /** Форма дитини (variegata, cristata…): від якої рослини — «Echeveria 'Lola'». Тоді замість другого батька — «форма …» */
    formOf?: string
  }[]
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
  // Родина: рослина, її форми, культивари й «hybrid» — спершу сама рослина, далі за кількістю форм і назвою
  const plainFirst = (a: Product, b: Product) =>
    Number(nameKey(b.name.uk) === familyKey(b.name.uk, b.cultivarName)) - Number(nameKey(a.name.uk) === familyKey(a.name.uk, a.cultivarName)) ||
    forms(a).length - forms(b).length ||
    a.name.uk.localeCompare(b.name.uk)
  const byFamily = new Map<string, Product[]>()
  for (const p of plants) {
    const k = familyKey(p.name.uk, p.cultivarName)
    byFamily.set(k, [...(byFamily.get(k) ?? []), p])
  }
  for (const list of byFamily.values()) list.sort((a, b) => better(a, b) || plainFirst(a, b))
  // Батько — лише в тій самій формі, що й дитина (точний збіг фенотипу): звичайна дитина — від звичайних батьків.
  // Записано «Lola», а в колекції лише «Lola variegata» — такого батька в колекції немає.
  const formSig = (p: Product) => forms(p).join('+')
  const find = (name: string, child: Product | string) =>
    byKey.get(resolve(name))?.find((p) => formSig(p) === (typeof child === 'string' ? child : formSig(child)))
  const node = (name: string, product?: Product): PlantNode => ({ name: product?.name.uk ?? name, product })

  const trios: Trio[] = []
  const families = new Map<string, Family>()
  // Та сама трійка для різних форм дитини (Lola й Lola variegata з тими самими батьками) — показуємо раз
  const seen = new Set<string>()
  const trioSig = (child: string, names: string[]) => `${baseKey(child)}|${names.map((n) => resolve(n)).sort().join('|')}`
  // Спершу звичайні форми: трійку «Lola» з батьками показуємо замість такої ж «Lola variegata»
  for (const child of [...plants].sort((a, b) => forms(a).length - forms(b).length || better(a, b))) {
    // Мутація (відбір) — це форма своєї рослини, її показує вкладка «Форми»
    if (child.origin === 'cultivar') continue
    // Вимкнена рослина (тимчасово немає) сама трійок не дає, але як батько знаходиться — і веде на свою сторінку
    if (child.disabled) continue
    const names = (child.parents ?? []).map((x) => x.trim()).filter(Boolean)
    if (names.length === 0) continue
    const found = names.map((n) => find(n, child))
    const sig = trioSig(child.name.uk, names)
    if (seen.has(sig)) continue
    seen.add(sig)
    // «Нащадки»: дитина — до кожного батька, який є в колекції. Тут батько разом зі своїми формами,
    // тож «Lola variegata» від звичайної lilacina теж її дитина (для трійок — лише однакова форма)
    // Записано «'Deresina' variegata», а в магазині лише звичайна «'Deresina'» — теж вона
    const anyForm = (n: string) => find(n, '') ?? byKey.get(resolve(n))?.[0] ?? plants.find((p) => !p.disabled && forms(p).length === 0 && baseKey(p.name.uk) === baseKey(n))
    found.map((p, i) => p ?? anyForm(names[i])).forEach((parent, i) => {
      if (!parent || parent.id === child.id) return
      const family = families.get(parent.id) ?? { parent, parentForms: [], children: [] }
      family.children.push({ child, other: names.length === 2 ? names[1 - i] : '' })
      families.set(parent.id, family)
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

  // «Нащадки» — і форми дітей: одразу після «Lola» — «Lola variegata», «Lola cristata».
  const isForm = (p: Product) => forms(p).length > 0 && !p.disabled
  for (const family of families.values()) {
    const has = new Set(family.children.map((c) => c.child.id))
    for (const { child } of [...family.children]) {
      for (const f of plants) {
        if (has.has(f.id) || !isForm(f) || baseKey(f.name.uk) !== baseKey(child.name.uk)) continue
        has.add(f.id)
        family.children.push({ child: f, other: '', formOf: child.name.uk })
      }
    }
  }
  // Форма, звичайної версії якої в магазині немає, але відомі її батьки (блок «Походження …» у картці форми):
  // «Lola variegata» — у нащадках lilacina, з підписом «форма Echeveria 'Lola'»
  for (const f of plants) {
    const plain = f.parents?.[0]?.trim()
    const names = (f.base?.origin === 'hybrid' ? f.base.parents : []).map((x) => x.trim()).filter(Boolean)
    if (f.origin !== 'cultivar' || !isForm(f) || !plain || names.length === 0 || find(plain, '')) continue
    names.forEach((n, i) => {
      const parent = find(n, '')
      if (!parent || parent.id === f.id) return
      const family = families.get(parent.id) ?? { parent, parentForms: [], children: [] }
      if (family.children.some((c) => c.child.id === f.id)) return
      family.children.push({ child: f, other: names.length === 2 ? names[1 - i] : '', formOf: plain })
      families.set(parent.id, family)
    })
  }

  // Форми батька — разом із ним: «lilacina variegata» (батько variegata-дітей) зливаємо в родину звичайної «lilacina»,
  // а її форми показуємо біля неї. Звичайної в магазині немає — форма лишається окремим батьком.
  for (const family of [...families.values()]) {
    if (forms(family.parent).length === 0) continue
    const plain = [...families.values()].find((f) => forms(f.parent).length === 0 && baseKey(f.parent.name.uk) === baseKey(family.parent.name.uk))
    if (!plain) continue
    for (const c of family.children) if (!plain.children.some((x) => x.child.id === c.child.id)) plain.children.push(c)
    families.delete(family.parent.id)
  }
  for (const family of families.values()) {
    const k = baseKey(family.parent.name.uk)
    family.parentForms = plants
      .filter((p) => p.id !== family.parent.id && isForm(p) && baseKey(p.name.uk) === k)
      .sort((a, b) => forms(a).length - forms(b).length || a.name.uk.localeCompare(b.name.uk))
  }

  const formGroups: FormGroup[] = []
  for (const all of byFamily.values()) {
    const items = all.filter((p) => !p.disabled)
    // Потрібні справді різні рослини родини, а не просто кілька однакових товарів
    if (new Set(items.map((p) => nameKey(p.name.uk))).size < 2) continue
    const sorted = [...items].sort(plainFirst)
    // Заголовок — сама рослина без форм, культивару й hybrid: «Echeveria chihuahuaensis», а не «… 'Ruby Blush'»
    formGroups.push({ name: familyName(sorted[0].name.uk, sorted[0].cultivarName), items: sorted })
  }

  const byName = (a: FormGroup, b: FormGroup) => a.name.localeCompare(b.name)
  // Трійки: спершу повні (усі троє в магазині), далі — за назвою дитини
  const missing = (x: Trio) => [x.child, ...x.parents].filter((n) => !n.product).length
  const trioOrder = (a: Trio, b: Trio) => missing(a) - missing(b) || a.child.name.localeCompare(b.child.name)
  // Спершу ті, в кого найбільше дітей; діти — за абеткою, форма — одразу після своєї рослини
  // («Lola», «Lola variegata»): сортуємо за назвою без форм, звичайна — першою
  const childOrder = (a: Family['children'][number], b: Family['children'][number]) =>
    baseKey(a.child.name.uk).localeCompare(baseKey(b.child.name.uk)) || forms(a.child).length - forms(b.child).length || a.child.name.uk.localeCompare(b.child.name.uk)
  const plantsOf = (f: Family) => new Set(f.children.map((c) => baseKey(c.child.name.uk))).size
  const familyList = [...families.values()]
    .map((f) => ({ ...f, children: f.children.sort(childOrder) }))
    .sort((a, b) => plantsOf(b) - plantsOf(a) || a.parent.name.uk.localeCompare(b.parent.name.uk))
  return { trios: trios.sort(trioOrder), formGroups: formGroups.sort(byName), families: familyList }
}
