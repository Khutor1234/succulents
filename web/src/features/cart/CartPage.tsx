import { Info, Trash } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { KIND_NOTE, kindsOf, useMarkName } from '../../shared/kinds'
import { ButtonDesert, DesertScene, GrowingOasis } from '../../shared/desert'
import { useWho } from '../auth/authStore'
import { Link } from 'react-router'
import { useLang } from '../../i18n'
import { formatPrice, pick } from '../../lib/format'
import { PageTitle, ProductImage } from '../../shared/ui'
import { LevelBadge } from '../account/LevelBadge'
import { PromoMark } from '../orders/PromoMark'
import { CartChanges } from './CartChanges'
import { itemKinds, useCart } from './cartStore'
import { CartOffers, FreeShipping } from './Offers'
import { useCartPricing, useOrderLevel, usePromo } from './promo'
import { useCartSync } from './useCartSync'

export function CartPage() {
  const { t } = useTranslation()
  const markName = useMarkName()
  const lang = useLang()
  const { items, setQty, remove } = useCart()
  const { total, saved, savedLevel, bonusOf, priceOf } = useCartPricing()
  // Звіряємо кошик із магазином: ціни, наявність, приховані товари
  useCartSync()
  const { at } = useOrderLevel()
  const belowMin = total < usePromo().minOrder

  if (items.length === 0) {
    return (
      <div>
        <PageTitle>{t('cart.title')}</PageTitle>
        <CartChanges />
        <div className="rounded-3xl border-2 border-dashed border-sand-300 px-6 py-8 text-center">
          <DesertScene />
          <p className="mt-4 font-bold">{t('cart.empty')}</p>
          <Link to="/c/plants" className="mt-6 inline-block rounded-xl bg-brand-600 px-6 py-3.5 font-bold text-sand-50 hover:bg-brand-700">
            {t('home.toCatalog')}
          </Link>
        </div>
      </div>
    )
  }

  // Кнопку, яку можна натиснути, видно одразу (зафарбована); більше додати не можна — бліда, без фону, і підпис під лічильником
  const step =
    'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-600 text-lg font-bold leading-none text-sand-50 transition-colors hover:bg-brand-700 active:scale-90 disabled:cursor-not-allowed disabled:bg-transparent disabled:text-sand-300 disabled:active:scale-100'

  return (
    <div className="mx-auto max-w-5xl">
      <CartChanges />
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        <div className="min-w-0">
        <ul className="divide-y-2 divide-sand-200 rounded-3xl border-2 border-sand-200 bg-sand-50">
          {items.map((item) => {
            const name = pick(item.name, lang)
            const { price, promo, percent } = priceOf(item)
            return (
              // Сітка: фото зліва на всю висоту, праворуч назва й ціна, під ними лічильник і сума —
              // так рядок не «розлазиться» на вузьких екранах (iPhone ≈ 390px).
              <li key={item.productId} className="grid grid-cols-[72px_minmax(0,1fr)] gap-x-3 gap-y-3 p-4 sm:grid-cols-[88px_minmax(0,1fr)] sm:p-4">
                <Link to={`/product/${item.slug}`} className="row-span-2 self-start">
                  <ProductImage src={item.image} alt={name} />
                </Link>

                <div className="min-w-0">
                  <Link to={`/product/${item.slug}`} className="line-clamp-2 leading-snug font-bold hover:text-brand-600">
                    {markName(name, itemKinds(item))}
                  </Link>
                  <p className="mt-0.5 text-sm text-sand-700">
                    {promo && <s className="mr-1.5">{formatPrice(item.price, lang)}</s>}
                    {t('cart.perItem', { price: formatPrice(price, lang) })}
                    {promo && <PromoMark promo={promo} percent={percent} level={at} />}
                  </p>
                  {/* З набору прибрали рослину — знижка більше не діє, пояснюємо чому */}
                  {item.bundle && promo !== 'bundle' && <p className="text-xs text-sand-700">{t('promo.bundleBroken')}</p>}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
                  <div className="flex items-center gap-1 rounded-xl border-2 border-sand-200 bg-sand-50 p-0.5" role="group" aria-label={t('cart.quantity')}>
                    {/* Мінус на одній штуці прибирає товар з кошика — тоді замість мінуса смітник */}
                    {item.qty > 1 ? (
                      <button className={step} onClick={() => setQty(item.productId, item.qty - 1)} aria-label={t('cart.decrease')}>
                        −
                      </button>
                    ) : (
                      <button
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border-2 border-red-700 text-red-700 transition-colors hover:bg-red-50 active:scale-90"
                        onClick={() => remove(item.productId)}
                        aria-label={`${t('cart.remove')}: ${name}`}
                        title={t('cart.remove')}
                      >
                        <Trash size={18} strokeWidth={2.2} aria-hidden />
                      </button>
                    )}
                    <span className="w-8 text-center font-bold tabular-nums" aria-live="polite">
                      {item.qty}
                    </span>
                    <button
                      className={step}
                      onClick={() => setQty(item.productId, item.qty + 1)}
                      disabled={item.qty >= item.maxQty}
                      aria-label={item.qty >= item.maxQty ? t('cart.noMore') : t('cart.increase')}
                    >
                      +
                    </button>
                  </div>
                  <span className="ml-auto font-display text-lg font-extrabold whitespace-nowrap text-sunset-600">
                    {formatPrice(price * item.qty, lang)}
                  </span>
                </div>
                {/* Живець чи дітка — нагадуємо ще раз перед оформленням, що це одна маленька рослинка */}
                {kindsOf(itemKinds(item)).map((kind) => (
                  <p key={kind} className={`col-span-2 flex gap-2 rounded-xl px-3 py-2 text-xs leading-relaxed text-ink ${KIND_NOTE[kind].box}`}>
                    <Info size={15} strokeWidth={2.4} className={`mt-px shrink-0 ${KIND_NOTE[kind].icon}`} aria-hidden />
                    <span>
                      <strong>{t(`tags.${kind}`)}:</strong> {t(`cart.${kind}Note`, { count: item.qty })}
                    </span>
                  </p>
                ))}
              </li>
            )
          })}
        </ul>
        <CartOffers />
        </div>
        <div className="lg:sticky lg:top-32">
          <div className="rounded-3xl bg-brand-600 p-5 text-sand-50">
            <MinOrderProgress subtotal={total} />
            <p className="mt-5 flex items-baseline justify-between gap-4 text-lg">
              {t('cart.total')} <strong className="font-display text-3xl font-extrabold">{formatPrice(total, lang)}</strong>
            </p>
            <Benefits earned={bonusOf(total)} saved={saved - savedLevel} savedLevel={savedLevel} level={at} />
            <LevelLine />
            {belowMin ? (
              // Нижче мінімуму оформити не можна — кнопка неактивна, пояснення над нею
              <span aria-disabled="true" className="mt-4 flex min-h-14 cursor-not-allowed items-center justify-center rounded-xl bg-brand-700 px-6 font-bold text-sand-300">
                {t('cart.checkout')}
              </span>
            ) : (
              <Link
                to="/checkout"
                className="group/buy relative mt-4 flex min-h-14 items-center justify-center overflow-hidden rounded-xl bg-linear-to-b from-dune-100 to-dune-300 px-12 text-center text-lg font-bold text-dune-ink transition-transform active:scale-[0.97]"
              >
                <ButtonDesert edge />
                <span className="relative">{t('cart.checkout')}</span>
              </Link>
            )}
          </div>
          <FreeShipping subtotal={total} />
        </div>
      </div>
    </div>
  )
}

