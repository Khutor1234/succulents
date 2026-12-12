import { baseKey, makeNameResolver, nameKey, withoutStates } from '../../lib/plantName'
import { PLANT_CATEGORY, STATE_TAGS } from '../../lib/plants'
import type { Product } from '../../lib/types'

/**
 * «Сімейне дерево» (Родоводи): усі зв'язки між рослинами колекції — гібрид від батьків, відбір чи мутація «від»,
 * форма від звичайної версії. Рослини, яких у магазині немає, — пунктирні вузли (з них можна створити картку).
 * Форми рослини — усередині неї. На сторінці — картка навколо однієї рослини: батьки (і їхні батьки), вона, діти;
 * натиснули на іншу рослину — вона стає в центр (FamilyTreeExplorer).
 */
export type EdgeKind = 'hybrid' | 'selection' | 'form'
interface TreeEdge {
  from: string
  to: string
  kind: EdgeKind
}
interface TreeNode {
  key: string
  name: string
  product?: Product
  prefill?: { origin?: string; parents?: string[]; habitat?: string }
}
/** Рослина в дереві (звичайна версія) з її формами; немає в магазині — без product (пунктирна, «Створити»). */
export interface Unit extends TreeNode {
  forms: { key: string; name: string; product?: Product }[]
}
/** Зв'язок з батьком чи дитиною: гібрид або відбір / мутація «від». */
export interface Relation {
  key: string
  kind: 'hybrid' | 'selection'
}
export interface PlantGraph {
  units: Map<string, Unit>
  parents: Map<string, Relation[]>
  children: Map<string, Relation[]>
  /** Рослини, у яких є хоч якийсь зв'язок, — спершу найбільші родини */
  top: string[]
}

const forms = (p: Product) => STATE_TAGS.filter((t) => p.tags?.includes(t))
const better = (a: Product, b: Product) => Number(!!a.disabled) - Number(!!b.disabled) || Number(b.isActive) - Number(a.isActive) || forms(a).length - forms(b).length

