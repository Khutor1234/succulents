import {
  BookOpen,
  ClipboardList,
  Home,
  LayoutDashboard,
  LayoutGrid,
  LogIn,
  ShoppingBag,
  Store,
  Users,
} from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, useLocation } from 'react-router'
import { AccountIcon } from '../features/account/AccountIcon'
import { usePop } from '../shared/usePop'
import { useOrders } from '../features/admin/api'
import { useWho } from '../features/auth/authStore'
import { selectCount, useCart } from '../features/cart/cartStore'

/**
 * Нижнє меню на телефоні — як у застосунках: найпотрібніше завжди під пальцем. Одне й те саме на всіх сторінках:
 * - покупцю: головна, каталог, блог, кошик, кабінет (або «Увійти»);
 * - продавцю (і в магазині, і в адмінці): магазин, каталог, блог, замовлення, адмінка (розділи — з її огляду).
 * Це єдине меню на телефоні: кнопки «☰» вгорі й «Ще» прибрано (прохання власниці 20.12.2026); пошук — у шапці, «Вийти» — внизу кабінету й огляду.
 * У формі товару не показуємо — там унизу своя панель «Зберегти».
 */
export function BottomNav() {
  const isSeller = useWho() === 'seller'
  const { pathname } = useLocation()
  const hidden = /^\/admin\/products\/.+/.test(pathname)

  const typing = useTyping()

  // Місце під меню внизу сторінки (див. index.css)
  useEffect(() => {
    if (hidden) return
    document.documentElement.classList.add('shop-bottom-nav')
    return () => document.documentElement.classList.remove('shop-bottom-nav')
  }, [hidden])
  // Поки відкрита клавіатура (людина друкує в полі) — меню ховаємо: на телефоні воно «злітає» над клавіатурою
  // і закриває половину й без того маленького екрана
  if (hidden || typing) return null
  return isSeller ? <SellerNav /> : <BuyerNav />
}

// Поля, для яких телефон відкриває клавіатуру (не галочки, не кнопки, не повзунки й не вибір файлу)
const TEXT_FIELD =
  'input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=button]):not([type=submit]), textarea, [contenteditable="true"]'

/** Чи друкує людина зараз у текстовому полі (тобто відкрита клавіатура на телефоні). */
function useTyping() {
  const [typing, setTyping] = useState(false)
  useEffect(() => {
    const isField = (el: Element | null) => el instanceof HTMLElement && el.matches(TEXT_FIELD)
    const onIn = (e: FocusEvent) => setTyping(isField(e.target as Element))
    // Фокус міг перейти в інше поле — перевіряємо вже після переходу
    const onOut = () => setTimeout(() => setTyping(isField(document.activeElement)), 0)
    document.addEventListener('focusin', onIn)
    document.addEventListener('focusout', onOut)
    return () => {
      document.removeEventListener('focusin', onIn)
      document.removeEventListener('focusout', onOut)
    }
  }, [])
  return typing
}

const ICON = { size: 22, strokeWidth: 2.2, 'aria-hidden': true } as const

function Bar({ children, cols, label }: { children: ReactNode; cols: number; label: string }) {
  return (
    <nav
      aria-label={label}
      className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-sand-200 bg-sand-50/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="grid" style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}>
        {children}
      </div>
    </nav>
  )
}

const itemClass = (active: boolean) =>
  `flex min-h-16 min-w-0 flex-col items-center justify-center gap-0.5 text-[11px] font-bold max-[359px]:text-[10px] transition-colors ${active ? 'text-brand-600' : 'text-sand-700'}`

/** Пункт меню. `match` — підсвічувати на всіх адресах, що так починаються (напр. будь-яка категорія /c/…). */
function Item({
  to,
  icon,
  label,
  end,
  match,
  badge = 0,
  onClick,
}: {
  to: string
  icon: ReactNode
  label: string
  end?: boolean
  match?: (path: string) => boolean
  badge?: number
  onClick?: () => void
}) {
  const { pathname } = useLocation()
  const pop = usePop(badge)
  return (
    <NavLink to={to} end={end} onClick={onClick} className={({ isActive }) => itemClass(match ? match(pathname) : isActive)}>
      <span className="relative">
        {icon}
        {badge > 0 && (
          <span
            key={badge}
            className={`absolute -top-1.5 left-1/2 ml-1.5 inline-flex min-w-5 justify-center rounded-full bg-sunset-600 px-1 text-[11px] leading-5 font-extrabold text-sand-50 ${pop}`}
          >
            {badge}
          </span>
        )}
      </span>
      {label}
    </NavLink>
  )
}

const inCatalog = (path: string) => path.startsWith('/c/')
/** «Колекції» людей — окремо від каталогу магазину (прохання власниці 22.12.2026) */
const collectionsItem = (label: string) => <Item to="/collections" icon={<Users {...ICON} />} label={label} />

function BuyerNav() {
  const { t } = useTranslation()
  const count = useCart(selectCount)
  const user = useWho() !== 'guest'
  return (
    <Bar cols={6} label={t('nav.bottom')}>
      <Item to="/" end icon={<Home {...ICON} />} label={t('nav.home')} />
      <Item to="/c/plants" match={inCatalog} icon={<LayoutGrid {...ICON} />} label={t('nav.catalog')} />
      {collectionsItem(t('nav.collections'))}
      <Item to="/blog" icon={<BookOpen {...ICON} />} label={t('blog.title')} />
      <Item to="/cart" icon={<ShoppingBag {...ICON} />} label={t('nav.cart')} badge={count} />
      {user ? (
        <Item to="/account" match={(p) => p.startsWith('/account')} icon={<AccountIcon size={ICON.size} strokeWidth={ICON.strokeWidth} />} label={t('nav.account')} />
      ) : (
        <Item to="/login" icon={<LogIn {...ICON} />} label={t('nav.login')} />
      )}
    </Bar>
  )
}

function SellerNav() {
  const { t } = useTranslation()
  const { data: orders } = useOrders()
  const newCount = orders?.filter((o) => o.status === 'new').length ?? 0
  return (
    <Bar cols={6} label={t('admin.menu')}>
      {/* «Магазин» — швидкий перехід із адмінки на вітрину; підсвічений на будь-якій сторінці магазину */}
      <Item to="/" end icon={<Store {...ICON} />} label={t('nav.shop')} match={(p) => !p.startsWith('/admin') && !inCatalog(p) && !p.startsWith('/blog') && !p.startsWith('/collections')} />
      <Item to="/c/plants" match={inCatalog} icon={<LayoutGrid {...ICON} />} label={t('nav.catalog')} />
      {collectionsItem(t('nav.collections'))}
      <Item to="/blog" icon={<BookOpen {...ICON} />} label={t('blog.title')} />
      <Item to="/admin/orders" icon={<ClipboardList {...ICON} />} label={t('admin.orders')} badge={newCount} />
      {/* Адмінка — огляд з усіма розділами; підсвічена в кожному з них (крім «Замовлень» — вони поруч) */}
      <Item to="/admin" match={(p) => p.startsWith('/admin') && !p.startsWith('/admin/orders')} icon={<LayoutDashboard {...ICON} />} label={t('nav.admin')} />
    </Bar>
  )
}
