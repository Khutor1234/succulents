import { ArrowDown, ArrowRight, Layers, Network, Plus, UsersRound, X, Equal, type LucideIcon } from 'lucide-react'
import { useMemo, useState, type ReactNode } from 'react'
import { SmallImage } from '../../shared/ui'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import type { Product } from '../../lib/types'
import { baseKey, nameKey } from '../../lib/plantName'
import { PLANT_CATEGORY } from '../../lib/plants'
import { useHere } from '../../shared/navigation'
import { useAllProducts } from './api'
import { buildPedigrees, type PlantNode } from './pedigrees'
import { useTab } from './TabBar'

// «Батько й дитина» прибрано: ті самі пари вже є в «Нащадках» (батько і всі його діти)
const TABS = ['trios', 'families', 'forms'] as const
type Tab = (typeof TABS)[number]
const TAB_ICONS: Record<Tab, LucideIcon> = { trios: UsersRound, families: Network, forms: Layers }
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
  const [tab, setTab] = useTab<Tab>(TABS, 'view')
  const [search, setSearch] = useState('')
  const all = useMemo(() => buildPedigrees(data ?? []), [data])

  const q = nameKey(search.trim())
  const has = (...ps: Product[]) => !q || ps.some((p) => nameKey(p.name.uk).includes(q))
  const trios = all.trios.filter((x) => !q || [x.child, ...x.parents].some((n) => nameKey(n.name).includes(q)))
  const forms = all.formGroups.filter((g) => has(...g.items))
  const families = all.families.filter((f) => has(f.parent, ...f.parentForms, ...f.children.map((c) => c.child)))
  const counts: Record<Tab, number> = { trios: trios.length, families: families.length, forms: forms.length }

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

      {/* Нащадки: зліва (на телефоні — зверху) рослина-батько, стрілка до її дітей */}
      {tab === 'families' && (
        <ul className="space-y-4">
          {families.map(({ parent, parentForms, children }) => (
            <li key={parent.id} className="rounded-3xl border-2 border-sand-200 bg-sand-50 p-3 sm:p-4">
              {/* Батько й діти — картки однакового розміру (FAMILY_CARD) */}
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start">
                <div className="self-center sm:self-start">
                  <div className={FAMILY_CARD}>
                    <Mini p={parent} highlight />
                  </div>
                  {/* Усі діти, як на картках праворуч; окремо — скільки з них форми інших дітей («Lola variegata» поруч із «Lola») */}
                  <p className="mt-1 text-xs font-bold text-sand-700">
                    {t('admin.pedigrees.childrenCount', { count: children.length })}
                    {children.length > new Set(children.map((c) => baseKey(c.child.name.uk))).size && (
                      <span className="block font-normal">
                        {t('admin.pedigrees.childrenForms', { count: children.length - new Set(children.map((c) => baseKey(c.child.name.uk))).size })}
                      </span>
                    )}
                  </p>
                  {/* Форми самого батька (cristata, variegata, monstrose) — одна під одною під ним */}
                  {parentForms.map((f) => (
                    <div key={f.id} className={`mt-2 ${FAMILY_CARD}`}>
                      <Mini p={f} />
                      <span className="mt-0.5 block text-[11px] leading-snug break-words text-sunset-700">{t('admin.pedigrees.formOf', { name: parent.name.uk })}</span>
                    </div>
                  ))}
                </div>
                <span className="flex justify-center text-sand-700 sm:mt-12">
                  <ArrowDown size={22} strokeWidth={2.6} className="sm:hidden" aria-hidden />
                  <ArrowRight size={22} strokeWidth={2.6} className="hidden sm:block" aria-hidden />
                </span>
                <div className="flex min-w-0 flex-1 flex-wrap justify-center gap-2 sm:justify-start">
                  {children.map(({ child, other, formOf }) => (
                    <div key={child.id} className={FAMILY_CARD}>
                      <Mini p={child} />
                      {formOf ? (
                        <span className="mt-0.5 block text-[11px] leading-snug break-words text-sunset-700">{t('admin.pedigrees.formOf', { name: formOf })}</span>
                      ) : (
                        other && <span className="mt-0.5 block text-[11px] leading-snug break-words text-sand-700">{t('admin.pedigrees.withOther', { name: other })}</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {tab === 'forms' && (
        <ul className="space-y-4">
          {forms.map((g) => (
            <li key={g.items[0].id} className="rounded-3xl border-2 border-sand-200 bg-sand-50 p-3 sm:p-4">
              <h2 className="mb-2 font-bold">
                {g.name} <span className="font-normal text-sand-700">· {t('admin.pedigrees.formsCount', { count: g.items.length })}</span>
              </h2>
              <div className="flex flex-wrap gap-2">
                {g.items.map((p) => (
                  <div key={p.id} className={FAMILY_CARD}>
                    <Mini p={p} />
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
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
function useTrioLink(n: PlantNode, parents?: [string, string]) {
  const { t } = useTranslation()
  if (n.product) return { to: `/product/${n.product.slug}`, title: n.name }
  const params = new URLSearchParams({ category: PLANT_CATEGORY, name: n.name })
  if (parents) {
    params.set('origin', 'hybrid')
    params.set('p1', parents[0])
    params.set('p2', parents[1])
  }
  return { to: `/admin/products/new?${params}`, title: t('search.addPlant', { name: n.name }) }
}

/** Фото рослини в трійці (квадрат). Дитина — у зеленій рамці; немає в магазині — пунктир з плюсиком. */
function TrioPhoto({ n, child, parents }: { n: PlantNode; child?: boolean; parents?: [string, string] }) {
  const { t } = useTranslation()
  const here = useHere()
  const link = useTrioLink(n, parents)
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
function TrioName({ n, parents }: { n: PlantNode; parents?: [string, string] }) {
  const here = useHere()
  const link = useTrioLink(n, parents)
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
          <img src={img} alt="" loading="lazy" className={`h-full w-full object-cover transition-transform group-hover:scale-105 ${p.isActive ? '' : 'opacity-80'}`} />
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
