import { Award, ChevronDown, Globe2, Leaf, SlidersHorizontal, Sparkles, Sprout } from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ICON } from '../../shared/icon'
import { isKind } from '../../shared/kinds'
import { ALL_TAGS, PLANT_CATEGORY, tagsFor, TAG_DOTS, TAG_STYLES, type PlantTag } from '../../lib/plants'
import type { Product } from '../../lib/types'
import { habitatsOf, ORIGINS, originOf, type PlantFiltersState as Filters } from './usePlantFilters'

// Рамка є завжди (у вибраного — того ж кольору, що й фон), тож кнопка не «стрибає» при виборі.
const chip = (on: boolean) =>
  `inline-flex min-h-10 items-center gap-2 rounded-full border-2 py-1.5 pr-1.5 pl-4 text-sm font-bold transition-colors ${
    on ? 'border-brand-600 bg-brand-600 text-sand-50' : 'border-sand-200 bg-sand-50 text-ink hover:border-brand-500'
  }`

/** Варіант, з яким разом із уже вибраним фільтром нічого не знайдеться, — блідий (але натиснути можна). */
const dim = (on: boolean, n?: number) => (!on && !n ? 'opacity-45' : '')

/** Кількість — окремим маленьким кружечком, щоб не зливалася з назвою («Aeonium 1»). */
// Кружечок є завжди (і з нулем) і однакової ширини — тож при виборі фільтра змінюються лише цифри,
// а кнопки не перестрибують на інші рядки.
function Count({ n = 0, on }: { n?: number; on: boolean }) {
  return (
    <span
      className={`inline-flex h-6 w-7 items-center justify-center rounded-full text-[11px] font-bold tabular-nums transition-colors ${
        on ? 'bg-brand-700 text-sand-100' : 'bg-sand-200 text-sand-700'
      }`}
    >
      {n}
    </span>
  )
}

interface Group {
  key: string
  icon: typeof Sprout
  label: string
  /** Вибране значення для показу на кнопці групи ('' — нічого не вибрано) */
  value: string
  italic?: boolean
  options: { id: string; label: string; count?: number; dot?: string }[]
  selected: string
  pick: (id: string) => void
}

/**
 * Фільтри — компактно (прохання власниці 16.12.2026): один ряд кнопок-груп («Рід», «Особливості», «Походження»,
 * «Ареал», «Селекціонер»); значення групи видно, лише коли її відкрити (відкрита одна група за раз). На кнопці
 * групи з вибором — саме значення («Echeveria»). Показує лише ті варіанти, які реально є серед товарів категорії, з кількістю.
 */
