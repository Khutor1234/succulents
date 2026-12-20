import { BarChart3, ClipboardList, LayoutDashboard, LayoutGrid, Settings, Users, Wrench } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { NavLink, Outlet, useLocation } from 'react-router'
import { ICON } from '../../shared/icon'
import { useOrderFigures } from './api'

const TABS = [
  { to: '/admin', label: 'admin.home.tab', Icon: LayoutDashboard },
  { to: '/admin/products', label: 'admin.list.title', Icon: LayoutGrid },
  { to: '/admin/customers', label: 'admin.customers.title', Icon: Users },
  { to: '/admin/analytics', label: 'analytics.title', Icon: BarChart3 },
  { to: '/admin/tools', label: 'admin.home.tools', Icon: Wrench },
  { to: '/admin/settings', label: 'admin.home.settings', Icon: Settings },
] as const

const tab = ({ isActive }: { isActive: boolean }) =>
  `inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 font-bold whitespace-nowrap transition-colors ${
    isActive ? 'bg-brand-600 text-sand-50' : 'bg-sand-200 text-ink hover:bg-sand-300'
  }`

/**
 * Каркас адмінки. Комп'ютер: вкладки зліва (огляд, товари, покупці, аналітика, інструменти, налаштування), «Замовлення» праворуч (у магазин — логотипом або кнопкою «Каталог» у шапці).
 * Товари керуються й прямо в магазині (кнопки продавця на картках).
 * Телефон: верхніх вкладок немає — унизу «Замовлення» й «Адмінка» (app/BottomNav), решта розділів — з огляду /admin.
 */
export function AdminLayout() {
  const { t } = useTranslation()
  const { pathname } = useLocation()
  const newCount = useOrderFigures()?.fresh ?? 0
  // Меню адмінки стоїть на місці — плавно з'являється лише сама сторінка, і лише при переході, не при перезавантаженні
  const [first] = useState(pathname)

  return (
    <div>
      <nav className="mb-6 hidden flex-wrap items-center gap-3 md:flex">
        <div className="flex flex-wrap gap-2">
          {TABS.map(({ to, label, Icon }) => (
            <NavLink key={to} to={to} end={to === '/admin'} className={tab}>
              <Icon {...ICON} />
              {t(label)}
            </NavLink>
          ))}
        </div>
        <NavLink
          to="/admin/orders"
          className={({ isActive }) =>
            `ml-auto flex min-h-13 items-center justify-center gap-2.5 rounded-2xl px-5 py-3 text-lg font-extrabold shadow-sm transition-[background-color,transform] active:scale-[0.98] ${
              isActive ? 'bg-sunset-700 text-sand-50 ring-4 ring-sunset-500/40' : 'bg-sunset-600 text-sand-50 hover:bg-sunset-700'
            }`
          }
        >
          <ClipboardList size={24} strokeWidth={2.2} aria-hidden />
          {t('admin.orders')}
          {newCount > 0 && (
            <span
              key={newCount}
              className="inline-flex min-w-7 justify-center rounded-full bg-sand-50 px-2 text-sm leading-7 text-sunset-600"
              aria-label={t('admin.newOrdersCount', { count: newCount })}
            >
              {newCount}
            </span>
          )}
        </NavLink>
      </nav>
      <div key={pathname} className={pathname === first ? undefined : 'animate-page-in'}>
        <Outlet />
      </div>
    </div>
  )
}
