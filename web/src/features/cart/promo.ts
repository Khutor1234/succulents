import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { useMemo } from 'react'
import { db } from '../../firebase/config'
import { useTranslation } from 'react-i18next'
import { formatPrice } from '../../lib/format'
import { activeLevels, BUNDLE_SIZE, levelOf, orderBonus, orderValue, parsePromo, PROMO_DEFAULTS, promoPrices, type PromoSettings } from '../../lib/promo'
import { PLANT_CATEGORY } from '../../lib/plants'
import type { Product } from '../../lib/types'
import { cartPhoto } from '../../shared/kinds'
import { useWho } from '../auth/authStore'
import { useMyLevel } from '../account/level'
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

/**
 * Написи про бонуси й мінімальне замовлення — з числами з налаштувань. Вимкнено (0) — про це не пишемо:
 * текст або коротший, або null (тоді блоку немає).
 */
export function useShopTexts() {
  const { t } = useTranslation()
  const promo = usePromo()
  const { minOrder, bonusPercent, welcomeBonus } = promo
  // Зі знижками бонусів може бути менше (спільна межа) — тоді чесно «до 10%»
  const limited = promo.maxBenefit > 0 && bonusPercent + Math.max(promo.bundlePercent, ...promo.levels.map((l) => l.percent)) > promo.maxBenefit
  const percent = `${limited ? 'до ' : ''}${bonusPercent}%`
  const Percent = `${limited ? 'До ' : ''}${bonusPercent}%`
  const welcome = formatPrice(welcomeBonus, 'uk')
  const both = bonusPercent > 0 && welcomeBonus > 0
  return {
    /** «до 10%» і те саме з великої — для початку речення */
    percent,
    Percent,
    /** Унизу сайту; без мінімуму — рядка немає */
    footerMin: minOrder > 0 ? t('footer.minOrder', { min: formatPrice(minOrder, 'uk') }) : null,
    delivery: minOrder > 0 ? t('home.deliveryText', { min: formatPrice(minOrder, 'uk') }) : t('home.deliveryTextNoMin'),
    /** Гостю в кошику й оформленні; earned — бонуси з цього замовлення, копійки */
    guestHint: (earned: number) => {
      const amount = formatPrice(earned, 'uk')
      return both ? t('bonus.guestHint', { welcome, amount }) : bonusPercent > 0 ? t('bonus.guestHintPercent', { amount }) : welcomeBonus > 0 ? t('bonus.guestHintWelcome', { welcome }) : null
    },
    login: both ? t('auth.bonusHint', { welcome, percent }) : bonusPercent > 0 ? t('auth.bonusHintPercent', { percent: Percent }) : welcomeBonus > 0 ? t('auth.bonusHintWelcome', { welcome }) : null,
    balance: [
      bonusPercent > 0 ? t('account.balanceHint', { percent: Percent }) : t('account.balanceHintNoPercent'),
      promo.maxBonusPay > 0 && promo.maxBonusPay < 100 ? `${t('bonus.payLimit', { percent: promo.maxBonusPay })}.` : '',
    ]
      .filter(Boolean)
      .join(' '),
    verify: (email: string | null) => (welcomeBonus > 0 ? t('welcome.verify', { email, welcome }) : t('welcome.verifyNoBonus', { email })),
  }
}

export function useSavePromo() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (s: PromoSettings) => setDoc(shopRef(), { ...s, updatedAt: serverTimestamp() }),
    onSuccess: (_, s) => queryClient.setQueryData(KEY, remember(s)),
  })
}

/**
 * Рівень для теперішнього кошика: виконані замовлення разом із ним, за повною ціною (так само рахує createOrder) — досягли суми,
 * і знижка діє вже на це замовлення. reached — цей рівень дає саме кошик; guest — рівень, який гість отримав би з кабінетом.
 */
export function useOrderLevel() {
  const items = useCart((s) => s.items)
  const promo = usePromo()
  const who = useWho()
  const mine = useMyLevel()
  const sum = mine.spent + orderValue({ items })
  const found = levelOf(sum, promo)
  const levels = activeLevels(promo)
  const level = who === 'customer' ? found : undefined
  const next = levels.find((l) => l.from > sum)
  const from = found?.from ?? 0
  return {
    levels,
    level,
    at: level ? mine.levels.findIndex((l) => l.from === level.from) + 1 : 0,
    name: level?.name ?? promo.startName,
    reached: !!level && level.from !== mine.level?.from,
    guestLevel: who === 'guest' ? found : undefined,
    next,
    left: (next?.from ?? sum) - sum,
    /** Скільки відсотків шляху від теперішнього рівня до наступного пройдено */
    part: next ? Math.round(((sum - from) / (next.from - from)) * 100) : 100,
  }
}

/** Ціни кошика зі знижками (попередній розрахунок — остаточно рахує createOrder) */
export function useCartPricing() {
  const items = useCart((s) => s.items)
  const promo = usePromo()
  const { level } = useOrderLevel()
  const levelPercent = level?.percent ?? 0
  return useMemo(() => {
    const prices = promoPrices(items, promo, levelPercent)
    const priceOf = (item: CartItem) => {
      const p = prices.get(item.productId) ?? { price: item.price }
      return { ...p, percent: p.promo === 'bundle' ? promo.bundlePercent : levelPercent }
    }
    const total = items.reduce((sum, i) => sum + priceOf(i).price * i.qty, 0)
    // Скільки зекономлено всіма знижками разом (рівень і набори)
    const saved = items.reduce((sum, i) => sum + i.price * i.qty, 0) - total
    // З них — знижкою рівня: у кошику окремою плашкою (прохання власниці 20.12.2026)
    const savedLevel = items.reduce((sum, i) => (priceOf(i).promo === 'level' ? sum + (i.price - priceOf(i).price) * i.qty : sum), 0)
    /** Бонуси за цей кошик, якщо сплатити paid (після списання бонусів сума менша) */
    const bonusOf = (paid: number) => orderBonus({ full: total + saved, goods: total, paid }, promo)
    return { total, saved, savedLevel, bonusOf, priceOf, freeShipping: promo.freeShipFrom > 0 && total >= promo.freeShipFrom }
  }, [items, promo, levelPercent])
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

/** Число з id — щоб вибір рослин був ніби випадковий, але щоразу той самий */
const hash = (id: string) => [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261)

/**
 * На сторінках яких рослин показувати «Разом дешевше»: share % усіх рослин у наявності, вибраних раз і назавжди за id.
 * Лише ті, для кого набір можна зібрати (є ще дві того ж роду), тож може вийти й менше.
 */
export function bundlePlants(products: Product[], share: number) {
  const plants = products.filter((p) => p.category === PLANT_CATEGORY && p.stock > 0)
  const sizes = new Map<string, number>()
  for (const p of plants) sizes.set(genusOf(p), (sizes.get(genusOf(p)) ?? 0) + 1)
  const able = plants.filter((p) => sizes.get(genusOf(p))! >= BUNDLE_SIZE).sort((a, b) => hash(a.id) - hash(b.id) || a.id.localeCompare(b.id))
  return { ids: new Set(able.slice(0, Math.round((plants.length * share) / 100)).map((p) => p.id)), plants: plants.length }
}

export const genusOf = (p: Product) => p.genus || p.name.uk.split(/\s+/)[0] || ''
