import { signOut } from 'firebase/auth'
import { useEffect, useLayoutEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { AccountBanner } from '../features/auth/AccountBanner'
import { loadAdmin } from '../features/admin/preload'
import { useWho } from '../features/auth/authStore'
import { CartToast } from '../features/cart/CartToast'
import { useFavoritesSync } from '../features/favorites/favoritesStore'
import { selectCount, useCart } from '../features/cart/cartStore'
import { useBonusBalance } from '../features/account/api'
import { AccountIcon } from '../features/account/AccountIcon'
import { useMyLevel } from '../features/account/level'
import { LEVEL_PLANTS } from '../features/account/levelPlants'
import { auth } from '../firebase/config'
import { formatPrice } from '../lib/format'
import { ICON } from '../shared/icon'
import { openSearchKeyboard, searchHref } from '../shared/navigation'
import { OrderTrail } from '../shared/desert'
import { BottomNav } from './BottomNav'
import { Footer } from './Footer'
import { Logo } from './Logo'
import { Stars } from './Stars'
import { usePop } from '../shared/usePop'
import { useTheme } from './theme'
import { BookOpen, Construction, Gamepad2, LayoutGrid, Users, LogIn, LogOut, Moon, Search, ShieldCheck, ShoppingBag, Sun } from 'lucide-react'

/** Плашка «у розробці» над шапкою, зараз вимкнена. Повернути — VITE_UNDER_CONSTRUCTION=true у web/.env.production і опублікувати. */
const UNDER_CONSTRUCTION = import.meta.env.VITE_UNDER_CONSTRUCTION === 'true'
// Без display: кожна кнопка сама каже, коли її видно (inline-flex — завжди, hidden md:inline-flex — лише на комп’ютері)
const NAV_BTN = 'min-h-11 min-w-11 items-center justify-center gap-1.5 rounded-xl px-3 font-medium transition-colors'

/**
 * Картинка з кроками замовлення над кошиком, оформленням і «Дякуємо». Одна на всі три сторінки й поза анімацією появи
 * сторінки — при переході не зникає й не блимає. Порожній кошик — без неї (там своя сценка).
 */
function OrderSteps({ pathname }: { pathname: string }) {
  const { t } = useTranslation()
  const empty = useCart(selectCount) === 0
  const step = pathname === '/cart' && !empty ? 0 : pathname === '/checkout' ? 1 : pathname.startsWith('/order/success/') ? 2 : null
  if (step === null) return null
  return (
    <div className="mx-auto max-w-5xl">
      <OrderTrail step={step} title={t((['cart.title', 'checkout.title', 'success.title'] as const)[step])} />
    </div>
  )
}

/** Світла / темна тема: місяць — увімкнути темну, сонце — повернути світлу. */
function ThemeToggle() {
  const { t } = useTranslation()
  const { theme, toggle } = useTheme()
  const label = theme === 'dark' ? t('nav.themeLight') : t('nav.themeDark')
  return (
    <button type="button" onClick={toggle} aria-label={label} title={label} className={NAV_BTN + ' inline-flex hover:bg-sand-200'}>
      {theme === 'dark' ? <Sun {...ICON} /> : <Moon {...ICON} />}
    </button>
  )
}

/**
 * Поточна висота елемента (оновлюється при зміні розміру: поворот телефона, другий рядок шапки тощо).
 * Ще й записує її в CSS-змінну --header-h — для відступу прокрутки до якорів.
 */
// Висота шапки з минулого разу (для цієї ж ширини) — щоб перезавантажена прогорнута сторінка не з'їжджала на висоту шапки
const HEADER_KEY = () => `succulents.header.${window.innerWidth}`
const lastHeader = () => {
  try {
    return Number(localStorage.getItem(HEADER_KEY())) || 0
  } catch {
    return 0
  }
}

function useElementHeight<T extends HTMLElement>() {
  const [el, setEl] = useState<T | null>(null)
  const [height, setHeight] = useState(lastHeader)
  // Layout-ефект — міряємо ще до того, як сторінка з'явилась на екрані
  useLayoutEffect(() => {
    if (!el) return
    const measure = () => {
      const h = el.getBoundingClientRect().height
      setHeight(h)
      document.documentElement.style.setProperty('--header-h', `${h}px`)
      try {
        localStorage.setItem(HEADER_KEY(), String(h))
      } catch {
        /* приватний режим */
      }
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(el)
    return () => observer.disconnect()
  }, [el])
  return [setEl, height] as const
}

export function Layout() {
  const { t } = useTranslation()
  const count = useCart(selectCount)
  const countPop = usePop(count)
  const who = useWho()
  const { balance } = useBonusBalance()
  // «Кабінет» — ледь у колір рівня покупця; рівні вимкнено — звичайна пісочна
  const { levels, at } = useMyLevel()
  const accountTone = levels.length ? LEVEL_PLANTS[at].soft : 'bg-sand-200'
  const { pathname } = useLocation()
  useFavoritesSync()
  // У шапці лише логотип і кнопки — категорії є великими кнопками на головній і в каталозі.
  const [headerRef, headerHeight] = useElementHeight<HTMLElement>()
  // Адмінка — одна «сторінка» для анімації: її меню стоїть на місці (свою анімацію має AdminLayout)
  const page = pathname.startsWith('/admin') ? '/admin' : pathname
  // Перша сторінка після (пере)завантаження з'являється одразу, без анімації — вона лише для переходів
  const [first] = useState(page)
  useEffect(() => {
    if (who === 'seller') void loadAdmin().catch(() => {})
  }, [who])

  return (
    <div className="isolate flex min-h-screen flex-col">
      {/* Шапка закріплена (fixed) до самого верху екрана з суцільним фоном. Не sticky: Safari на iPhone фарбує
          смужку з годинником кольором саме fixed-шапки — тоді над нею не видно сторінки, що прокручується.
          Місце під шапкою тримає розпірка нижче (висоту міряємо, бо шапка буває у два рядки). */}
      <header
        ref={headerRef}
        className="fixed inset-x-0 top-0 z-40 border-b border-sand-200 bg-sand-100 pt-[env(safe-area-inset-top)] shadow-[0_1px_0_rgb(0_0_0/0.02)]"
      >
        {/* Плашка «магазин у розробці» — частина шапки, тож видна завжди. Вмикається VITE_UNDER_CONSTRUCTION=true. */}
        {UNDER_CONSTRUCTION && (
          <div role="status" className="bg-sunset-600 text-sand-50">
            <p className="mx-auto flex max-w-6xl items-center justify-center gap-2 px-4 py-1.5 text-center text-xs font-bold sm:text-sm">
              <Construction size={16} strokeWidth={2.25} className="shrink-0" aria-hidden />
              <span className="sm:hidden">{t('underConstructionShort')}</span>
              <span className="hidden sm:inline">{t('underConstruction')}</span>
            </p>
          </div>
        )}
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 max-[374px]:gap-x-1 md:gap-x-4 lg:gap-x-7">
          <Link to="/" className="flex min-h-11 items-center text-xl text-brand-600 max-[359px]:text-lg sm:text-2xl">
            <Logo />
          </Link>
          {/* «Каталог» — окрема помітна кнопка поруч із логотипом, щоб не зливалась зі значками праворуч.
              На телефоні її немає: каталог є в нижньому меню. */}
          <Link to="/c/plants" className={NAV_BTN + ' hidden bg-brand-100 text-sm font-bold text-brand-700 hover:brightness-95 md:inline-flex'}>
            <LayoutGrid {...ICON} />
            <span>{t('nav.catalog')}</span>
          </Link>
          {/* «Колекції» людей — окремо від каталогу магазину, поруч із ним (прохання власниці 22.12.2026) */}
          <Link to="/collections" className={NAV_BTN + ' -ml-1 hidden bg-brand-100 text-sm font-bold text-brand-700 hover:brightness-95 md:inline-flex md:-ml-2 lg:-ml-5'}>
            <Users {...ICON} />
            <span>{t('nav.collections')}</span>
          </Link>
          {/* Гра «Теплиця» — вгорі, і на телефоні; поки лише продавцю (прохання власниці 20.12.2026); на найвужчому екрані — лише значок */}
          {who === 'seller' && <Link to="/game" aria-label={t('game.title')} title={t('game.title')} className={NAV_BTN + ' ml-auto inline-flex bg-brand-100 text-sm font-bold text-brand-700 hover:brightness-95 md:-ml-2 lg:-ml-5'}>
            <Gamepad2 {...ICON} />
            <span className="max-[374px]:hidden">{t('game.short')}</span>
          </Link>}
          {/* На телефоні в шапці — лише гра, пошук і тема; решта — в одному нижньому меню (прохання власниці 20.12.2026). На комп’ютері — усі кнопки в шапці. */}
          <div className={'flex items-center gap-1.5 text-sm max-[374px]:gap-0 sm:gap-2 md:ml-auto' + (who === 'seller' ? '' : ' ml-auto')}>
            <Link to={searchHref()} onClick={openSearchKeyboard} aria-label={t('search.open')} title={t('search.open')} className={NAV_BTN + ' inline-flex hover:bg-sand-200'}>
              <Search {...ICON} />
            </Link>
            <ThemeToggle />
            <Link to="/blog" aria-label={t('blog.title')} title={t('blog.title')} className={NAV_BTN + ' hidden hover:bg-sand-200 md:inline-flex'}>
              <BookOpen {...ICON} />
              {/* Підпис — лише на широкому екрані, щоб шапка з «Колекціями» вміщалась в один рядок */}
              <span className="hidden xl:inline">{t('blog.title')}</span>
            </Link>
            {who === 'seller' && (
              // Продавцю кошик і кабінет у шапці не потрібні — на їхньому місці адмінка, і на телефоні теж
              <Link to="/admin" aria-label={t('nav.admin')} className={NAV_BTN + ' hidden bg-sand-200 font-bold hover:bg-sand-300 md:inline-flex'}>
                <ShieldCheck {...ICON} />
                <span className="hidden sm:inline">{t('nav.admin')}</span>
              </Link>
            )}
            {who === 'customer' && (
              <Link to="/account" aria-label={t('account.nav')} className={`${NAV_BTN} hidden hover:brightness-95 md:inline-flex ${accountTone}`}>
                <AccountIcon size={ICON.size} strokeWidth={ICON.strokeWidth} />
                <span className="hidden md:inline">{t('account.nav')}</span>
                {balance > 0 && <span className="font-bold text-sunset-600">{formatPrice(balance, 'uk')}</span>}
              </Link>
            )}
            {who !== 'seller' && (
            <Link to="/cart" aria-label={t('nav.cart')} className={`group ${NAV_BTN} hidden bg-sand-200 font-bold hover:bg-sand-300 md:inline-flex`}>
              <ShoppingBag {...ICON} className="group-hover:animate-wiggle" />
              <span className="hidden sm:inline">{t('nav.cart')}</span>
              {count > 0 && (
                // key={count}: на кожну зміну кількості лічильник «підстрибує»
                <span
                  key={count}
                  className={`inline-flex min-w-5 ${countPop} justify-center rounded-full bg-brand-600 px-1.5 text-xs leading-5 text-sand-50`}
                >
                  {count}
                </span>
              )}
            </Link>
            )}
            {/* Вхід і вихід — завжди найправіші: зелений «Увійти», червоний «Вийти» */}
            {who !== 'guest' ? (
              <button
                onClick={() => void signOut(auth)}
                aria-label={t('nav.logout')}
                className={NAV_BTN + ' hidden font-bold text-red-700 hover:bg-red-50 md:inline-flex'}
              >
                <LogOut {...ICON} />
                <span>{t('nav.logout')}</span>
              </button>
            ) : (
              <Link to="/login" className={NAV_BTN + ' hidden bg-brand-600 font-bold text-sand-50 hover:bg-brand-700 md:inline-flex'}>
                <LogIn {...ICON} />
                {t('nav.login')}
              </Link>
            )}
          </div>
        </div>
      </header>
      <div aria-hidden="true" style={{ height: headerHeight }} />
      <Stars />
      <AccountBanner />
      {/* key — щоб анімація появи спрацьовувала на кожному переході між сторінками */}
      {/* Огляд адмінки — без порожнього місця внизу: низ сайту видно одразу (прохання власниці 19.12.2026) */}
      <main className={`mx-auto w-full max-w-6xl flex-1 px-4 pt-6 ${pathname === '/admin' ? 'pb-4' : 'min-h-svh pb-16'}`}>
        <OrderSteps pathname={pathname} />
        <div key={page} className={page === first ? undefined : 'animate-page-in'}>
          <Outlet />
        </div>
      </main>
      <CartToast />
      <BottomNav />
      {/* Нова сторінка відкривається зверху; «Назад» повертає туди, де людина була */}
      <ScrollRestoration />
      <Footer />
    </div>
  )
}