export function PlantFilters({ products, filters, category, end, loading = false }: { products: Product[]; /** Рослини ще вантажаться: кнопки вже на місці, але без варіантів */ loading?: boolean; filters: Filters; category: string; /** Кнопка праворуч у тому ж ряду («Як бачить покупець») */ end?: ReactNode }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState('')

  // Варіанти — з усіх товарів категорії, а кількість — з урахуванням інших вибраних фільтрів:
  // вибрали Aeonium — біля Variegata стоїть, скільки саме варієгатних еоніумів.
  const genera = [...new Set(products.map((p) => p.genus).filter((g): g is string => !!g))].sort()
  const breeders = [...new Set(products.flatMap((p) => [p.breeder?.trim(), p.sourceBreeder]).filter((b): b is string => !!b))].sort((a, b) => a.localeCompare(b, 'uk'))
  const habitats = [...new Set(products.flatMap(habitatsOf))].sort((a, b) => a.localeCompare(b, 'uk'))
  const habitatCounts = new Map<string, number>()
  const genusCounts = new Map<string, number>()
  const tagCounts = new Map<PlantTag, number>()
  const originCounts = new Map<string, number>()
  const breederCounts = new Map<string, number>()
  const inc = <K,>(m: Map<K, number>, k: K) => m.set(k, (m.get(k) ?? 0) + 1)
  for (const p of products) {
    if (p.genus && filters.matches(p, 'genus')) inc(genusCounts, p.genus)
    if (filters.matches(p, 'tag')) for (const tag of p.tags ?? []) inc(tagCounts, tag)
    const o = originOf(p)
    if (o && filters.matches(p, 'origin')) inc(originCounts, o)
    if (filters.matches(p, 'habitat')) for (const h of habitatsOf(p)) inc(habitatCounts, h)
    if (filters.matches(p, 'breeder')) for (const b of new Set([p.breeder?.trim(), p.sourceBreeder])) if (b) inc(breederCounts, b)
  }
  const hasOrigins = products.some((p) => originOf(p))
  // Теги категорії показуємо завжди (рослини — Живець і форми, горщики й інструменти — Б/У),
  // навіть якщо зараз таких товарів немає.
  const tags = tagsFor(category)

  const groups: Group[] = []
  const plants = loading && category === PLANT_CATEGORY
  if (plants || genera.length > 0)
    groups.push({
      key: 'genus', icon: Sprout, label: t('catalog.genus'), value: filters.genus, italic: true,
      options: genera.map((g) => ({ id: g, label: g, count: genusCounts.get(g) })),
      selected: filters.genus, pick: filters.setGenus,
    })
  if (tags.length > 0)
    groups.push({
      key: 'tag', icon: Sparkles, label: t('catalog.filterTags'), value: filters.tag ? t(`tags.${filters.tag}`) : '',
      options: tags.map((tag) => ({ id: tag, label: t(`tags.${tag}`), count: tagCounts.get(tag), dot: TAG_DOTS[tag] })),
      selected: filters.tag,
      // Особливість — перемикач: setTag того самого тегу знімає його
      pick: (id) => (id ? id !== filters.tag && filters.setTag(id as PlantTag) : filters.tag && filters.setTag(filters.tag)),
    })
  if (plants || hasOrigins)
    groups.push({
      key: 'origin', icon: Leaf, label: t('catalog.origin'), value: filters.origin ? t(`admin.fields.origins.${filters.origin}`) : '',
      options: ORIGINS.map((o) => ({ id: o, label: t(`admin.fields.origins.${o}`), count: originCounts.get(o) })),
      selected: filters.origin, pick: (id) => filters.setOrigin(id as typeof filters.origin),
    })
  if (plants || habitats.length > 0)
    groups.push({
      key: 'habitat', icon: Globe2, label: t('catalog.habitat'), value: filters.habitat,
      options: habitats.map((h) => ({ id: h, label: h, count: habitatCounts.get(h) })),
      selected: filters.habitat, pick: filters.setHabitat,
    })
  if (plants || breeders.length > 0)
    groups.push({
      key: 'breeder', icon: Award, label: t('search.breeder'), value: filters.breeder,
      options: breeders.map((b) => ({ id: b, label: b, count: breederCounts.get(b) })),
      selected: filters.breeder, pick: filters.setBreeder,
    })

  if (groups.length === 0) return end ? <div className="flex justify-end">{end}</div> : null
  const current = groups.find((g) => g.key === open)

  return (
    <div>
      {/* Телефон і планшет: один ряд, що гортається пальцем убік; ширше — переноситься */}
      <div className="flex items-start gap-2">
      <div className={`-ml-4 flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1 pl-4 [scrollbar-width:none] lg:ml-0 lg:flex-wrap lg:pl-0 [&::-webkit-scrollbar]:hidden ${end ? '' : '-mr-4 pr-4 lg:mr-0 lg:pr-0'}`}>
        <SlidersHorizontal {...ICON} className="my-auto shrink-0 text-brand-600" aria-label={t('catalog.filters')} />
        {groups.map((g) => {
          const isOpen = open === g.key
          const Icon = g.icon
          return (
            <button
              key={g.key}
              type="button"
              disabled={loading}
              onClick={() => setOpen(isOpen ? '' : g.key)}
              aria-expanded={isOpen}
              className={`inline-flex min-h-10 shrink-0 items-center gap-1.5 rounded-full border-2 px-3.5 text-sm font-bold whitespace-nowrap transition-colors ${
                g.value ? 'border-brand-600 bg-brand-600 text-sand-50' : isOpen ? 'border-brand-500 bg-sand-50' : 'border-sand-200 bg-sand-50 hover:border-brand-500'
              }`}
            >
              <Icon size={16} strokeWidth={2.25} aria-hidden />
              <span className={g.value && g.italic ? 'italic' : ''}>{g.value || g.label}</span>
              <ChevronDown size={16} strokeWidth={2.25} aria-hidden className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
            </button>
          )
        })}
      </div>
      {end}
      </div>

      {current && (
        // Блок закріплений при прокручуванні — довгий список варіантів гортається всередині, а не виходить за екран
        <div className="mt-3 flex max-h-[45svh] animate-page-in flex-wrap gap-2 overflow-y-auto overscroll-contain rounded-3xl border-2 border-sand-200 bg-sand-50/60 p-3">
          <button onClick={() => { current.pick(''); setOpen('') }} className={`${chip(!current.selected)} pr-4`} aria-pressed={!current.selected}>
            {t('catalog.allGenera')}
          </button>
          {current.options.map((o) => {
            const on = current.selected === o.id
            return (
              <button key={o.id} onClick={() => { current.pick(o.id); setOpen('') }} className={`${chip(on)} ${dim(on, o.count)}`} aria-pressed={on}>
                {/* Кружечок того ж кольору, що й бейдж тегу на картці товару */}
                {o.dot && <span className={`h-2.5 w-2.5 rounded-full ${o.dot} ${on ? 'ring-2 ring-sand-50' : ''}`} aria-hidden="true" />}
                {/* Латинські назви родів — курсивом, як прийнято в ботаніці */}
                <span className={current.italic ? 'italic' : ''}>{o.label}</span>
                <Count n={o.count} on={on} />
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}

/** Маленькі бейджі тегів для картки й сторінки товару. `children` — плашки перед тегами в тому ж ряду
 *  (напр. «Приховано» для продавця). */
export function TagBadges({
  tags = [],
  className = '',
  children,
}: {
  tags?: PlantTag[]
  className?: string
  children?: ReactNode
}) {
  const { t } = useTranslation()
  if (tags.length === 0 && !children) return null
  return (
    <div className={`flex flex-wrap gap-1.5 ${className}`}>
      {children}
      {/* «Живець» і «Дітка» плашкою не показуємо — вони вже є в назві «(живець)» / «(дітка)» */}
      {ALL_TAGS.filter((tag) => !isKind(tag) && tags.includes(tag)).map((tag) => (
        <span key={tag} className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${TAG_STYLES[tag]}`}>
          {t(`tags.${tag}`)}
        </span>
      ))}
    </div>
  )
}

