import { BarChart3, ChevronRight, ClipboardList, LayoutGrid, Settings, Users, Wrench, type LucideIcon } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { LogoutButton } from '../../app/LogoutButton'
import { useRemembered } from '../../app/remember'
import { useLang } from '../../i18n'
import { formatPrice } from '../../lib/format'
import { SucculentIcon } from '../../shared/ui'
import { ANALYTICS_TABS, CUSTOMER_TABS, ORDER_TABS, PRODUCT_TABS, tabLinks, TOOL_TABS } from './adminTabs'
import { useAllProducts, useOrderFigures } from './api'
import { useChats } from './chats'

/** Колір розділу — фон картки, кружечок зі значком і кнопки-вкладки. Кожен розділ свого кольору, щоб розрізняти з першого погляду. */
const TONES = {
  brand: { card: 'bg-brand-100', icon: 'bg-brand-600 text-sand-50', chip: 'bg-sand-50/70 text-brand-700 hover:bg-sand-50', figure: 'text-brand-700' },
  lavender: { card: 'bg-lavender-100', icon: 'bg-lavender-700 text-sand-50', chip: 'bg-sand-50/70 text-lavender-700 hover:bg-sand-50', figure: 'text-lavender-700' },
  sand: { card: 'bg-sand-200', icon: 'bg-ink text-sand-50', chip: 'bg-sand-50/70 text-ink hover:bg-sand-50', figure: 'text-ink' },
  sunset: { card: 'bg-sunset-100', icon: 'bg-sunset-600 text-sand-50', chip: 'bg-sand-50/70 text-sunset-700 hover:bg-sand-50', figure: 'text-sunset-700' },
  plain: { card: 'border-2 border-sand-200 bg-sand-50', icon: 'bg-sand-200 text-ink', chip: '', figure: 'text-ink' },
} as const

/**
 * Головна адмінки: зверху «Замовлення» (з них починається день) з кількістю нових і тих, що в роботі;
 * нижче розділи — Товари, Аналітика, Покупці, Інструменти, Налаштування. У кожного — жива цифра (де вона є)
 * і кнопки ВСІХ його вкладок (adminTabs.ts), щоб одразу відкрити потрібне; нова вкладка з'являється тут сама.
 * Окремої плитки «Додати» немає (на прохання власниці) — кнопка «Додати» є в «Товарах».
 */
