import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { useMemo } from 'react'
import { db } from '../../firebase/config'
import { parsePromo, PROMO_DEFAULTS, promoPrices, type PromoSettings } from '../../lib/promo'
import type { Product } from '../../lib/types'
import { cartPhoto } from '../../shared/kinds'
import { useCart, type CartItem } from './cartStore'

// settings/shop: знижки й поріг безкоштовної доставки. Читають усі, змінює продавець (Rules: settings)
const shopRef = () => doc(db, 'settings', 'shop')
const KEY = ['settings', 'shop']
// Останні відомі числа — у браузері, щоб ціни в кошику не блимали, поки справжні вантажаться
const CACHE_KEY = 'succulents.promo'

function cached(): PromoSettings | undefined {
  try {
    const v = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null')
    return v ? parsePromo(v) : undefined
  } catch {
    return undefined
  }
}

function remember(s: PromoSettings) {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(s))
  } catch {
    /* приватний режим — просто без пам'яті */
  }
  return s
}

export function usePromoQuery() {
  return useQuery({
    queryKey: KEY,
    queryFn: async () => remember(parsePromo((await getDoc(shopRef())).data())),
    placeholderData: cached,
    staleTime: 60 * 1000,
  })
}

export const usePromo = (): PromoSettings => usePromoQuery().data ?? PROMO_DEFAULTS

export function useSavePromo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (s: PromoSettings) => setDoc(shopRef(), { ...s, updatedAt: serverTimestamp() }),
    onSuccess: (_, s) => queryClient.setQueryData(KEY, remember(s)),
  })
}

/** Ціни кошика зі знижками (попередній розрахунок — остаточно рахує createOrder) */
export function useCartPricing() {
  const items = useCart((s) => s.items)
  const promo = usePromo()
  return useMemo(() => {
    const prices = promoPrices(items, promo)
    const priceOf = (item: CartItem) => {
      const p = prices.get(item.productId) ?? { price: item.price }
      return { ...p, percent: p.promo === 'bundle' ? promo.bundlePercent : promo.upsellPercent }
    }
    const total = items.reduce((sum, i) => sum + priceOf(i).price * i.qty, 0)
    return { total, priceOf, freeShipping: promo.freeShipFrom > 0 && total >= promo.freeShipFrom }
  }, [items, promo])
}

/** Товар → позиція кошика */
export const toCartItem = (p: Product): Omit<CartItem, 'qty'> => ({
  productId: p.id,
  slug: p.slug,
  name: p.name,
  price: p.price,
  image: cartPhoto(p),
  maxQty: p.stock,
  cutting: p.tags?.includes('cutting') ?? false,
  baby: p.tags?.includes('baby') ?? false,
})

export const genusOf = (p: Product) => p.genus || p.name.uk.split(/\s+/)[0] || ''
