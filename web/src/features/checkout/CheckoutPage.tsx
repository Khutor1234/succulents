import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { httpsCallable } from 'firebase/functions'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useTranslation } from 'react-i18next'
import { useMarkName } from '../../shared/kinds'
import { Link, Navigate } from 'react-router'
import { CreditCard, Truck, User } from 'lucide-react'
import { reportError, track } from '../../lib/monitoring'
import { ICON } from '../../shared/icon'
import { useBonusBalance } from '../account/api'
import { useDeliveryProfile, useSaveDeliveryProfile } from '../account/profile'
import { functions } from '../../firebase/config'
import { useLang } from '../../i18n'
import { formatPrice, pick } from '../../lib/format'
import { ButtonDesert } from '../../shared/desert'
import { Button, Input, ProductImage, Section } from '../../shared/ui'
import { useAuth, useWho } from '../auth/authStore'
import { CartChanges } from '../cart/CartChanges'
import { itemKinds, useCart } from '../cart/cartStore'
import { useCartPricing, usePromo, usePromoQuery, useShopTexts } from '../cart/promo'
import { bonusLimit } from '../../lib/promo'
import { useCartChanges, useCartSync } from '../cart/useCartSync'
import { checkoutSchema, type CheckoutData, type CheckoutInput } from './schema'

interface CreateOrderRequest {
  items: { productId: string; qty: number; bundle?: string }[]
  customer: CheckoutData
  lang: string
  useBonuses: boolean
  requestId: string
}
interface CreateOrderResponse {
  orderId: string
  number: string
  total: number
  bonusUsed: number
  bonusEarned: number
  telegramKey?: string
  telegramLinked?: boolean
}

/**
 * Контакти й доставка з останнього замовлення на цьому пристрої — щоб наступного разу не вводити знову
 * (особливо для гостей, у яких немає кабінету). Лише в браузері покупця; помилки сховища просто ігноруємо.
 */
const LAST_DELIVERY_KEY = 'succulents.lastDelivery'
const DELIVERY_KEYS = ['fullName', 'phone', 'email', 'city', 'warehouse'] as const
type SavedDelivery = Partial<Record<(typeof DELIVERY_KEYS)[number], string>>

function loadLastDelivery(): SavedDelivery | null {
  try {
    const raw = localStorage.getItem(LAST_DELIVERY_KEY)
    return raw ? (JSON.parse(raw) as SavedDelivery) : null
  } catch {
    return null
  }
}

function saveLastDelivery(customer: CheckoutData) {
  try {
    const prev = loadLastDelivery()
    const data: SavedDelivery = Object.fromEntries(DELIVERY_KEYS.map((k) => [k, customer[k] || prev?.[k] || '']))
    localStorage.setItem(LAST_DELIVERY_KEY, JSON.stringify(data))
  } catch {
    // Приватний режим чи заблоковане сховище — нічого страшного.
  }
}

const createOrder = httpsCallable<CreateOrderRequest, CreateOrderResponse>(functions, 'createOrder')

