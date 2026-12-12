import { baseKey, makeNameResolver, nameKey, withoutStates } from '../../lib/plantName'
import { PLANT_CATEGORY, STATE_TAGS } from '../../lib/plants'
import type { Product } from '../../lib/types'

/**
 * «Сімейне дерево» (Родоводи): усі зв'язки між рослинами колекції — гібрид від батьків, відбір чи мутація «від»,
 * форма від звичайної версії. Рослини, яких у магазині немає, — пунктирні вузли (з них можна створити картку).
 * Дерево розірване: природні види не мають батьків, тож кожен окремий шматок зв'язаних рослин — своє дерево.
 */
export type EdgeKind = 'hybrid' | 'selection' | 'form'
export interface TreeNode {
  key: string
  name: string
  product?: Product
  /** Для пунктирного вузла — що відомо про походження (для «Створити») */
  prefill?: { origin?: string; parents?: string[]; habitat?: string }
  /** Ряд (покоління) і місце в ряду — лише для малювання */
  row: number
  col: number
}
export interface TreeEdge {
  from: string
  to: string
  kind: EdgeKind
}
export interface Tree {
  key: string
  nodes: TreeNode[]
  edges: TreeEdge[]
  /** Скільки місць у найширшому ряду і скільки рядів */
  width: number
  rows: number
}

const forms = (p: Product) => STATE_TAGS.filter((t) => p.tags?.includes(t))
const better = (a: Product, b: Product) => Number(!!a.disabled) - Number(!!b.disabled) || Number(b.isActive) - Number(a.isActive) || forms(a).length - forms(b).length

export function buildFamilyTrees(products: Product[]): Tree[] {
  const plants = products.filter((p) => p.category === PLANT_CATEGORY)
  const byKey = new Map<string, Product[]>()
  for (const p of plants) {
    const k = nameKey(p.name.uk)
    byKey.set(k, [...(byKey.get(k) ?? []), p])
  }
  for (const list of byKey.values()) list.sort(better)
  const resolve = makeNameResolver([...byKey.keys()])

  const nodes = new Map<string, Omit<TreeNode, 'row' | 'col'>>()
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

  // Записано батьком «'Deresina' variegata», а в магазині лише звичайна — пунктирна форма від звичайної
  for (const n of [...nodes.values()]) {
    const plain = withoutStates(n.name)
    if (!n.product && plain !== n.name) link(plain, n.name, 'form')
  }

  // Шматки зв'язаних рослин (union-find); окремі рослини без зв'язків не показуємо
  const up = new Map<string, string>()
  const root = (k: string): string => {
    const r = up.get(k) ?? k
    if (r === k) return k
    const top = root(r)
    up.set(k, top)
    return top
  }
  for (const e of edges.values()) up.set(root(e.from), root(e.to))
  const groups = new Map<string, string[]>()
  for (const e of edges.values()) {
    for (const k of [e.from, e.to]) {
      const r = root(k)
      const list = groups.get(r) ?? []
      if (!list.includes(k)) list.push(k)
      groups.set(r, list)
    }
  }

  const trees: Tree[] = []
  for (const keys of groups.values()) {
    const own = [...edges.values()].filter((e) => keys.includes(e.from))
    trees.push(layout(keys.map((k) => nodes.get(k)!), own))
  }
  // Спершу найбільші дерева
  return trees.sort((a, b) => b.nodes.length - a.nodes.length || a.nodes[0].name.localeCompare(b.nodes[0].name))
}

/** Розкладка по поколіннях: батьки вище за дітей, порядок у ряду — щоб лінії менше перетиналися. */
function layout(list: Omit<TreeNode, 'row' | 'col'>[], edges: TreeEdge[]): Tree {
  const parents = new Map<string, string[]>()
  const children = new Map<string, string[]>()
  for (const e of edges) {
    parents.set(e.to, [...(parents.get(e.to) ?? []), e.from])
    children.set(e.from, [...(children.get(e.from) ?? []), e.to])
  }
  // Покоління — найдовший шлях від предків (захист від помилкових кіл у даних)
  const depth = new Map<string, number>()
  const busy = new Set<string>()
  const depthOf = (k: string): number => {
    const known = depth.get(k)
    if (known !== undefined) return known
    if (busy.has(k)) return 0
    busy.add(k)
    const d = Math.max(-1, ...(parents.get(k) ?? []).map(depthOf)) + 1
    busy.delete(k)
    depth.set(k, d)
    return d
  }
  list.forEach((n) => depthOf(n.key))
  // Предок, чия єдина дитина глибоко внизу, — одразу над нею, а не у верхньому ряду
  for (const n of list) {
    if (parents.get(n.key)?.length) continue
    const kids = children.get(n.key) ?? []
    if (kids.length) depth.set(n.key, Math.min(...kids.map((k) => depth.get(k)!)) - 1)
  }
  const min = Math.min(...list.map((n) => depth.get(n.key)!))
  const rows: string[][] = []
  for (const n of [...list].sort((a, b) => a.name.localeCompare(b.name))) {
    const d = depth.get(n.key)! - min
    ;(rows[d] ??= []).push(n.key)
  }
  for (let i = 0; i < rows.length; i++) rows[i] ??= []

  // Кілька проходів «вниз і вгору»: місце в ряду — середнє місць батьків (дітей)
  const pos = new Map<string, number>()
  const place = () => rows.forEach((r) => r.forEach((k, i) => pos.set(k, i - (r.length - 1) / 2)))
  place()
  const avg = (ks: string[] | undefined, own: number) => {
    const xs = (ks ?? []).map((k) => pos.get(k)!).filter((x) => x !== undefined)
    return xs.length ? xs.reduce((s, x) => s + x, 0) / xs.length : own
  }
  for (let pass = 0; pass < 4; pass++) {
    const order = pass % 2 === 0 ? rows.keys() : [...rows.keys()].reverse()
    for (const i of order) {
      const by = pass % 2 === 0 ? parents : children
      rows[i].sort((a, b) => avg(by.get(a), pos.get(a)!) - avg(by.get(b), pos.get(b)!))
      rows[i].forEach((k, j) => pos.set(k, j - (rows[i].length - 1) / 2))
    }
  }
  const width = Math.max(...rows.map((r) => r.length))
  const nodes: TreeNode[] = []
  rows.forEach((r, row) => r.forEach((k, j) => nodes.push({ ...list.find((n) => n.key === k)!, row, col: j + (width - r.length) / 2 })))
  // Для «Створити»: що відомо з ліній до пунктирного вузла
  for (const n of nodes) {
    if (n.product || n.prefill) continue
    const into = edges.filter((e) => e.to === n.key)
    const names = into.map((e) => nodes.find((x) => x.key === e.from)!.name)
    if (into.some((e) => e.kind === 'hybrid')) n.prefill = { origin: 'hybrid', parents: names.slice(0, 2) }
    else if (into[0]?.kind === 'selection') n.prefill = { origin: 'cultivar', parents: names.slice(0, 1) }
  }
  return { key: nodes.map((n) => n.key).sort()[0], nodes, edges, width, rows: rows.length }
}
