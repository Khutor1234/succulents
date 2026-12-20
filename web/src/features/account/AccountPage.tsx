import { ArrowLeft, ChevronRight, Gamepad2, Heart, Package, Sprout, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useShopTexts } from '../cart/promo'
import { useIsSeller } from '../auth/authStore'
import { ICON } from '../../shared/icon'
import { LogoutButton } from '../../app/LogoutButton'
import { useRemembered } from '../../app/remember'
import { useLang } from '../../i18n'
import { formatPrice } from '../../lib/format'
import { PageTitle } from '../../shared/ui'
import { useBonusBalance, useBonusHistory, useMyOrders } from './api'
import { useMyPlantCount } from '../collection/api'
import { useFavorites } from '../favorites/favoritesStore'
import { CareGuide } from './CareGuide'
import { DeliveryProfileSection } from './DeliveryProfileForm'
import { useMyLevel } from './level'
import { LevelCard } from './LevelCard'
import { LEVEL_PLANTS } from './levelPlants'
import { TelegramCard } from './TelegramCard'

export function formatDate(order: { createdAt?: { toDate(): Date } }) {
  return order.createdAt?.toDate().toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' }) ?? ''
}

/** Посилання «← Кабінет» над окремими екранами кабінету. */
export function BackToAccount() {
  const { t } = useTranslation()
  return (
    <Link to="/account" className="group mb-4 inline-flex min-h-11 items-center gap-1.5 font-bold text-brand-600 hover:underline">
      <ArrowLeft {...ICON} className="transition-transform group-hover:-translate-x-1" />
      {t('account.title')}
    </Link>
  )
}

/** Кнопка-плитка в кабінеті, що веде на окремий екран. */
function Tile({ to, icon, title, hint }: { to: string; icon: ReactNode; title: string; hint: string }) {
  // Іконка — як на монеті рівня: той самий метал і колір ліній (прохання власниці 20.12.2026); рівні вимкнено — зелена
  const { levels, at } = useMyLevel()
  return (
    <Link
      to={to}
      className="group flex items-center gap-4 rounded-[28px] border-2 border-sand-200 bg-sand-50 p-4 transition-colors hover:border-brand-500 sm:px-5"
    >
      <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${levels.length ? LEVEL_PLANTS[at].metal : 'bg-brand-100 text-brand-600'}`}>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block font-display text-xl leading-snug font-extrabold text-brand-600">{title}</span>
        <span className="block text-sm text-sand-700">{hint}</span>
      </span>
      <ChevronRight {...ICON} className="shrink-0 text-sand-700 transition-transform group-hover:translate-x-1" />
    </Link>
  )
}

/** Бонусний рахунок: скільки є, остання зміна й уся історія — окремою сторінкою */
function BonusCard() {
  const { t } = useTranslation()
  const lang = useLang()
  const { balance } = useBonusBalance()
  const last = useBonusHistory().data?.[0]
  const { balance: hint } = useShopTexts()
  return (
    <section className="flex flex-col rounded-[28px] bg-sunset-600 p-5 text-sand-50 sm:px-6" aria-labelledby="bonus-title">
      <h2 id="bonus-title" className="flex items-center gap-2 text-sm font-bold">
        <Wallet size={18} strokeWidth={2.25} aria-hidden />
        {t('account.balance')}
      </h2>
      <p className="mt-1 font-display text-4xl font-extrabold">{formatPrice(balance, lang)}</p>
      <p className="mt-1.5 mb-3 text-sm leading-snug">{hint}</p>
      <Link to="/account/bonuses" className="group mt-auto flex min-h-11 items-center justify-between gap-3 border-t border-sand-50/30 pt-2 text-sm">
        <span className="min-w-0">
          {last ? (
            <>
              <strong>
                {last.amount > 0 ? '+' : '−'}
                {formatPrice(Math.abs(last.amount), lang)}
              </strong>{' '}
              {t(`account.entry.${last.type}`, { number: last.orderNumber })}
            </>
          ) : (
            '\u00a0'
          )}
        </span>
        <span className="flex shrink-0 items-center font-bold underline-offset-2 group-hover:underline">
          {t('account.bonuses.all')}
          <ChevronRight size={18} strokeWidth={2.5} aria-hidden />
        </span>
      </Link>
    </section>
  )
}

/**
 * Кабінет, зверху вниз за важливістю: замовлення, улюблене й колекція → рівень і бонуси поруч → Telegram → те, що треба зрідка
 * (адреса доставки, пам'ятка з догляду), — згорнутими рядками (прохання власниці 20.12.2026: нижче й зрозуміліше).
 */
export function AccountPage() {
  const { t } = useTranslation()
  const orders = useMyOrders()
  const orderCount = useRemembered('myOrders', orders.data?.length)
  const favorites = useFavorites((s) => s.ids.length)
  // Гра поки лише для продавця
  const seller = useIsSeller()
  const plants = useRemembered('myPlants', useMyPlantCount().data)
  // Що зараз із замовленням — видно одразу, без переходу
  const active = orders.data?.find((o) => o.status !== 'done' && o.status !== 'cancelled')
  const ordersHint = active
    ? `${active.number}: ${t(`admin.statuses.${active.status}`)}`
    : orderCount === undefined
      ? '\u00a0'
      : orderCount
        ? t('account.ordersCount', { count: orderCount })
        : t('account.noOrdersShort')

  return (
    <div className="space-y-4">
      <PageTitle>{t('account.title')}</PageTitle>

      <nav className="grid gap-4 sm:grid-cols-2" aria-label={t('account.title')}>
        <Tile to="/account/orders" icon={<Package {...ICON} />} title={t('account.orders')} hint={ordersHint} />
        <Tile
          to="/account/favorites"
          icon={<Heart {...ICON} />}
          title={t('favorites.title')}
          hint={favorites ? t('favorites.summary', { count: favorites }) : t('favorites.tileEmpty')}
        />
        <Tile
          to="/account/collection"
          icon={<Sprout {...ICON} />}
          title={t('collection.mine')}
          hint={plants === undefined ? '\u00a0' : plants ? t('collection.count', { count: plants }) : t('collection.tileEmpty')}
        />
        {seller && <Tile to="/game" icon={<Gamepad2 {...ICON} />} title={t('game.title')} hint={t('game.hint')} />}
      </nav>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <LevelCard />
        <BonusCard />
      </div>

      <TelegramCard orders={orders.data} />
      <DeliveryProfileSection />
      <CareGuide />
      <LogoutButton />
    </div>
  )
}
