import { ArrowDown, ArrowUpRight, Plus, X } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { nameKey } from '../../lib/plantName'
import { PLANT_CATEGORY } from '../../lib/plants'
import { useHere } from '../../shared/navigation'
import { SmallImage } from '../../shared/ui'
import type { PlantGraph, Unit } from './familyTree'

/**
 * «Сімейне дерево» — картка навколо однієї рослини: угорі її батьки (а над ними — їхні батьки), посередині вона з
 * формами, внизу діти. Натиснули на будь-яку рослину — вона стає в центр (?plant= в адресі, «Назад» повертає).
 * Так велике заплутане дерево читається шматочками.
 */
export function FamilyTreeExplorer({ graph, search }: { graph: PlantGraph; search: string }) {
  const { t } = useTranslation()
  const [params, setParams] = useSearchParams()
  const asked = params.get('plant') ?? ''
  const q = nameKey(search.trim())
  const matches = q
    ? graph.top.filter((k) => {
        const u = graph.units.get(k)!
        return [u.name, ...u.forms.map((f) => f.name)].some((n) => nameKey(n).includes(q))
      })
    : graph.top
  const focus = graph.units.has(asked) ? asked : (matches[0] ?? graph.top[0])
  const card = useRef<HTMLElement>(null)
  const moved = useRef(false)

  const go = (key: string) => {
    const next = new URLSearchParams(params)
    next.set('plant', key)
    moved.current = true
    setParams(next, { preventScrollReset: true })
  }
  // Перейшли до іншої рослини — картка має бути на екрані
  useEffect(() => {
    if (!moved.current || !card.current) return
    if (card.current.getBoundingClientRect().top < 60) card.current.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [focus])

  if (!focus) return null
  const u = graph.units.get(focus)!
  const ups = graph.parents.get(focus) ?? []
  const downs = graph.children.get(focus) ?? []
  const hybrid = ups.some((r) => r.kind === 'hybrid')

  return (
    <div className="space-y-4">
      {/* Швидкий вибір: найбільші родини або знайдені пошуком */}
      <div>
        <p className="mb-1.5 text-xs font-bold text-sand-700">{q ? t('admin.pedigrees.tree.found', { count: matches.length }) : t('admin.pedigrees.tree.pick')}</p>
        <div className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1">
          {matches.slice(0, 24).map((k) => {
            const x = graph.units.get(k)!
            return (
              <button
                key={k}
                type="button"
                onClick={() => go(k)}
                className={`flex shrink-0 items-center gap-1.5 rounded-full border-2 py-1 pr-3 pl-1 text-xs font-bold transition-colors ${
                  k === focus ? 'border-brand-600 bg-brand-600 text-sand-50' : 'border-sand-200 bg-sand-50 hover:border-brand-500'
                }`}
              >
                <Thumb u={x} className="h-7 w-7" />
                <span className="max-w-44 truncate">{x.name}</span>
              </button>
            )
          })}
        </div>
      </div>

      <section ref={card} className="scroll-mt-24 rounded-3xl border-2 border-sand-200 bg-sand-50 p-3 sm:p-5">
        {/* Батьки: «мама × тато» або «відбір або мутація від …»; над кожним — його батьки дрібно */}
        {ups.length > 0 && (
          <div className="mb-2 flex flex-col items-center">
            <p className="mb-2 text-xs font-bold text-sand-700">{t(hybrid ? 'admin.pedigrees.tree.parents' : 'admin.pedigrees.tree.from')}</p>
            <div className="flex items-start justify-center gap-2 sm:gap-4">
              {ups.map((r, i) => (
                <div key={r.key} className="flex items-start gap-2 sm:gap-4">
                  {i > 0 && <Times />}
                  <div className="flex flex-col items-center">
                    <Grandparents graph={graph} of={r.key} go={go} />
                    <PlantCard u={graph.units.get(r.key)!} onFocus={() => go(r.key)} />
                  </div>
                </div>
              ))}
              {hybrid && ups.length === 1 && (
                <div className="flex items-start gap-2 sm:gap-4">
                  <Times />
                  <div className="flex aspect-square w-(--w) items-center justify-center rounded-2xl border-2 border-dashed border-sand-300 text-xs text-sand-700 italic">
                    {t('admin.pedigrees.tree.unknown')}
                  </div>
                </div>
              )}
            </div>
            <ArrowDown size={24} strokeWidth={2.6} className="mt-2 text-sand-700" aria-hidden />
          </div>
        )}

        {/* Сама рослина — більша, з формами */}
        <div className="flex justify-center">
          <PlantCard u={u} big />
        </div>

        {/* Діти: під кожною — з ким схрещена чи «відбір», і скільки дітей у неї самої */}
        {downs.length > 0 && (
          <div className="mt-2 flex flex-col items-center">
            <ArrowDown size={24} strokeWidth={2.6} className="mb-2 text-sand-700" aria-hidden />
            <p className="mb-2 text-xs font-bold text-sand-700">{t('admin.pedigrees.tree.children', { count: downs.length })}</p>
            <div className="flex flex-wrap items-start justify-center gap-3 sm:gap-4">
              {downs.map((r) => {
                const others = (graph.parents.get(r.key) ?? []).filter((x) => x.key !== focus).map((x) => graph.units.get(x.key)!.name)
                const note =
                  r.kind === 'selection'
                    ? t('admin.pedigrees.selection')
                    : others.length
                      ? t('admin.pedigrees.withOther', { name: others.join(', ') })
                      : t('admin.pedigrees.withUnknown')
                const more = graph.children.get(r.key)?.length ?? 0
                return (
                  <PlantCard key={r.key} u={graph.units.get(r.key)!} onFocus={() => go(r.key)} note={note} more={more} />
                )
              })}
            </div>
          </div>
        )}
        {ups.length === 0 && downs.length === 0 && <p className="mt-3 text-center text-sm text-sand-700">{t('admin.pedigrees.tree.onlyForms')}</p>}
      </section>
    </div>
  )
}

function Times() {
  return (
    <span className="mt-[calc(var(--w)/2-14px)] flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sand-50" aria-hidden>
      <X size={15} strokeWidth={3} />
    </span>
  )
}

/** Батьки батька — дрібні плашки над ним («A × B»), натиснули — та рослина в центрі. */
function Grandparents({ graph, of, go }: { graph: PlantGraph; of: string; go: (k: string) => void }) {
  const list = graph.parents.get(of) ?? []
  if (!list.length) return null
  return (
    <div className="mb-1.5 flex max-w-[calc(var(--w)*1.6)] flex-wrap items-center justify-center gap-1">
      {list.map((r, i) => {
        const x = graph.units.get(r.key)!
        return (
          <span key={r.key} className="flex items-center gap-1">
            {i > 0 && <span className="text-[10px] font-bold text-sand-700">×</span>}
            <button
              type="button"
              onClick={() => go(r.key)}
              title={x.name}
              className="flex max-w-28 items-center gap-1 rounded-full border border-sand-200 bg-sand-100 py-0.5 pr-2 pl-0.5 text-[10px] font-semibold hover:border-brand-500"
            >
              <Thumb u={x} className="h-5 w-5" />
              <span className="truncate">{x.name.replace(/^\S+\s/, '')}</span>
            </button>
          </span>
        )
      })}
    </div>
  )
}

/** Куди веде рослина: товар — його сторінка; немає в магазині — нова картка з відомим походженням. */
function hrefOf(name: string, product: Unit['product'], prefill?: Unit['prefill']) {
  if (product) return `/product/${product.slug}`
  const params = new URLSearchParams({ category: PLANT_CATEGORY, name })
  if (prefill?.origin) params.set('origin', prefill.origin)
  prefill?.parents?.forEach((x, i) => x && params.set(`p${i + 1}`, x))
  if (prefill?.habitat) params.set('habitat', prefill.habitat)
  return `/admin/products/new?${params}`
}

/** Кругле фото рослини (або плюсик / порожнє коло, якщо фото немає). */
function Thumb({ u, className }: { u: { product?: Unit['product'] }; className: string }) {
  const img = u.product?.images?.[0]
  return img ? (
    <SmallImage src={img} alt="" className={`shrink-0 rounded-full object-cover ${className}`} />
  ) : (
    <span className={`flex shrink-0 items-center justify-center rounded-full ${u.product ? 'bg-sand-200' : 'border border-dashed border-sand-400'} ${className}`}>
      {!u.product && <Plus size={10} strokeWidth={3} className="text-sand-700" aria-hidden />}
    </span>
  )
}

/**
 * Картка рослини: фото (натиснули — рослина в центр; у центральної — її сторінка), назва, «Сторінка» / «Створити»,
 * форми плашками, підпис і «N дітей».
 */
function PlantCard({ u, big, onFocus, note, more }: { u: Unit; big?: boolean; onFocus?: () => void; note?: string; more?: number }) {
  const { t } = useTranslation()
  const here = useHere()
  const p = u.product
  const href = hrefOf(u.name, p, u.prefill)
  const img = p?.images?.[0]
  const photo = (
    <span
      className={`relative flex aspect-square w-full items-center justify-center overflow-hidden rounded-2xl border-2 bg-sand-100 ${
        !p ? 'border-dashed border-sand-300 bg-transparent' : !p.isActive ? 'border-dashed border-lavender-400' : big ? 'border-brand-500' : 'border-transparent'
      }`}
    >
      {img ? (
        <SmallImage src={img} alt="" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
      ) : p ? (
        <span className="text-xs text-sand-700">{t('admin.pedigrees.noPhoto')}</span>
      ) : (
        <span className="flex flex-col items-center gap-1 px-1 text-center text-[10px] font-bold text-sand-700 sm:text-xs">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-600 text-sand-50">
            <Plus size={18} strokeWidth={3} aria-hidden />
          </span>
          {t('admin.pedigrees.notInShop')}
        </span>
      )}
      {p && !p.isActive && (
        <span className="absolute inset-x-1 top-1 truncate rounded-full bg-lavender-700/90 px-1.5 py-0.5 text-center text-[10px] font-bold text-sand-50">
          {t(p.disabled ? 'product.disabledShort' : 'product.hidden')}
        </span>
      )}
    </span>
  )
  return (
    <div className={`flex flex-col text-left ${big ? 'w-[calc(var(--w)*1.5)]' : 'w-(--w)'}`}>
      {onFocus ? (
        <button type="button" onClick={onFocus} className="group block w-full" aria-label={u.name}>
          {photo}
        </button>
      ) : (
        <Link to={href} state={p ? undefined : { from: here }} className="group block w-full" aria-label={u.name}>
          {photo}
        </Link>
      )}
      <span className={`mt-1 font-semibold leading-snug break-words ${big ? 'text-center text-sm sm:text-base' : 'text-xs sm:text-sm'} ${p ? '' : 'text-sand-700'}`}>
        {onFocus ? (
          <button type="button" onClick={onFocus} className="text-left hover:text-brand-600">
            {u.name}
          </button>
        ) : (
          u.name
        )}
      </span>
      {note && <span className="mt-0.5 text-[11px] leading-snug break-words text-sand-700">{note}</span>}
      <span className={`mt-1 flex flex-wrap items-center gap-1 ${big ? 'justify-center' : ''}`}>
        <Link
          to={href}
          state={p ? undefined : { from: here }}
          className="inline-flex items-center gap-0.5 rounded-full bg-sand-100 px-2 py-0.5 text-[11px] font-bold text-sand-700 hover:text-brand-600"
        >
          {p ? <ArrowUpRight size={12} strokeWidth={2.6} aria-hidden /> : <Plus size={12} strokeWidth={3} aria-hidden />}
          {t(p ? 'admin.pedigrees.tree.open' : 'admin.pedigrees.tree.create')}
        </Link>
        {!!more && onFocus && (
          <button type="button" onClick={onFocus} className="inline-flex items-center gap-0.5 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700 hover:bg-brand-100">
            {t('admin.pedigrees.childrenCount', { count: more })}
            <ArrowDown size={12} strokeWidth={2.6} aria-hidden />
          </button>
        )}
      </span>
      {/* Форми рослини — плашками з маленьким фото */}
      {u.forms.length > 0 && (
        <span className={`mt-1.5 flex flex-wrap gap-1 ${big ? 'justify-center' : ''}`}>
          {u.forms.map((f) => (
            <Link
              key={f.key}
              to={hrefOf(f.name, f.product)}
              state={f.product ? undefined : { from: here }}
              title={f.name}
              className={`flex max-w-full items-center gap-1 rounded-full border py-0.5 pr-2 pl-0.5 text-[10px] font-semibold text-sunset-700 hover:border-sunset-500 ${
                f.product ? 'border-sunset-200 bg-sunset-100/60' : 'border-dashed border-sunset-200'
              }`}
            >
              <Thumb u={f} className="h-5 w-5" />
              <span className="truncate">{f.name.startsWith(u.name) ? f.name.slice(u.name.length).trim() : f.name}</span>
            </Link>
          ))}
        </span>
      )}
    </div>
  )
}
