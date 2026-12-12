import { ArrowDown, ArrowRight, Network, Plus, TreeDeciduous, UsersRound, X, Equal, type LucideIcon } from 'lucide-react'
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { SmallImage } from '../../shared/ui'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import type { Product } from '../../lib/types'
import { nameKey } from '../../lib/plantName'
import { PLANT_CATEGORY } from '../../lib/plants'
import { useHere } from '../../shared/navigation'
import { useAllProducts } from './api'
import { buildFamilyTrees, type EdgeKind, type Tree } from './familyTree'
import { buildPedigrees, type Family, type PlantNode } from './pedigrees'
import { useTab } from './TabBar'

// «Батько й дитина» прибрано: ті самі пари вже є в «Нащадках» (батько і всі його діти).
// «Форми» прибрано 08.12.2026: форми рослини — перші нащадки в «Нащадках» (стара адреса ?view=forms веде туди)
const TABS = ['trios', 'families', 'tree'] as const
type Tab = (typeof TABS)[number]
const TAB_ICONS: Record<Tab, LucideIcon> = { trios: UsersRound, families: Network, tree: TreeDeciduous }
// «Нащадки»: ширина картки — однакова для рослини-батька і кожної дитини
// Розмір фото рослини — однаковий на всіх трьох вкладках (--w задано на всю сторінку «Родоводів»)
const FAMILY_CARD = 'w-(--w) shrink-0'

/**
 * «Родоводи» — вкладка «Аналітики» (/admin/analytics?tab=pedigrees): підбірки з колекції — мама × тато → дитина,
 * рослина-батько → усі її діти, та сама рослина в різних формах. Вкладка всередині — в адресі (?view=families).
 */
