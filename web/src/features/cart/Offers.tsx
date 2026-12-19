import { Heart, Plus, Truck } from 'lucide-react'
import { useMemo, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLang } from '../../i18n'
import { formatPrice, pick } from '../../lib/format'
import { track } from '../../lib/monitoring'
import { PLANT_CATEGORY } from '../../lib/plants'
import { discounted } from '../../lib/promo'
import type { Product } from '../../lib/types'
import { cartPhoto, useMarkName } from '../../shared/kinds'
import { SmallImage, SucculentIcon } from '../../shared/ui'
import { useAllProducts } from '../catalog/api'
import { useCategories } from '../catalog/categories'
import { useFavorites } from '../favorites/favoritesStore'
import { useCart } from './cartStore'
import { genusOf, toCartItem, usePromo } from './promo'

const UPSELL_SHOWN = 4
const CHEAP_SHOWN = 3
const SUPPLIES_SHOWN = 3
// Що радимо першим; решта категорій — у порядку з адмінки
const SUPPLIES_FIRST = ['soil', 'pots', 'fertilizers']

/**
 * Що запропонувати до кошика (лише те, що є в наявності й чого в кошику ще немає):
 * - upsell — зі знижкою: спершу «Улюблене», далі схожі (той самий рід або селекціонер, що й у рослин кошика);
 * - supplies — по одному товару з інших категорій (ґрунт, горщики, добрива), якщо їх показано на сайті;
 * - cheap — найдешевші рослини, щоб дотягнути до безкоштовної доставки (без повторів із upsell).
 */
function useOffers() {
  const items = useCart((s) => s.items)
  const favorites = useFavorites((s) => s.ids)
  const { data } = useAllProducts()
  const { visible } = useCategories()
  const { upsellPercent, upsellMax } = usePromo()
  const visibleKey = visible.join(',')

  return useMemo(() => {
    const all = data ?? []
    const shown = visibleKey.split(',')
    const inCart = new Set(items.map((i) => i.productId))
    const cart = all.filter((p) => inCart.has(p.id))
    const cartPlants = cart.filter((p) => p.category === PLANT_CATEGORY)
    const free = all.filter((p) => !inCart.has(p.id) && p.stock > 0 && shown.includes(p.category))
    const plants = free.filter((p) => p.category === PLANT_CATEGORY)

    const genera = new Set(cartPlants.map(genusOf))
    const breeders = new Set(cartPlants.map((p) => p.breeder).filter(Boolean))
    const likeness = (p: Product) => (genera.has(genusOf(p)) ? 1 : 0) + (p.breeder && breeders.has(p.breeder) ? 1 : 0)
    const liked = favorites.flatMap((id) => plants.find((p) => p.id === id) ?? [])
    const similar = plants
      .filter((p) => !favorites.includes(p.id) && likeness(p) > 0)
      .sort((a, b) => likeness(b) - likeness(a) || a.price - b.price)
    // Знижка діє щонайбільше на upsellMax рослин — вибрали стільки, більше не пропонуємо
    const left = upsellMax - items.filter((i) => i.upsell).length
    const upsell =
      upsellPercent > 0 && left > 0
        ? [...liked.map((p) => ({ p, reason: 'favorite' as const })), ...similar.map((p) => ({ p, reason: 'similar' as const }))].slice(0, UPSELL_SHOWN)
        : []

    const taken = new Set(cart.map((p) => p.category))
    const supplies = cartPlants.length
      ? [...new Set([...SUPPLIES_FIRST.filter((c) => shown.includes(c)), ...shown])]
          .filter((c) => c !== PLANT_CATEGORY && !taken.has(c))
          .flatMap((c) => free.filter((p) => p.category === c).sort((a, b) => b.stock - a.stock)[0] ?? [])
          .slice(0, SUPPLIES_SHOWN)
      : []

    const offered = new Set(upsell.map((x) => x.p.id))
    const cheap = plants
      .filter((p) => !offered.has(p.id))
      .sort((a, b) => a.price - b.price)
      .slice(0, CHEAP_SHOWN)
    return { upsell, supplies, cheap }
  }, [data, items, favorites, visibleKey, upsellPercent, upsellMax])
}

/** Вузький рядок пропозиції: фото, назва, ціна й кнопка «+» — одне натискання додає в кошик */
function OfferRow({
  product,
  percent = 0,
  note,
  source,
}: {
  product: Product
  percent?: number
  note?: ReactNode
  source: 'upsell' | 'supplies' | 'cheap'
}) {
  const { t } = useTranslation()
  const lang = useLang()
  const markName = useMarkName()
  const add = useCart((s) => s.add)
  const name = markName(pick(product.name, lang), product.tags)
  const photo = cartPhoto(product)
  const price = discounted(product.price, percent)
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
            <span className="font-display font-extrabold text-sunset-600">{formatPrice(price, lang)}</span>
            {price < product.price && <s className="ml-1.5 text-sand-700">{formatPrice(product.price, lang)}</s>}
          </span>
          {note && <span className="flex items-center gap-1 text-xs text-sand-700">{note}</span>}
        </span>
      </Link>
      <button
        type="button"
        onClick={() => {
          add({ ...toCartItem(product), ...(source === 'upsell' ? { upsell: true } : {}) })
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

/** Під списком кошика: «Додайте до замовлення зі знижкою» і «Знадобиться для рослин» */
export function CartOffers() {
  const { t } = useTranslation()
  const { upsell, supplies } = useOffers()
  const { upsellPercent } = usePromo()
  return (
    <>
      {upsell.length > 0 && (
        <section className="mt-6" aria-labelledby="upsell-title">
          <h2 id="upsell-title" className="font-display text-xl font-extrabold text-brand-600">
            {t('promo.upsellTitle', { percent: upsellPercent })}
          </h2>
          <ul className="mt-1 grid gap-x-6 sm:grid-cols-2">
            {upsell.map(({ p, reason }) => (
              <OfferRow
                key={p.id}
                product={p}
                percent={upsellPercent}
                source="upsell"
                note={
                  <>
                    {reason === 'favorite' && <Heart size={12} strokeWidth={2.5} className="shrink-0 text-sunset-600" aria-hidden />}
                    {t(`promo.reason.${reason}`)}
                  </>
                }
              />
            ))}
          </ul>
        </section>
      )}
      {supplies.length > 0 && (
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
      )}
    </>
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
