import { signOut } from 'firebase/auth'
import { useEffect, useLayoutEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, Outlet, ScrollRestoration, useLocation } from 'react-router'
import { AccountBanner } from '../features/auth/AccountBanner'
import { loadAdmin } from '../features/admin/preload'
import { useWho } from '../features/auth/authStore'
import { CartToast } from '../features/cart/CartToast'
import { useFavorites, useFavoritesSync } from '../features/favorites/favoritesStore'
import { selectCount, useCart } from '../features/cart/cartStore'
import { useBonusBalance } from '../features/account/api'
import { auth } from '../firebase/config'
import { formatPrice } from '../lib/format'
import { ICON } from '../shared/icon'
import { openSearchKeyboard, searchHref } from '../shared/navigation'
import { OrderTrail } from '../shared/desert'
import { BottomNav } from './BottomNav'
import { Footer } from './Footer'
import { Logo } from './Logo'
import { useTheme } from './theme'
import { BookOpen, ChevronRight, Construction, Heart, LayoutGrid, LogIn, LogOut, Menu, Moon, Package, Search, ShieldCheck, ShoppingBag, Sun, User, X } from 'lucide-react'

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

/** Меню на телефоні: великі кнопки на всі розділи, вхід і вихід. */
function MobileMenu({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation()
  const who = useWho()
  const { balance } = useBonusBalance()
  const favorites = useFavorites((s) => s.ids.length)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  const item = (to: string, icon: ReactNode, label: string, extra?: ReactNode) => (
    <Link
      to={to}
      onClick={onClose}
      className="flex min-h-13 items-center gap-3 rounded-2xl px-3 py-2.5 font-bold transition-colors hover:bg-sand-200 active:bg-sand-200"
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-600">{icon}</span>
      <span className="flex-1">{label}</span>
      {extra}
      <ChevronRight size={18} strokeWidth={2.25} className="text-sand-700" aria-hidden />
    </Link>
  )
  const badge = (text: string | number) => <span className="rounded-full bg-sunset-100 px-2.5 py-0.5 text-sm font-bold text-sunset-700">{text}</span>

  return (
    <nav id="mobile-menu" aria-label={t('nav.menu')} className="absolute inset-x-0 top-full max-h-[calc(100dvh-var(--header-h,0px))] animate-menu-in overflow-y-auto border-b border-sand-200 bg-sand-100 px-4 pt-2 pb-4 shadow-[0_18px_30px_-18px_rgba(43,33,24,0.35)] md:hidden">
      <div className="mx-auto max-w-6xl space-y-1">
        {item('/c/plants', <LayoutGrid {...ICON} />, t('nav.catalog'))}
        {item('/blog', <BookOpen {...ICON} />, t('blog.title'))}
        {/* Кабінет, улюблене й замовлення — для покупця; у продавця замість них адмінка */}
        {who === 'customer' && (
          <>
            {item('/account', <User {...ICON} />, t('account.nav'), balance > 0 ? badge(formatPrice(balance, 'uk')) : null)}
            {item('/account/favorites', <Heart {...ICON} />, t('favorites.title'), favorites > 0 ? badge(favorites) : null)}
            {item('/account/orders', <Package {...ICON} />, t('account.orders'))}
          </>
        )}
        {who === 'seller' && item('/admin', <ShieldCheck {...ICON} />, t('nav.admin'))}
        <div className="pt-2">
          {who !== 'guest' ? (
            <button
              type="button"
              onClick={() => {
                onClose()
                void signOut(auth)
              }}
              className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl border-2 border-red-700 font-bold text-red-700 hover:bg-red-100"
            >
              <LogOut {...ICON} />
              {t('nav.logout')}
            </button>
          ) : (
            <Link to="/login" onClick={onClose} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand-600 font-bold text-sand-50 hover:bg-brand-700">
              <LogIn {...ICON} />
              {t('nav.login')}
            </Link>
          )}
        </div>
      </div>
    </nav>
  )
}

export function Layout() {
  const { t } = useTranslation()
  const count = useCart(selectCount)
  const who = useWho()
  const { balance } = useBonusBalance()
  const { pathname } = useLocation()
  useFavoritesSync()
  // Меню на телефоні; закривається при переході на іншу сторінку
  const [menuOpen, setMenuOpen] = useState(false)
  const [menuPath, setMenuPath] = useState(pathname)
  if (menuPath !== pathname) {
    setMenuPath(pathname)
    setMenuOpen(false)
  }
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
    <div className="flex min-h-screen flex-col">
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
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3 sm:gap-x-7">
          <Link to="/" className="text-xl text-brand-600 sm:text-2xl">
            <Logo />
          </Link>
          {/* «Каталог» — окрема помітна кнопка поруч із логотипом, щоб не зливалась зі значками праворуч.
              На телефоні її немає: каталог є в нижньому меню. */}
          <Link to="/c/plants" className={NAV_BTN + ' hidden bg-brand-100 text-sm font-bold text-brand-700 hover:brightness-95 md:inline-flex'}>
            <LayoutGrid {...ICON} />
            <span>{t('nav.catalog')}</span>
          </Link>
          {/* На телефоні в шапці — пошук і кнопка меню; каталог, кошик, кабінет і адмінка — у нижньому меню. На комп’ютері — усі кнопки в шапці. */}
          <div className="ml-auto flex items-center gap-1.5 text-sm sm:gap-2">
            <Link to={searchHref()} onClick={openSearchKeyboard} aria-label={t('search.open')} title={t('search.open')} className={NAV_BTN + ' inline-flex hover:bg-sand-200'}>
              <Search {...ICON} />
            </Link>
            <ThemeToggle />
            <Link to="/blog" aria-label={t('blog.title')} title={t('blog.title')} className={NAV_BTN + ' hidden hover:bg-sand-200 md:inline-flex'}>
              <BookOpen {...ICON} />
              <span>{t('blog.title')}</span>
            </Link>
            {who === 'seller' && (
              // Продавцю кошик і кабінет у шапці не потрібні — на їхньому місці адмінка, і на телефоні теж
              <Link to="/admin" aria-label={t('nav.admin')} className={NAV_BTN + ' hidden bg-sand-200 font-bold hover:bg-sand-300 md:inline-flex'}>
                <ShieldCheck {...ICON} />
                <span className="hidden sm:inline">{t('nav.admin')}</span>
              </Link>
            )}
            {who === 'customer' && (
              <Link to="/account" aria-label={t('account.nav')} className={NAV_BTN + ' hidden bg-sand-200 hover:bg-sand-300 md:inline-flex'}>
                <User {...ICON} />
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
                  className="inline-flex min-w-5 animate-pop justify-center rounded-full bg-brand-600 px-1.5 text-xs leading-5 text-sand-50"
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
            {/* Кнопка меню — лише на телефоні */}
            <button
              type="button"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              aria-label={t(menuOpen ? 'nav.closeMenu' : 'nav.menu')}
              className={NAV_BTN + ' relative inline-flex bg-brand-600 text-sand-50 hover:bg-brand-700 md:hidden'}
            >
              {menuOpen ? <X {...ICON} /> : <Menu {...ICON} />}
              {/* Крапка-нагадування: у меню є бонуси */}
              {!menuOpen && balance > 0 && <span className="absolute top-1.5 right-1.5 h-2.5 w-2.5 rounded-full border-2 border-brand-600 bg-sunset-500" aria-hidden />}
            </button>
          </div>
        </div>
        {menuOpen && <MobileMenu onClose={() => setMenuOpen(false)} />}
      </header>
      {/* Затемнення під меню: натиснули поза меню — закрилось */}
      {menuOpen && <div className="fixed inset-0 z-30 animate-page-in bg-ink/30 md:hidden dark:bg-black/50" onClick={() => setMenuOpen(false)} aria-hidden />}
      <div aria-hidden="true" style={{ height: headerHeight }} />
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