export function PedigreesPage() {
  const { t } = useTranslation()
  // Разом із вимкненими: батько, якого тимчасово немає, — посилання на його сторінку, а не «Створити»
  const { data, isLoading, isError } = useAllProducts(true)
  const [picked, setTab] = useTab<Tab>(TABS, 'view')
  const [params] = useSearchParams()
  const tab: Tab = params.get('view') === 'forms' ? 'families' : picked
  const [search, setSearch] = useState('')
  const all = useMemo(() => buildPedigrees(data ?? []), [data])
  const allTrees = useMemo(() => buildFamilyTrees(data ?? []), [data])

  const q = nameKey(search.trim())
  const has = (...names: string[]) => !q || names.some((n) => nameKey(n).includes(q))
  const trios = all.trios.filter((x) => has(...[x.child, ...x.parents].map((n) => n.name)))
  const families = all.families.filter((f) =>
    has(f.parent.name, ...[...f.forms, ...f.groups.flatMap((g) => [g.child, ...g.derived.map((d) => d.p)])].map((p) => p.name.uk)),
  )
  const trees = allTrees.filter((x) => has(...x.nodes.map((n) => n.name)))
  const counts: Record<Tab, number> = { trios: trios.length, families: families.length, tree: trees.length }

  return (
    // --w — розмір фото рослини на всіх вкладках: телефон / планшет / комп'ютер (найбільший — як були «Форми»)
    <div className="space-y-5 [--w:7.5rem] sm:[--w:9.5rem] lg:[--w:11rem]">
      <p className="text-sand-700">{t('admin.pedigrees.intro')}</p>

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex w-full rounded-2xl bg-sand-200 p-1 sm:w-auto" role="tablist" aria-label={t('admin.pedigrees.title')}>
          {TABS.map((id) => {
            const Icon = TAB_ICONS[id]
            return (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 rounded-xl px-2 text-center text-sm leading-tight font-bold transition-colors sm:flex-none sm:px-4 ${
                  tab === id ? 'bg-brand-600 text-sand-50 shadow-sm' : 'text-sand-700 hover:text-ink'
                }`}
              >
                <Icon size={16} strokeWidth={2.25} className="hidden shrink-0 sm:block" aria-hidden />
                {t(`admin.pedigrees.tabs.${id}`)}
                {data && <span className="tabular-nums opacity-75">{counts[id]}</span>}
              </button>
            )
          })}
        </div>
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          enterKeyHint="search"
          placeholder={t('admin.pedigrees.search')}
          aria-label={t('admin.pedigrees.search')}
          className="min-w-0 flex-1 basis-56 rounded-xl border-2 border-sand-200 bg-sand-50 px-3.5 py-2 focus:border-brand-500 focus:outline-none"
        />
      </div>

      <p className="text-sm text-sand-700">
        {t(`admin.pedigrees.hints.${tab}`)}
        {tab === 'trios' && <span className="mt-1 block">{t('admin.pedigrees.sameFormHint')}</span>}
      </p>

      {isLoading && <p className="text-sand-700">{t('loading')}</p>}
      {isError && <p className="text-red-700">{t('errors.loading')}</p>}
      {data && counts[tab] === 0 && (
        <p className="rounded-3xl border-2 border-dashed border-sand-300 p-6 text-center text-sand-700">
          {q ? t('admin.pedigrees.nothingFound') : t(`admin.pedigrees.empty.${tab}`)}
        </p>
      )}

      {tab === 'trios' && (
        <ul className="grid gap-3 lg:grid-cols-2">
          {trios.map(({ key, child, parents }) => {
            const create = [parents[0].name, parents[1].name] as [string, string]
            return (
              <li key={key} className="rounded-3xl border-2 border-sand-200 bg-sand-50 p-2.5 sm:p-3">
                {/*
                  В один ряд: дитина = батько × батько. Фото — розміру --w (як у «Нащадках» і «Формах»), а якщо в ширину
                  не вміщаються — трохи менші. Два рядки сітки: фото зі знаками (знаки — точно посередині фото) і назви під фото.
                */}
                <div className="grid grid-cols-[minmax(0,var(--w))_auto_minmax(0,var(--w))_auto_minmax(0,var(--w))] items-center gap-x-1.5 gap-y-1 sm:gap-x-2">
                  <TrioPhoto n={child} child parents={create} />
                  <Sign>
                    <Equal size={15} strokeWidth={3} />
                  </Sign>
                  <TrioPhoto n={parents[0]} />
                  <Sign>
                    <X size={15} strokeWidth={3} />
                  </Sign>
                  <TrioPhoto n={parents[1]} />
                  <TrioName n={child} parents={create} />
                  <span />
                  <TrioName n={parents[0]} />
                  <span />
                  <TrioName n={parents[1]} />
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {/* Нащадки: зліва (на телефоні — зверху) рослина-батько, стрілка до всього, що від неї пішло */}
      {tab === 'families' && (
        <ul className="space-y-4">
          {families.map((f) => (
            <FamilyRow key={f.key} f={f} />
          ))}
        </ul>
      )}

      {/* Сімейне дерево: кожен окремий шматок зв'язаних рослин — своє дерево, предки вгорі */}
      {tab === 'tree' && counts.tree > 0 && (
        <>
          <TreeLegend />
          <ul className="space-y-4">
            {trees.map((x) => (
              <TreeView key={x.key} tree={x} />
            ))}
          </ul>
        </>
      )}
    </div>
  )
}

// Дерево: картка рослини (фото + назва до 3 рядків), проміжки між картками й рядами (у рядах — лінії)
const TW = 120
const TGAP = 28
const TNAME = 60
const TROW = 64
const TX = TW + TGAP
const TY = TW + TNAME + TROW
const STROKE: Record<EdgeKind, string> = { hybrid: 'stroke-brand-500', selection: 'stroke-lavender-400', form: 'stroke-sunset-500' }
const FILL: Record<EdgeKind, string> = { hybrid: 'fill-brand-500', selection: 'fill-lavender-400', form: 'fill-sunset-500' }
const KINDS: EdgeKind[] = ['hybrid', 'selection', 'form']

/** Що означають кольори ліній. */
function TreeLegend() {
  const { t } = useTranslation()
  return (
    <ul className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-sand-700">
      {KINDS.map((k) => (
        <li key={k} className="flex items-center gap-1.5">
          <svg width="28" height="8" aria-hidden>
            <line x1="0" y1="4" x2="28" y2="4" strokeWidth="2.5" className={STROKE[k]} strokeDasharray={k === 'form' ? '5 3' : undefined} />
          </svg>
          {t(`admin.pedigrees.legend.${k}`)}
        </li>
      ))}
    </ul>
  )
}

/** Одне дерево: картки на своїх місцях, лінії від батька (низ картки) до дитини (верх картки) зі стрілкою. */
function TreeView({ tree }: { tree: Tree }) {
  const width = tree.width * TX - TGAP
  const height = tree.rows * TY - TROW
  const at = new Map(tree.nodes.map((n) => [n.key, n]))
  const id = `tree-${tree.key.replace(/[^a-z0-9]/gi, '')}`
  // Ширше за екран — спершу показуємо середину (там предки), а не лівий край
  const scroller = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = scroller.current
    if (el) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2
  }, [width])
  return (
    <li className="rounded-3xl border-2 border-sand-200 bg-sand-50 p-3 sm:p-4">
      {/* Широке дерево гортається вбік */}
      <div ref={scroller} className="overflow-x-auto pb-1">
        <div className="relative mx-auto" style={{ width, height }}>
          <svg className="absolute inset-0 overflow-visible" width={width} height={height} aria-hidden>
            <defs>
              {KINDS.map((k) => (
                <marker key={k} id={`${id}-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                  <path d="M0 0 L10 5 L0 10 z" className={FILL[k]} />
                </marker>
              ))}
            </defs>
            {tree.edges.map((e) => {
              const a = at.get(e.from)!
              const b = at.get(e.to)!
              const x1 = a.col * TX + TW / 2
              const y1 = a.row * TY + TW + TNAME
              const x2 = b.col * TX + TW / 2
              const y2 = b.row * TY - 3
              const mid = (y1 + y2) / 2
              return (
                <path
                  key={`${e.from}|${e.to}`}
                  d={`M${x1} ${y1} C${x1} ${mid} ${x2} ${mid} ${x2} ${y2}`}
                  fill="none"
                  strokeWidth={2.2}
                  strokeDasharray={e.kind === 'form' ? '6 4' : undefined}
                  className={STROKE[e.kind]}
                  markerEnd={`url(#${id}-${e.kind})`}
                />
              )
            })}
          </svg>
          {tree.nodes.map((n) => {
            const plant = { name: n.name, product: n.product }
            return (
              <div key={n.key} className="absolute grid gap-1" style={{ left: n.col * TX, top: n.row * TY, width: TW }}>
                <TrioPhoto n={plant} prefill={n.prefill} />
                <div className="line-clamp-3 text-xs leading-snug" title={n.name}>
                  <TrioName n={plant} prefill={n.prefill} />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </li>
  )
}

/** Стрілка від головної рослини до її похідних — у проміжку праворуч від неї, посередині фото (висота фото = --w). */
function Arrow() {
  return (
    <span className="absolute top-0 -right-7 flex h-(--w) w-7 items-center justify-center text-sand-700" aria-hidden>
      <ArrowRight size={18} strokeWidth={2.6} />
    </span>
  )
}

/** Підпис під карткою нащадка: «форма …», «відбір або мутація», «× другий батько». */
function Note({ children, form }: { children: ReactNode; form?: boolean }) {
  return <span className={`mt-0.5 block text-[11px] leading-snug break-words ${form ? 'text-sunset-700' : 'text-sand-700'}`}>{children}</span>
}

// Сітка нащадків: клітинка = картка (--w) + рамка з відступом (2 × 10 px). Рамка на N рослин займає N клітинок,
// а проміжок усередині рамки на 20 px більший (тут стоїть стрілка) — тож фото в рамках і поза ними одного розміру й рівно.
const CELL = 'calc(var(--w) + 20px)'
const GAP = 8
const INNER_GAP = GAP + 20

// Ряд «батько → нащадки» на комп'ютері: стрілка (22 px) і два проміжки gap-3 (2 × 12 px) між батьком, стрілкою й сіткою
const ARROW_SPACE = 22 + 2 * 12

/**
 * Скільки клітинок сітки вміщається в рядок і якої ширини фото батька. Рахуємо за шириною ряду (а не за колонками
 * сітки — завелика рамка сама додає їй колонок). На комп'ютері сітка займає рівно cols клітинок, а що лишилось
 * праворуч — дістається фото батька (до 2 × --w): так праворуч не лишається порожнього місця. На телефоні батько зверху.
 */
function useColumns() {
  const ref = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState<{ cols: number; parent?: number }>({ cols: 4 })
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const update = () => {
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
      const w = parseFloat(getComputedStyle(el).getPropertyValue('--w')) * rem
      const cell = w + 20
      const row = window.matchMedia('(min-width: 640px)').matches
      const free = el.clientWidth - (row ? ARROW_SPACE + w : 0)
      const cols = Math.max(1, Math.floor((free + GAP) / (cell + GAP)))
      const grid = cols * cell + (cols - 1) * GAP
      setSize({ cols, parent: row ? Math.min(2 * w, el.clientWidth - ARROW_SPACE - grid) : undefined })
    }
    update()
    const obs = new ResizeObserver(update)
    obs.observe(el)
    return () => obs.disconnect()
  }, [])
  return { ref, ...size }
}

/** Рамка в сітці нащадків: займає span клітинок, усередині — картки рівно по клітинках. */
function Box({ span, className, title, children }: { span: number; className: string; title?: ReactNode; children: ReactNode }) {
  return (
    <section style={{ gridColumn: `span ${span}` }} className={`rounded-2xl border-2 p-2 ${className}`}>
      {title}
      <div className="grid" style={{ gridTemplateColumns: `repeat(${span}, var(--w))`, columnGap: INNER_GAP, rowGap: GAP }}>
        {children}
      </div>
    </section>
  )
}

/**
 * Одна родина: батько → спершу його форми (у помаранчевій рамці з підписом), далі діти. Дитина разом з усім,
 * що від неї пішло (форми, культивари, «hybrid»), — у світло-зеленій рамці, одна стрілка від неї до них.
 * Рамки стоять у сітці щільно (grid-flow dense): вільне місце в рядку займає наступна рамка, що туди вміщається.
 */
function FamilyRow({ f }: { f: Family }) {
  const { t } = useTranslation()
  const { ref, cols, parent } = useColumns()
  const total = f.forms.length + f.groups.reduce((n, g) => n + (g.missing ? 0 : 1) + g.derived.length, 0)
  const span = (n: number) => Math.min(n, cols)
  return (
    <li className="rounded-3xl border-2 border-sand-200 bg-sand-50 p-3 sm:p-4">
      <div ref={ref} className="flex flex-col gap-3 sm:flex-row sm:items-start">
        <div className={`shrink-0 self-center sm:self-start sm:pt-[10px] ${parent ? '' : FAMILY_CARD}`} style={parent ? { width: parent } : undefined}>
          {f.parent.product ? (
            <Mini p={f.parent.product} highlight />
          ) : (
            <div className="grid gap-1">
              <TrioPhoto n={f.parent} />
              <TrioName n={f.parent} />
            </div>
          )}
          {/* Усі картки праворуч; окремо — скільки з них форми самої цієї рослини */}
          <p className="mt-1 text-xs font-bold text-sand-700">
            {t('admin.pedigrees.childrenCount', { count: total })}
            {f.forms.length > 0 && <span className="block font-normal">{t('admin.pedigrees.childrenForms', { count: f.forms.length })}</span>}
          </p>
        </div>
        <span className="flex justify-center text-sand-700 sm:h-(--w) sm:items-center sm:pt-5">
          <ArrowDown size={22} strokeWidth={2.6} className="sm:hidden" aria-hidden />
          <ArrowRight size={22} strokeWidth={2.6} className="hidden sm:block" aria-hidden />
        </span>
        <div
          className="grid min-w-0 flex-1 grid-flow-row-dense items-start justify-center sm:justify-start"
          style={{ gridTemplateColumns: `repeat(${cols}, ${CELL})`, gap: GAP }}
        >
          {f.forms.length > 0 && (
            <Box
              span={span(f.forms.length)}
              className="border-sunset-200 bg-sunset-100/50"
              title={<h3 className="mb-1.5 text-[11px] leading-tight font-bold text-sunset-700">{t('admin.pedigrees.ownForms', { name: f.parent.name })}</h3>}
            >
              {f.forms.map((p) => (
                <Mini key={p.id} p={p} />
              ))}
            </Box>
          )}
          {f.groups.map((g) => (
            <Box key={g.child.id} span={span(1 + g.derived.length)} className={g.derived.length ? 'border-brand-100 bg-brand-50' : 'border-transparent'}>
              <div className="relative">
                {g.missing ? (
                  <div className="grid gap-1">
                    <TrioPhoto n={{ name: g.missing.name }} prefill={g.missing} />
                    <TrioName n={{ name: g.missing.name }} prefill={g.missing} />
                  </div>
                ) : (
                  <Mini p={g.child} />
                )}
                {g.formOf ? (
                  <Note form>{t('admin.pedigrees.formOf', { name: g.formOf })}</Note>
                ) : g.kind === 'selection' ? (
                  <Note>{t('admin.pedigrees.selection')}</Note>
                ) : (
                  <Note>{g.other ? t('admin.pedigrees.withOther', { name: g.other }) : t('admin.pedigrees.withUnknown')}</Note>
                )}
                {g.derived.length > 0 && cols > 1 && <Arrow />}
              </div>
              {g.derived.map(({ p, kind }) => (
                <div key={p.id}>
                  <Mini p={p} />
                  <Note form={kind === 'form'}>{t(`admin.pedigrees.derived.${kind}`, { name: g.missing?.name ?? g.child.name.uk })}</Note>
                </div>
              ))}
            </Box>
          ))}
        </div>
      </div>
    </li>
  )
}

/** Знак між фото в трійці: «=» (дитина = …) і «×» (схрещування) — у зеленому кружечку. */
function Sign({ children }: { children: ReactNode }) {
  return (
    <span className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-600 text-sand-50 shadow-sm" aria-hidden>
      {children}
    </span>
  )
}

/** Куди веде рослина трійки: товар — його сторінка; немає в магазині — нова картка (для дитини — одразу «Гібрид» і батьки). */
type Prefill = { origin?: string; parents?: string[]; habitat?: string }
function useTrioLink(n: PlantNode, parents?: [string, string], prefill?: Prefill) {
  const { t } = useTranslation()
  if (n.product) return { to: `/product/${n.product.slug}`, title: n.name }
  const params = new URLSearchParams({ category: PLANT_CATEGORY, name: n.name })
  if (parents) {
    params.set('origin', 'hybrid')
    params.set('p1', parents[0])
    params.set('p2', parents[1])
  }
  // Відоме походження відсутньої рослини (з блоку «Походження …» її форми)
  if (prefill?.origin) {
    params.set('origin', prefill.origin)
    prefill.parents?.forEach((x, i) => x.trim() && params.set(`p${i + 1}`, x.trim()))
  }
  if (prefill?.habitat) params.set('habitat', prefill.habitat)
  return { to: `/admin/products/new?${params}`, title: t('search.addPlant', { name: n.name }) }
}

/** Фото рослини в трійці (квадрат). Дитина — у зеленій рамці; немає в магазині — пунктир з плюсиком. */
function TrioPhoto({ n, child, parents, prefill }: { n: PlantNode; child?: boolean; parents?: [string, string]; prefill?: Prefill }) {
  const { t } = useTranslation()
  const here = useHere()
  const link = useTrioLink(n, parents, prefill)
  const p = n.product
  if (!p) {
    return (
      <Link {...link} state={{ from: here }} aria-label={link.title} className="group block">
        <span className="flex aspect-square flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-sand-300 p-1 text-center text-sand-700 transition-colors group-hover:border-brand-500">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sand-50 transition-transform group-hover:scale-110 sm:h-9 sm:w-9">
            <Plus size={18} strokeWidth={3} aria-hidden />
          </span>
          <span className="text-[10px] leading-tight font-bold sm:text-xs">{t('admin.pedigrees.notInShop')}</span>
        </span>
      </Link>
    )
  }
  const img = p.images?.[0]
  return (
    <Link {...link} className="group block">
      <span
        className={`relative block aspect-square overflow-hidden rounded-2xl border-2 bg-sand-100 ${
          !p.isActive ? 'border-dashed border-lavender-400' : child ? 'border-brand-500' : 'border-transparent'
        }`}
      >
        {img ? (
          <SmallImage src={img} alt="" className={`h-full w-full object-cover transition-transform group-hover:scale-105 ${p.isActive ? '' : 'opacity-80'}`} />
        ) : (
          <span className="flex h-full items-center justify-center text-xs text-sand-700">{t('admin.pedigrees.noPhoto')}</span>
        )}
        {!p.isActive && (
          <span className="absolute inset-x-1 top-1 truncate rounded-full bg-lavender-700/90 px-1.5 py-0.5 text-center text-[10px] font-bold text-sand-50">
            {t(p.disabled ? 'product.disabledShort' : 'product.hidden')}
          </span>
        )}
        {p.isActive && p.stock === 0 && (
          <span className="absolute inset-x-1 bottom-1 truncate rounded-full bg-sunset-600/90 px-1.5 py-0.5 text-center text-[10px] font-bold text-sand-50">
            {t('admin.pedigrees.noStock')}
          </span>
        )}
      </span>
    </Link>
  )
}

/** Назва під фото в трійці — веде туди ж, куди й фото. */
function TrioName({ n, parents, prefill }: { n: PlantNode; parents?: [string, string]; prefill?: Prefill }) {
  const here = useHere()
  const link = useTrioLink(n, parents, prefill)
  return (
    <Link
      {...link}
      state={n.product ? undefined : { from: here }}
      className={`self-start text-xs leading-snug font-semibold break-words hover:text-brand-600 sm:text-sm ${n.product ? '' : 'text-sand-700'}`}
    >
      {n.name}
    </Link>
  )
}

/** Маленька картка: фото й повна назва, посилання на сторінку товару. Приховані й без залишку позначені. */
function Mini({ p, highlight }: { p: Product; highlight?: boolean }) {
  const { t } = useTranslation()
  const img = p.images?.[0]
  return (
    <Link to={`/product/${p.slug}`} className="group block min-w-0">
      <span
        className={`relative block aspect-square overflow-hidden rounded-2xl border-2 bg-sand-100 ${
          !p.isActive ? 'border-dashed border-lavender-400' : highlight ? 'border-brand-500' : 'border-transparent'
        }`}
      >
        {img ? (
          <SmallImage src={img} alt="" className={`h-full w-full object-cover transition-transform group-hover:scale-105 ${p.isActive ? '' : 'opacity-80'}`} />
        ) : (
          <span className="flex h-full items-center justify-center text-xs text-sand-700">{t('admin.pedigrees.noPhoto')}</span>
        )}
        {!p.isActive && (
          <span className="absolute inset-x-1 top-1 truncate rounded-full bg-lavender-700/90 px-1.5 py-0.5 text-center text-[10px] font-bold text-sand-50">
            {t(p.disabled ? 'product.disabledShort' : 'product.hidden')}
          </span>
        )}
        {p.isActive && p.stock === 0 && (
          <span className="absolute inset-x-1 bottom-1 truncate rounded-full bg-sunset-600/90 px-1.5 py-0.5 text-center text-[10px] font-bold text-sand-50">
            {t('admin.pedigrees.noStock')}
          </span>
        )}
      </span>
      <span className="mt-1 block text-xs leading-snug font-semibold break-words group-hover:text-brand-600 sm:text-sm">{p.name.uk}</span>
    </Link>
  )
}