/** Шкала до мінімального замовлення (число — з налаштувань): «Додайте ще 150 грн, щоб оформити», а над нею дедалі більша оаза. */
function MinOrderProgress({ subtotal }: { subtotal: number }) {
  const { t } = useTranslation()
  const lang = useLang()
  const { minOrder } = usePromo()
  if (!minOrder) return null
  const percent = Math.min(100, Math.round((subtotal / minOrder) * 100))
  const left = minOrder - subtotal
  return (
    <div>
      <GrowingOasis percent={percent} />
      <div
        className="h-2.5 overflow-hidden rounded-full bg-brand-700"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-label={t('cart.minOrderProgress')}
      >
        <div className="h-full rounded-full bg-dune-300 transition-[width] duration-500 ease-out" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-2 text-sm text-sand-100">
        {left > 0 ? (
          <>
            {t('cart.minOrderLeft', { amount: formatPrice(left, lang) })}{' '}
            <span className="text-sand-300">{t('cart.minOrderNote', { amount: formatPrice(minOrder, lang) })}</span>
          </>
        ) : (
          t('cart.minOrderReached')
        )}
      </p>
    </div>
  )
}

/** Рядок про рівень покупця разом із цим кошиком: який є (чи якого щойно досягли), скільки до наступного (докладно — у кабінеті); гостю — що рівні існують */
function LevelLine() {
  const { t } = useTranslation()
  const lang = useLang()
  const guest = useWho() === 'guest'
  const { levels, level, at, name, reached, guestLevel, next, left, part } = useOrderLevel()
  if (!levels.length) return null
  return (
    <Link to={guest ? '/login?mode=signup' : '/account'} className={`metal-${at} group mt-3 flex items-center gap-3 rounded-2xl bg-brand-700 px-3 py-2.5 text-sm text-sand-100 ${guest ? '' : 'border border-(--metal-line)'}`}>
      {!guest && <LevelBadge i={at} className="h-10 w-10" />}
      <span className="min-w-0 flex-1 underline-offset-2 group-hover:underline">
      {guest ? (
        guestLevel ? t('level.guestReached', { percent: guestLevel.percent }) : t('level.guest', { percent: Math.max(...levels.map((l) => l.percent)) })
      ) : (
        <>
          <strong className="block text-sand-50">{level ? t(reached ? 'level.reached' : 'level.mine', { name, percent: level.percent }) : t('level.mineStart', { name })}</strong>
          {next && t('level.left', { amount: formatPrice(left, lang), name: next.name, percent: next.percent })}
          {/* Шлях до наступного рівня — лінією в колір теперішнього */}
          {next && (
            <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-sand-50/20" aria-hidden>
              <span className="metal-line block h-full rounded-full" style={{ width: `${part}%` }} />
            </span>
          )}
        </>
      )}
      </span>
    </Link>
  )
}

