import { Plus, Truck } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLang } from '../../i18n'
import { formatPrice, pick } from '../../lib/format'
import { track } from '../../lib/monitoring'
import { PLANT_CATEGORY } from '../../lib/plants'
import type { Product } from '../../lib/types'
import { cartPhoto, useMarkName } from '../../shared/kinds'
import { SmallImage, SucculentIcon } from '../../shared/ui'
import { useAllProducts } from '../catalog/api'
import { useCategories } from '../catalog/categories'
import { useCart } from './cartStore'
import { toCartItem, usePromo } from './promo'

const CHEAP_SHOWN = 3
const SUPPLIES_SHOWN = 3
// Що радимо першим; решта категорій — у порядку з адмінки
const SUPPLIES_FIRST = ['soil', 'pots', 'fertilizers']

/**
 * Що запропонувати до кошика (лише те, що є в наявності й чого в кошику ще немає):
 * - supplies — по одному товару з інших категорій (ґрунт, горщики, добрива), якщо їх показано на сайті;
 * - cheap — найдешевші рослини, щоб дотягнути до безкоштовної доставки.
 */
function useOffers() {
  const items = useCart((s) => s.items)
  const { data } = useAllProducts()
  const { visible } = useCategories()
  const visibleKey = visible.join(',')

  return useMemo(() => {
    const all = data ?? []
    const shown = visibleKey.split(',')
    const inCart = new Set(items.map((i) => i.productId))
    const cart = all.filter((p) => inCart.has(p.id))
    const cartPlants = cart.filter((p) => p.category === PLANT_CATEGORY)
    const free = all.filter((p) => !inCart.has(p.id) && p.stock > 0 && shown.includes(p.category))
    const plants = free.filter((p) => p.category === PLANT_CATEGORY)

    const taken = new Set(cart.map((p) => p.category))
    const supplies = cartPlants.length
      ? [...new Set([...SUPPLIES_FIRST.filter((c) => shown.includes(c)), ...shown])]
          .filter((c) => c !== PLANT_CATEGORY && !taken.has(c))
          .flatMap((c) => free.filter((p) => p.category === c).sort((a, b) => b.stock - a.stock)[0] ?? [])
          .slice(0, SUPPLIES_SHOWN)
      : []

    const cheap = plants
      .sort((a, b) => a.price - b.price)
      .slice(0, CHEAP_SHOWN)
    return { supplies, cheap }
  }, [data, items, visibleKey])
}

/** Вузький рядок пропозиції: фото, назва, ціна й кнопка «+» — одне натискання додає в кошик */
function OfferRow({ product, source }: { product: Product; source: 'supplies' | 'cheap' }) {
  const { t } = useTranslation()
  const lang = useLang()
  const markName = useMarkName()
  const add = useCart((s) => s.add)
  const name = markName(pick(product.name, lang), product.tags)
  const photo = cartPhoto(product)
  return (
    <li className="flex min-w-0 items-center gap-3 py-2">
      <Link to={`/product/${product.slug}`} className="flex min-w-0 flex-1 items-center gap-3">
        {photo ? (
          <SmallImage src={photo} alt="" className="h-14 w-14 shrink-0 rounded-xl object-cover" />
        ) : (
          <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-sand-200 text-brand-600">
            <SucculentIcon className="w-7" />
          </span>
        )}
        <span className="min-w-0">
          <span className="line-clamp-2 text-sm leading-snug font-bold hover:text-brand-600">{name}</span>
          <span className="block text-sm">
            <span className="font-display font-extrabold text-sunset-600">{formatPrice(product.price, lang)}</span>
          </span>
        </span>
      </Link>
      <button
        type="button"
        onClick={() => {
          add(toCartItem(product))
          track('offer_add', { productId: product.id, source })
        }}
        aria-label={t('promo.add', { name })}
        title={t('product.addToCart')}
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-dune-300 text-dune-ink transition-transform hover:bg-dune-500 active:scale-90"
      >
        <Plus size={20} strokeWidth={2.5} aria-hidden />
      </button>
    </li>
  )
}

/** Під списком кошика: «Знадобиться для рослин» — супутні товари, якщо вони є (рослини зі знижкою прибрано 19.12.2026 на прохання власниці) */
export function CartOffers() {
  const { t } = useTranslation()
  const { supplies } = useOffers()
  if (!supplies.length) return null
  return (
    <section className="mt-6" aria-labelledby="supplies-title">
      <h2 id="supplies-title" className="font-display text-xl font-extrabold text-brand-600">
        {t('promo.suppliesTitle')}
      </h2>
      <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
        {supplies.map((p) => (
          <OfferRow key={p.id} product={p} source="supplies" />
        ))}
      </ul>
    </section>
  )
}

/** «Ще 150 грн до безкоштовної доставки» й кілька недорогих рослин. Поріг не вказано в адмінці — нічого не показуємо */
export function FreeShipping({ subtotal }: { subtotal: number }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { freeShipFrom } = usePromo()
  const { cheap } = useOffers()
  if (freeShipFrom <= 0) return null
  const left = freeShipFrom - subtotal
  return (
    <section className="mt-3 rounded-2xl border-2 border-sand-200 bg-sand-50 px-4 py-3">
      <p className="flex items-center gap-2 font-bold" aria-live="polite">
        <Truck size={18} strokeWidth={2.25} className="shrink-0 text-brand-600" aria-hidden />
        {left > 0 ? t('promo.freeShippingLeft', { amount: formatPrice(left, lang) }) : t('promo.freeShipping')}
      </p>
      {left > 0 && (
        <>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-sand-200" aria-hidden>
            <div
              className="h-full rounded-full bg-brand-600 transition-[width] duration-500"
              style={{ width: `${Math.round((subtotal / freeShipFrom) * 100)}%` }}
            />
          </div>
          {cheap.length > 0 && (
            <>
              <p className="mt-2 text-sm text-sand-700">{t('promo.freeShippingHint')}</p>
              <ul>
                {cheap.map((p) => (
                  <OfferRow key={p.id} product={p} source="cheap" />
                ))}
              </ul>
            </>
          )}
        </>
      )}
    </section>
  )
}
