import { useQuery } from '@tanstack/react-query'
import { doc, getDoc } from 'firebase/firestore'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { db } from '../../firebase/config'
import { useLang } from '../../i18n'
import { formatPrice, pick } from '../../lib/format'
import type { OrderItem, Product } from '../../lib/types'
import { cartPhoto, KIND_ICONS, KIND_NOTE, kindsOf, useMarkName } from '../../shared/kinds'
import { ProductImage } from '../../shared/ui'

interface ProductRef {
  slug?: string
  image?: string
  /** Фото живця / дітки, якщо куплено живець чи дітку з окремим фото */
  kindPhoto?: string
  /** Теги товару — для старих замовлень без kinds */
  tags?: string[]
}

/**
 * Актуальні фото й адреси товарів замовлення. Потрібно для старих замовлень (без фото в знімку)
 * і для посилань на сторінку товару. Прихований чи видалений товар просто лишається без посилання.
 */
function useProductRefs(ids: string[]) {
  return useQuery({
    queryKey: ['productRefs', [...ids].sort()],
    staleTime: 10 * 60 * 1000,
    queryFn: async () => {
      const entries = await Promise.all(
        ids.map(async (id): Promise<[string, ProductRef]> => {
          try {
            const snap = await getDoc(doc(db, 'products', id))
            const data = snap.data() as Product | undefined
            return [id, { slug: data?.isActive ? data.slug : undefined, image: data?.images?.[0], kindPhoto: data && cartPhoto(data) !== data.images?.[0] ? cartPhoto(data) : undefined, tags: data?.tags }]
          } catch {
            return [id, {}] // Rules не дають читати прихований товар покупцю — це нормально.
          }
        }),
      )
      return Object.fromEntries(entries)
    },
  })
}

export function OrderItems({ items }: { items: OrderItem[] }) {
  const { t } = useTranslation()
  const lang = useLang()
  const markName = useMarkName()
  const { data: refs } = useProductRefs(items.map((i) => i.productId))

  return (
    <ul className="divide-y-2 divide-sand-200">
      {items.map((item) => {
        const ref = refs?.[item.productId]
        const kinds = item.kinds ?? kindsOf(ref?.tags)
        const name = markName(pick(item.name, lang), kinds)
        const cancelledQty = item.added ? 0 : (item.originalQty ?? item.qty) - item.qty
        const fullyCancelled = item.qty === 0
        return (
          <li key={item.productId} className={`flex items-center gap-3 py-3 ${fullyCancelled ? 'opacity-60' : ''}`}>
            <div className="w-16 shrink-0">
              <ProductImage src={ref?.kindPhoto ?? item.image ?? ref?.image} alt={name} />
            </div>
            <div className="min-w-0 flex-1">
              {kinds.map((k) => {
                const Icon = KIND_ICONS[k]
                return <Icon key={k} size={16} strokeWidth={2.5} className={`mr-1 inline align-[-2px] ${KIND_NOTE[k].icon}`} aria-hidden />
              })}
              {ref?.slug ? (
                <Link to={`/product/${ref.slug}`} className={`font-bold hover:text-brand-600 ${fullyCancelled ? 'line-through' : ''}`}>
                  {name}
                </Link>
              ) : (
                <span className={`font-bold ${fullyCancelled ? 'line-through' : ''}`}>{name}</span>
              )}
              <p className="text-sm text-sand-700">
                {item.qty} × {formatPrice(item.price, lang)}
                {item.originalPrice === undefined && item.promo && item.basePrice !== undefined && item.basePrice > item.price && (
                  <span className="ml-1.5">
                    <s>{formatPrice(item.basePrice, lang)}</s>{' '}
                    <span className="font-bold text-sunset-600">{t(`promo.mark.${item.promo}`, { percent: Math.round((1 - item.price / item.basePrice) * 100) })}</span>
                  </span>
                )}
                {item.originalPrice !== undefined && item.originalPrice !== item.price && (
                  <span className="ml-1.5 line-through">{t('orders.priceChanged', { price: formatPrice(item.originalPrice, lang) })}</span>
                )}
              </p>
              {item.added && <p className="text-sm font-medium text-brand-600">{t('orders.addedBySeller')}</p>}
              {cancelledQty > 0 && (
                <p className="text-sm font-medium text-red-700">
                  {fullyCancelled ? t('orders.itemCancelled') : t('orders.itemPartlyCancelled', { count: cancelledQty, total: item.originalQty })}
                </p>
              )}
            </div>
            <span className="font-display font-extrabold whitespace-nowrap">{formatPrice(item.price * item.qty, lang)}</span>
          </li>
        )
      })}
    </ul>
  )
}