/**
 * Поруч, під «Разом»: скільки заощаджено рівнем (рамка — у його колір), наборами і скільки повернеться бонусами (гостю — разом із бонусами за реєстрацію).
 * «До» — бо якщо списати бонуси, відсоток рахується від суми, що лишилась до сплати. Нічого з цього немає — блоку немає.
 */
function Benefits({ earned, saved, savedLevel, level }: { earned: number; saved: number; savedLevel: number; level: number }) {
  const { t } = useTranslation()
  const lang = useLang()
  const guest = useWho() === 'guest'
  const { welcomeBonus } = usePromo()
  const bonuses = earned + (guest ? welcomeBonus : 0)
  if (saved <= 0 && savedLevel <= 0 && bonuses <= 0) return null
  const tile = 'flex min-w-[calc(50%-4px)] flex-1 flex-col rounded-2xl bg-brand-700 px-3 py-2.5 text-sm text-sand-100'
  const value = 'mt-auto font-display text-lg leading-snug font-extrabold text-sand-50'
  return (
    <div className="mt-3 flex flex-wrap gap-2">
      {savedLevel > 0 && (
        <p className={`metal-${level} border border-(--metal-line) ${tile}`}>
          {t('cart.savedLevel')} <strong className={value}>{formatPrice(savedLevel, lang)}</strong>
        </p>
      )}
      {saved > 0 && (
        <p className={tile}>
          {t('cart.saved')} <strong className={value}>{formatPrice(saved, lang)}</strong>
        </p>
      )}
      {bonuses > 0 && (
        <Link to={guest ? '/login?mode=signup' : '/account'} className={`${tile} transition-opacity hover:opacity-85`}>
          {t('cart.bonusBack')} <strong className={value}>{t('cart.upTo', { amount: formatPrice(bonuses, lang) })}</strong>
          {guest && <span className="underline underline-offset-2">{t('welcome.promoCta')}</span>}
        </Link>
      )}
    </div>
  )
}