export function CheckoutPage() {
  const { t } = useTranslation()
  const markName = useMarkName()
  const lang = useLang()
  const queryClient = useQueryClient()
  const { items, clear } = useCart()
  const { total: subtotal, bonusOf, priceOf, freeShipping } = useCartPricing()
  const user = useAuth((s) => s.user)
  // Поки вхід перевіряється — за типом відвідувача з минулого разу, щоб поле email не блимало
  const who = useWho()
  const signedIn = user ? !!user.email : who !== 'guest'
  const { balance } = useBonusBalance()
  const [applyBonuses, setApplyBonuses] = useState(true)
  const [submitError, setSubmitError] = useState<'generic' | 'min' | 'changed' | 'welcome' | null>(null)
  const [placed, setPlaced] = useState<CreateOrderResponse | null>(null)
  // Перед оформленням звіряємо кошик (ціни й наявність могли змінитися, поки людина вибирала)
  const { sync: syncCart } = useCartSync()
  const [lastDelivery] = useState(loadLastDelivery)
  // Одна мітка на це оформлення: якщо відповідь сервера загубилась і покупець натисне ще раз,
  // сервер поверне вже створене замовлення замість другого (createOrder, requestId). Так само — і швидкий подвійний клік
  const [requestId] = useState(() => crypto.randomUUID())
  const filledFromDevice = !!lastDelivery

  // Лише попередній розрахунок для показу — точну суму рахує сервер.
  const promo = usePromo()
  const canSpend = Math.min(balance, bonusLimit(subtotal, promo))
  const bonusUsed = user && applyBonuses ? canSpend : 0
  const toPay = subtotal - bonusUsed
  const { isSuccess: promoKnown, isPlaceholderData: promoOld } = usePromoQuery()
  const texts = useShopTexts()
  const willEarn = bonusOf(toPay)
  const bonusNote = user ? (willEarn > 0 ? t('bonus.willEarn', { amount: formatPrice(willEarn, lang) }) : null) : texts.guestHint(willEarn)

  const {
    register,
    handleSubmit,
    getValues,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutInput, unknown, CheckoutData>({
    resolver: zodResolver(checkoutSchema),
    // Дані з минулого замовлення на цьому пристрої; залогіненому email — завжди з акаунта.
    defaultValues: { ...lastDelivery, email: user?.email ?? lastDelivery?.email ?? '', paymentMethod: 'card_transfer' },
  })

  // Firebase може повідомити про залогіненого користувача вже після першого рендера форми.
  useEffect(() => {
    // Залогіненому — завжди email акаунта (навіть якщо з минулого гостьового замовлення підставився інший)
    if (user?.email && getValues('email') !== user.email) setValue('email', user.email)
  }, [user, getValues, setValue])

  // Збережені в кабінеті дані доставки підставляємо в порожні поля (те, що покупець уже ввів, не чіпаємо).
  const { data: profile } = useDeliveryProfile()
  const saveProfile = useSaveDeliveryProfile()
  const [rememberProfile, setRememberProfile] = useState(true)
  useEffect(() => {
    if (!profile) return
    for (const key of ['fullName', 'phone', 'city', 'warehouse'] as const) {
      if (profile[key] && !getValues(key)) setValue(key, profile[key])
    }
  }, [profile, getValues, setValue])

  // Перевіряємо раніше за порожній кошик: після clear() кошик порожній, але треба йти на сторінку успіху.
  if (placed) {
    return <Navigate to={`/order/success/${placed.number}`} state={{ bonusEarned: placed.bonusEarned, telegramKey: placed.telegramKey, telegramLinked: placed.telegramLinked }} replace />
  }
  if (items.length === 0) return <Navigate to="/cart" replace />
  // Сума менша за мінімальну — назад у кошик, там видно, скільки ще додати.
  // Мінімум міг змінитись — чекаємо свіжого числа, а не судимо за збереженим
  if (promoKnown && !promoOld && subtotal < promo.minOrder) return <Navigate to="/cart" replace />

  const err = (key?: string) => (key ? t(key) : undefined)

  async function onSubmit(customer: CheckoutData) {
    setSubmitError(null)
    track('checkout_submit', { items: items.length, subtotal, useBonuses: bonusUsed > 0 })
    try {
      const { data } = await createOrder({
        // Знижки сервер рахує сам — передаємо лише, звідки рослина в кошику
        items: items.map((i) => ({ productId: i.productId, qty: i.qty, ...(i.bundle ? { bundle: i.bundle } : {}) })),
        customer,
        lang,
        useBonuses: bonusUsed > 0,
        requestId,
      })
      saveLastDelivery(customer)
      if (user && rememberProfile) {
        // Не блокуємо успіх замовлення, якщо збереження профілю раптом не вдасться.
        const { fullName, phone, city, warehouse } = customer
        saveProfile.mutate({ fullName, phone, city, warehouse })
      }
      track('order_placed', { orderId: data.orderId, number: data.number, total: data.total, bonusUsed: data.bonusUsed })
      setPlaced(data)
      clear()
      useCartChanges.getState().dismiss()
      void queryClient.invalidateQueries({ queryKey: ['bonuses'] })
      void queryClient.invalidateQueries({ queryKey: ['orders', 'mine'] })
    } catch (e) {
      // Невдале замовлення — найважливіша помилка магазину: шлемо в Sentry з кошиком (без особистих даних).
      const details = (e as { details?: { reason?: string; productId?: string } }).details
      if (details?.reason === 'min-order') {
        setSubmitError('min')
        // Мінімум щойно змінили в налаштуваннях — перечитуємо
        void queryClient.invalidateQueries({ queryKey: ['settings', 'shop'] })
        return
      }
      if (details?.reason === 'welcome-used') {
        setSubmitError('welcome')
        void queryClient.invalidateQueries({ queryKey: ['bonuses'] })
        return
      }
      // Товар розкупили, приховали чи змінили — це не збій: звіряємо кошик, пояснюємо, що змінилось.
      if (details?.productId) {
        track('checkout_cart_outdated', { productId: details.productId })
        await syncCart()
        setSubmitError('changed')
        return
      }
      reportError(e, {
        action: 'create_order',
        code: (e as { code?: string }).code,
        items: items.map((i) => ({ productId: i.productId, qty: i.qty })),
        subtotal,
        useBonuses: bonusUsed > 0,
        guest: !user,
      })
      setSubmitError('generic')
    }
  }

  return (
    <div className="mx-auto max-w-5xl">
      <div className="grid gap-8 md:grid-cols-[1fr_320px]">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div>
            <CartChanges />
            {!user && <p className="text-sand-700">{t(filledFromDevice ? 'checkout.filledFromDevice' : 'checkout.guestHint')}</p>}
          </div>

          <Section title={t('checkout.contacts')} icon={<User {...ICON} />}>
            <Input label={t('checkout.fullName')} autoComplete="name" {...register('fullName')} error={err(errors.fullName?.message)} />
            <Input label={t('checkout.phone')} type="tel" autoComplete="tel" placeholder="+380 67 123 45 67" {...register('phone')} error={err(errors.phone?.message)} />
            {/* Лише гостю (обов'язкове): залогіненому email беремо з акаунта, і сервер однаково бере його звідти (прохання власниці 19.12.2026). */}
            {!signedIn && <Input label={t('checkout.email')} type="email" autoComplete="email" {...register('email')} error={err(errors.email?.message)} />}
          </Section>

          <Section title={t('checkout.delivery')} icon={<Truck {...ICON} />}>
            <Input label={t('checkout.city')} autoComplete="address-level2" {...register('city')} error={err(errors.city?.message)} />
            <Input label={t('checkout.warehouse')} placeholder="№ 12" {...register('warehouse')} error={err(errors.warehouse?.message)} />
            <Input label={t('checkout.comment')} {...register('comment')} />
            {user && (
              <label className="flex min-h-11 cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  checked={rememberProfile}
                  onChange={(e) => setRememberProfile(e.target.checked)}
                  className="h-5 w-5 accent-brand-600"
                />
                {t('profile.remember')}
              </label>
            )}
          </Section>

          <Section title={t('checkout.payment')} icon={<CreditCard {...ICON} />}>
            {/* Єдиний спосіб — передоплата; поле лишається прихованим, щоб формат замовлення не змінювався. */}
            <input type="hidden" value="card_transfer" {...register('paymentMethod')} />
            <div className="rounded-xl border-2 border-brand-500 bg-brand-50 px-4 py-3">
              <p className="font-bold">{t('checkout.prepaymentTitle')}</p>
              <p className="mt-1 text-sm text-sand-700">{t('checkout.prepaymentText')}</p>
            </div>
          </Section>

          {submitError && (
            <p className="text-red-700">
              {submitError === 'min'
                ? t('checkout.errorMinOrder', { amount: formatPrice(promo.minOrder, lang) })
                : submitError === 'changed'
                  ? t('checkout.errorCartChanged')
                  : submitError === 'welcome'
                    ? t('checkout.errorWelcomeUsed')
                    : t('checkout.error')}
            </p>
          )}
          <Button type="submit" variant="sand" disabled={isSubmitting} className="group/buy relative min-h-14 w-full overflow-hidden px-12 text-lg">
            <ButtonDesert edge />
            <span className="relative">{isSubmitting ? t('checkout.submitting') : t('checkout.submit')}</span>
          </Button>
        </form>

        <aside className="h-fit overflow-hidden rounded-3xl bg-brand-600 text-sand-100 md:sticky md:top-32">
          <div className="p-5">
            <ul className="space-y-2 text-sm">
              {items.map((i) => (
                <li key={i.productId} className="flex items-center gap-3">
                  <span className="w-12 shrink-0">
                    <ProductImage src={i.image} alt="" />
                  </span>
                  <span className="min-w-0 flex-1">
                    {markName(pick(i.name, lang), itemKinds(i))} × {i.qty}
                  </span>
                  <span className="shrink-0 text-right">
                    {priceOf(i).promo && <s className="block text-xs text-sand-300">{formatPrice(i.price * i.qty, lang)}</s>}
                    {formatPrice(priceOf(i).price * i.qty, lang)}
                  </span>
                </li>
              ))}
            </ul>
            {freeShipping && <p className="mt-3 text-sm font-bold text-sand-50">{t('promo.freeShipping')}</p>}
            {bonusUsed > 0 && (
              <div className="mt-4 space-y-1 border-t border-brand-500 pt-4 text-sm">
                <p className="flex justify-between">
                  <span>{t('cart.total')}</span>
                  <span>{formatPrice(subtotal, lang)}</span>
                </p>
                <p className="flex justify-between text-sand-300">
                  <span>{t('bonus.discount')}</span>
                  <span>−{formatPrice(bonusUsed, lang)}</span>
                </p>
              </div>
            )}
            <p className="mt-4 flex items-baseline justify-between border-t border-brand-500 pt-4 font-bold text-sand-50">
              <span>{t('bonus.toPay')}</span>
              <span className="font-display text-2xl font-extrabold">{formatPrice(toPay, lang)}</span>
            </p>

            {user && balance > 0 && (
              <label className="mt-4 flex min-h-11 cursor-pointer items-center gap-3 rounded-xl bg-brand-700 px-3 py-2.5">
                <input
                  type="checkbox"
                  checked={applyBonuses}
                  onChange={(e) => setApplyBonuses(e.target.checked)}
                  className="h-5 w-5 accent-sunset-500"
                />
                <span>
                  <span className="block font-bold text-sand-50">
                    {t('bonus.useBalance', { amount: formatPrice(canSpend, lang) })}
                  </span>
                  <span className="text-xs">
                    {t('bonus.available', { amount: formatPrice(balance, lang) })}
                    {canSpend < balance && promo.maxBonusPay > 0 && `. ${t('bonus.payLimit', { percent: promo.maxBonusPay })}`}
                  </span>
                </span>
              </label>
            )}
            {bonusNote && (
              <p className="mt-4 rounded-xl bg-sand-50 px-3 py-2.5 text-sm text-ink">
                {bonusNote}{' '}
                {!user && (
                  <Link to="/login" className="font-bold text-brand-600 underline">
                    {t('bonus.signIn')}
                  </Link>
                )}
              </p>
            )}
          </div>
        </aside>
      </div>
    </div>
  )
}