export function buildPlantGraph(products: Product[]): PlantGraph {
  const plants = products.filter((p) => p.category === PLANT_CATEGORY)
  const byKey = new Map<string, Product[]>()
  for (const p of plants) {
    const k = nameKey(p.name.uk)
    byKey.set(k, [...(byKey.get(k) ?? []), p])
  }
  for (const list of byKey.values()) list.sort(better)
  const resolve = makeNameResolver([...byKey.keys()])

  const nodes = new Map<string, TreeNode>()
  const node = (name: string) => {
    const key = resolve(name)
    let n = nodes.get(key)
    if (!n) {
      const product = byKey.get(key)?.[0]
      n = { key, name: product?.name.uk ?? name.trim(), product }
      nodes.set(key, n)
    }
    return n
  }
  const edges = new Map<string, TreeEdge>()
  const link = (from: string, to: Product | string, kind: EdgeKind) => {
    const a = node(from).key
    const b = typeof to === 'string' ? node(to).key : node(to.name.uk).key
    if (a === b || edges.has(`${a}|${b}`) || edges.has(`${b}|${a}`)) return
    edges.set(`${a}|${b}`, { from: a, to: b, kind })
  }
  const fromKind = (src: string, child: string): EdgeKind => (baseKey(src) === baseKey(child) ? 'form' : 'selection')

  for (const p of plants) {
    // Вимкнена рослина (тимчасово немає) може бути батьком, але сама гілок не дає — як і в «Нащадках»
    if (p.disabled) continue
    const name = p.name.uk
    const names = (p.parents ?? []).map((x) => x.trim()).filter(Boolean)
    if (p.origin === 'cultivar' && names[0]) {
      link(names[0], p, fromKind(names[0], name))
      // Звичайної версії в магазині немає — її батьки з блоку «Походження …» цієї форми
      const plain = node(names[0])
      const bp = (p.base?.parents ?? []).map((x) => x.trim()).filter(Boolean)
      if (!plain.product && p.base) {
        plain.prefill ??= { origin: p.base.origin, parents: bp, habitat: p.base.habitat }
        if (p.base.origin === 'cultivar' && bp[0]) link(bp[0], names[0], fromKind(bp[0], names[0]))
        else bp.forEach((x) => link(x, names[0], 'hybrid'))
      }
    } else if (names.length && forms(p).length) {
      // Форма з батьками в картці («'Lola' variegata» = lilacina × Deresina): батьки — у звичайної версії, від неї — форма
      const plain = withoutStates(name)
      if (!node(plain).product) names.forEach((x) => link(x, plain, 'hybrid'))
      link(plain, p, 'form')
    } else if (names.length) {
      names.forEach((x) => link(x, p, 'hybrid'))
    } else if (forms(p).length) {
      // Форма без «Від» — усе одно від звичайної версії
      link(withoutStates(name), p, 'form')
    }
  }

  // Рослина-вузол дерева — звичайна версія; її форми (variegata, cristata, monstrose) — усередині неї, а не окремими вузлами.
  // Звичайної в магазині немає — пунктирна з тією ж назвою без форм.
  const unitOf = (k: string) => {
    const n = nodes.get(k)!
    const plain = withoutStates(n.name)
    return plain === n.name ? k : node(plain).key
  }
  for (const k of [...nodes.keys()]) unitOf(k)
  const units = new Map<string, Unit>()
  for (const n of nodes.values()) {
    const u = unitOf(n.key)
    if (u === n.key) units.set(u, { ...n, forms: units.get(u)?.forms ?? [] })
  }
  for (const n of nodes.values()) {
    const u = unitOf(n.key)
    if (u !== n.key) units.get(u)!.forms.push({ key: n.key, name: n.name, product: n.product })
  }
  // Форми — з тих, що є в магазині (а не лише згадані): усі форми звичайної версії
  for (const p of plants) {
    if (p.disabled || !forms(p).length) continue
    const u = unitOf(node(p.name.uk).key)
    const list = units.get(u)!.forms
    if (!list.some((f) => f.key === nameKey(p.name.uk) || f.product?.id === p.id)) list.push({ key: nameKey(p.name.uk), name: p.name.uk, product: p })
  }
  for (const u of units.values()) u.forms.sort((a, b) => Number(!b.product) - Number(!a.product) || a.name.localeCompare(b.name))

  const parents = new Map<string, Relation[]>()
  const children = new Map<string, Relation[]>()
  for (const e of edges.values()) {
    const a = unitOf(e.from)
    const b = unitOf(e.to)
    if (a === b) continue
    const kind = e.kind === 'form' ? 'selection' : e.kind
    if (!parents.get(b)?.some((r) => r.key === a)) parents.set(b, [...(parents.get(b) ?? []), { key: a, kind }])
    if (!children.get(a)?.some((r) => r.key === b)) children.set(a, [...(children.get(a) ?? []), { key: b, kind }])
  }
  // Для «Створити»: що відомо про пунктирну рослину з її батьків
  for (const u of units.values()) {
    if (u.product || u.prefill) continue
    const up = parents.get(u.key) ?? []
    const names = up.map((r) => units.get(r.key)!.name)
    if (up.some((r) => r.kind === 'hybrid')) u.prefill = { origin: 'hybrid', parents: names.slice(0, 2) }
    else if (up[0]) u.prefill = { origin: 'cultivar', parents: names.slice(0, 1) }
  }
  // Рослини з будь-яким зв'язком (батьки, діти чи форми) — спершу ті, в кого найбільша родина
  const size = (k: string) => (parents.get(k)?.length ?? 0) + (children.get(k)?.length ?? 0)
  const top = [...units.values()]
    .filter((u) => size(u.key) > 0 || u.forms.length > 0)
    .sort((a, b) => size(b.key) - size(a.key) || b.forms.length - a.forms.length || Number(!a.product) - Number(!b.product) || a.name.localeCompare(b.name))
    .map((u) => u.key)
  return { units, parents, children, top }
}