export function AdminHome() {
  const { t } = useTranslation()
  const lang = useLang()
  // Усі блоки — одразу, без лоадера: цифри спершу з минулого разу, а свіжі тихо їх підмінюють (прохання власниці 19.12.2026)
  const orders = useOrderFigures()
  const { data } = useAllProducts()
  const products = useRemembered('products', data && { count: data.length, hidden: data.filter((p) => !p.isActive).length })
  const unread = useRemembered('unread', useChats()?.reduce((sum, c) => sum + (c.unread ?? 0), 0)) ?? 0
  const { fresh, inWork } = orders ?? { fresh: 0, inWork: 0 }
  const revenue = orders?.revenue
  const hidden = products?.hidden ?? 0

  return (
    <div className="space-y-4">
      {/* «Адмінка» вже видно в меню — заголовок лише для читалок екрана */}
      <h1 className="sr-only">{t('admin.home.title')}</h1>

      {/* Замовлення — найбільша картка: велике число нових видно здалеку */}
      <section className="group relative flex items-center gap-5 overflow-hidden rounded-[2rem] bg-sunset-600 p-5 text-sand-50 shadow-sm transition-colors hover:bg-sunset-700 sm:px-8">
        <SucculentIcon className="pointer-events-none absolute -right-6 -bottom-10 h-44 w-44 text-sand-50/15" />
        <span className="relative font-display text-6xl leading-none font-extrabold tabular-nums sm:text-7xl">{orders ? fresh : '·'}</span>
        {/* Без relative: посилання «Замовлення» розтягнуте на всю картку, а кнопки вкладок лежать поверх */}
        <div className="min-w-0 flex-1">
          <span className="flex items-center gap-2 font-display text-2xl font-extrabold sm:text-3xl">
            <ClipboardList size={26} strokeWidth={2.2} className="hidden shrink-0 sm:block" aria-hidden />
            <Link to="/admin/orders" className="after:absolute after:inset-0 after:rounded-[2rem]">
              {t('admin.orders')}
            </Link>
          </span>
          <span className="mt-1 block text-sand-100">
            {!orders ? '\u00a0' : fresh > 0 ? t('admin.home.ordersNew', { count: fresh }) : t('admin.home.ordersNone')}
            {inWork > 0 && `, ${t('admin.home.ordersInWork', { count: inWork })}`}
          </span>
          {/* Кнопки — під рядком про замовлення (прохання власниці 20.12.2026) */}
          <div className="relative z-10 mt-3 flex w-fit flex-wrap gap-1.5 sm:gap-2">
            {tabLinks('/admin/orders', ORDER_TABS, (id) => t(id === 'chats' ? 'admin.chats.title' : id === 'flow' ? 'flow.title' : 'admin.orders')).map((tab) => (
              <Link key={tab.to} to={tab.to} className="inline-flex min-h-9 items-center whitespace-nowrap rounded-full bg-sand-50/20 px-3 text-[13px] sm:px-3.5 sm:text-sm font-bold transition-colors hover:bg-sand-50/35">
                {tab.label}
                {tab.to.endsWith('=chats') && unread > 0 && ` (${unread})`}
              </Link>
            ))}
          </div>
        </div>
        <ChevronRight size={28} strokeWidth={2.4} className="relative shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
      </section>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Section
          to="/admin/products"
          tone="brand"
          icon={LayoutGrid}
          title={t('admin.list.title')}
          figure={products ? t('admin.list.count', { count: products.count }) : '\u00a0'}
          note={hidden > 0 ? t('admin.home.hidden', { count: hidden }) : undefined}
          text={t('admin.home.catalogText')}
          tabs={[
            ...tabLinks('/admin/products', PRODUCT_TABS, (id) => t(`admin.list.tabs.${id}`)),
            { to: '/admin/products/new', label: t('admin.addProduct') },
          ]}
        />
        <Section
          to="/admin/analytics"
          tone="sand"
          icon={BarChart3}
          title={t('analytics.title')}
          figure={revenue !== undefined ? formatPrice(revenue, lang) : '\u00a0'}
          note={revenue !== undefined ? t('admin.home.revenueMonth') : undefined}
          text={t('admin.home.analyticsText')}
          tabs={tabLinks('/admin/analytics', ANALYTICS_TABS, (id) => t(`analytics.tabs.${id}`))}
        />
        <Section
          to="/admin/customers"
          tone="lavender"
          icon={Users}
          title={t('admin.customers.title')}
          text={t('admin.home.customersText')}
          tabs={tabLinks('/admin/customers', CUSTOMER_TABS, (id) => t(`admin.customers.tabs.${id}`))}
        />
        <Section
          to="/admin/tools"
          tone="sunset"
          icon={Wrench}
          title={t('admin.home.tools')}
          text={t('admin.home.toolsText')}
          tabs={tabLinks('/admin/tools', TOOL_TABS, (id) => t(`admin.fixes.tabsShort.${id}`))}
        />
        {/* Без вкладок — невисока картка на всю ширину */}
        <Section to="/admin/settings" tone="plain" wide icon={Settings} title={t('admin.home.settings')} text={t('admin.home.settingsText')} />
      </div>
      <LogoutButton />
    </div>
  )
}

/**
 * Розділ адмінки. Уся картка веде в розділ (назва — посилання, розтягнуте на всю картку),
 * а кнопки знизу — одразу на потрібну вкладку (лежать поверх, тож натискаються окремо).
 */
function Section({
  to,
  tone,
  icon: Icon,
  title,
  figure,
  note,
  text,
  tabs,
  wide,
}: {
  to: string
  tone: keyof typeof TONES
  icon: LucideIcon
  title: string
  figure?: string
  note?: string
  text: string
  tabs?: { to: string; label: string }[]
  wide?: boolean
}) {
  const c = TONES[tone]
  return (
    <section className={`group relative flex flex-col gap-3 rounded-[1.75rem] p-4 transition-shadow hover:shadow-md sm:px-5 ${wide ? 'sm:col-span-2' : ''} ${c.card}`}>
      <div className="flex items-start gap-3">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${c.icon}`}>
          <Icon size={24} strokeWidth={2.2} aria-hidden />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-xl min-[360px]:text-2xl leading-tight font-extrabold text-ink">
            <Link to={to} className="after:absolute after:inset-0 after:rounded-[2rem]">
              {title}
            </Link>
          </h2>
          {/* Цифра — окремим рядком під назвою (прохання власниці 20.12.2026) */}
          {figure && (
            <p className="leading-snug">
              <span className={`font-display text-lg font-bold tabular-nums ${c.figure}`}>{figure}</span>
              {note && <span className="text-sm text-sand-700">, {note}</span>}
            </p>
          )}
          <p className="text-sm text-sand-700">{text}</p>
        </div>
        <ChevronRight size={22} strokeWidth={2.4} className="mt-2 shrink-0 text-sand-700 transition-transform group-hover:translate-x-1" aria-hidden />
      </div>
      {/* Дрібніше — щоб п'ять кнопок «Інструментів» ставали в один рядок */}
      {tabs && <div className="relative mt-auto flex flex-wrap gap-1.5">
        {tabs.map((tab) => (
          <Link key={tab.to} to={tab.to} className={`inline-flex min-h-9 items-center rounded-full px-3 text-[13px] font-bold transition-colors ${c.chip}`}>
            {tab.label}
          </Link>
        ))}
      </div>}
    </section>
  )
}
