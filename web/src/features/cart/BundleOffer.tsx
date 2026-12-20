import { Check, Plus } from 'lucide-react'
import { Fragment, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLang } from '../../i18n'
import { formatPrice, pick } from '../../lib/format'
import { track } from '../../lib/monitoring'
import { PLANT_CATEGORY } from '../../lib/plants'
import { BUNDLE_SIZE, discounted } from '../../lib/promo'
import type { Product } from '../../lib/types'
import { cartPhoto, useMarkName } from '../../shared/kinds'
import { ProductImage } from '../../shared/ui'
import { useAllProducts } from '../catalog/api'
import { useFavorites } from '../favorites/favoritesStore'
import { useCart } from './cartStore'
import { bundlePlants, genusOf, toCartItem, useOrderLevel, usePromo } from './promo'

/**
 * «Разом дешевше» на сторінці рослини: вона й ще дві того самого роду зі знижкою, одна кнопка.
 * Дві інші — спершу з «Улюбленого», далі найближчі за ціною. Рослини, що вже в іншому наборі кошика, не беремо
 * (інакше той набір розпався б). Немає трьох рослин роду в наявності — блоку немає.
 * На скількох рослинах показувати — bundleShare у «Налаштуваннях» (bundlePlants).
 */
export function BundleOffer({ product }: { product: Product }) {
  const { t } = useTranslation()
  const lang = useLang()
  const markName = useMarkName()
  const { bundlePercent, bundleShare } = usePromo()
  const { level } = useOrderLevel()
  const { data } = useAllProducts()
  const favorites = useFavorites((s) => s.ids)
  const items = useCart((s) => s.items)
  const addBundle = useCart((s) => s.addBundle)
  const offered = useMemo(() => bundlePlants(data ?? [], bundleShare).ids, [data, bundleShare])
  // Знижки не додаються, діє більша. Набір видно й тоді, коли рівень дає не менше (прохання власниці 20.12.2026: схований виглядав як поломка)
  const byLevel = (level?.percent ?? 0) >= bundlePercent
  const percent = byLevel ? level!.percent : bundlePercent
  if (bundlePercent <= 0 || product.category !== PLANT_CATEGORY || product.stock <= 0 || !data) return null

  const bundleOf = (id: string) => items.find((i) => i.productId === id)?.bundle
  // Набір діє, поки в кошику всі три; розпався — його рослини знову можна брати в новий
  const whole = (key?: string) => !!key && items.filter((i) => i.bundle === key).length === BUNDLE_SIZE
  const current = bundleOf(product.id)
  const added = whole(current)
  if (!added && !offered.has(product.id)) return null
  const genus = genusOf(product)
  const others = added
    ? data.filter((p) => p.id !== product.id && bundleOf(p.id) === current)
    : data
        .filter((p) => p.id !== product.id && p.category === PLANT_CATEGORY && p.stock > 0 && genusOf(p) === genus && !whole(bundleOf(p.id)))
        .sort(
          (a, b) =>
            Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)) ||
            Math.abs(a.price - product.price) - Math.abs(b.price - product.price) ||
            a.name.uk.localeCompare(b.name.uk, 'uk'),
        )
        .slice(0, BUNDLE_SIZE - 1)
  const set = [product, ...others]
  if (set.length < BUNDLE_SIZE) return null

  const full = set.reduce((sum, p) => sum + p.price, 0)
  const price = set.reduce((sum, p) => sum + discounted(p.price, percent), 0)
  return (
    <section className="mt-6 max-w-lg rounded-3xl border-2 border-sand-200 bg-sand-50 p-4" aria-labelledby="bundle-title">
      <h2 id="bundle-title" className="flex items-center gap-2.5 font-display text-xl font-extrabold text-brand-600">
        {t(byLevel ? 'promo.bundleTitleLevel' : 'promo.bundleTitle')}
        <span className="rounded-full bg-sunset-100 px-2.5 py-0.5 text-base text-sunset-700">{t('promo.mark.upsell', { percent })}</span>
      </h2>
      {byLevel && <p className="mt-1 text-sm text-sand-700">{t('promo.bundleByLevel', { name: level!.name })}</p>}
      <div className="mt-3 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)_auto_minmax(0,1fr)] gap-x-1.5">
        {set.map((p, i) => {
          const name = markName(pick(p.name, lang), p.tags)
          const body = (
            <>
              <ProductImage src={cartPhoto(p)} alt="" />
              <span className="mt-1.5 line-clamp-2 text-xs leading-snug font-bold break-words">{name}</span>
            </>
          )
          return (
            <Fragment key={p.id}>
              {i > 0 && <Plus size={16} strokeWidth={2.5} className="mt-8 text-sand-700 sm:mt-14" aria-hidden />}
              {p.id === product.id ? (
                <div>{body}</div>
              ) : (
                <Link to={`/product/${p.slug}`} className="hover:text-brand-600">
                  {body}
                </Link>
              )}
            </Fragment>
          )
        })}
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
        <p className="whitespace-nowrap">
          <span className="font-display text-2xl font-extrabold text-sunset-600">{formatPrice(price, lang)}</span>
          <s className="ml-2 text-sand-700">{formatPrice(full, lang)}</s>
        </p>
        {added ? (
          <Link to="/cart" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 font-bold text-sand-50 hover:bg-brand-700">
            <Check size={18} strokeWidth={2.5} aria-hidden />
            {t('promo.bundleAdded')}
          </Link>
        ) : (
          <button
            type="button"
            onClick={() => {
              addBundle(
                set.map(toCartItem),
                set
                  .map((p) => p.id)
                  .sort()
                  .join('+'),
              )
              track('bundle_add', { productId: product.id })
            }}
            className="inline-flex min-h-11 items-center rounded-xl bg-dune-300 px-5 font-bold text-dune-ink transition-transform hover:bg-dune-500 active:scale-[0.97]"
          >
            {t('promo.bundleAdd')}
          </button>
        )}
      </div>
    </section>
  )
}
