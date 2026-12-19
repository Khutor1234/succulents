import { ArchiveRestore, FileSpreadsheet, MessagesSquare, Settings, Sparkles, Wand2 } from 'lucide-react'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Navigate, useSearchParams } from 'react-router'
import { FixesSkeleton } from '../../shared/Skeleton'
import { TOOL_TABS as TABS } from './adminTabs'
import { useAllProducts } from './api'
import { DeletedTab } from './DeletedTab'
import { FixesTab } from './FixesTab'
import { useFixPlan } from './allFixes'
import { ImportPage } from './ImportPage'
import { TabBar, useTab } from './TabBar'
import { ClaudePage } from './ClaudePage'
import { useClaudePlan } from './claudeTask'
import { RequisitesEditor } from './OrderTelegram'
import { PromoEditor } from './PromoEditor'

/** Колишні вкладки, тепер — одна «Виправлення» */
const OLD_TABS = ['forms', 'names', 'cultivars']
type Tab = (typeof TABS)[number]
const TAB_ICONS = { claude: MessagesSquare, fixes: Wand2, import: FileSpreadsheet, deleted: ArchiveRestore, settings: Settings }

/**
 * /admin/tools — «Інструменти»: зміни одразу в багатьох товарах, вкладки (?tab=…):
 * - «Завдання Claude» (ClaudePage.tsx) — перша, без параметра: скопіювати рослини на перевірку, вставити відповідь;
 * - «Виправлення» (fixes, FixesTab.tsx): усі правила разом — форми, селекціонер, інші назви, назви батьків, походження,
 *   культивари й лапки (колишні вкладки forms / names / cultivars ведуть сюди);
 * - «Імпорт з таблиці» (import, ImportPage.tsx);
 * - «Видалені» (deleted, DeletedTab.tsx) — видалені за тиждень товари, кнопка «Відновити»;
 * - «Налаштування» (settings) — реквізити для оплати, знижки й безкоштовна доставка (із «Замовлень» перенесено 19.12.2026 на прохання власниці).
 * Спершу список «було → стане», кожен рядок можна зняти галочкою; записується лише після «Застосувати».
 */
export function FormFixesPage() {
  const { t } = useTranslation()
  const [params] = useSearchParams()
  const [tab, setTab] = useTab(TABS)
  const { data: products, isLoading } = useAllProducts()
  const { count: answers } = useClaudePlan()
  const fixPlan = useFixPlan(products)
  // Скільки рослин можна виправити на кожній вкладці — у дужках біля назви вкладки
  const counts = useMemo(
    (): Partial<Record<Tab, number>> => (products ? { claude: answers || undefined, fixes: fixPlan.active.length } : {}),
    [products, answers, fixPlan],
  )

  // Стара адреса (?tab=forms / names / cultivars) — на нову спільну вкладку
  if (OLD_TABS.includes(params.get('tab') ?? '')) return <Navigate to="/admin/tools?tab=fixes" replace />

  // Колишня «Перевірка походження» — тепер перша вкладка, одразу з відповідями
  if (params.get('tab') === 'origins') return <Navigate to="/admin/tools?view=answer" replace />

  return (
    <div className="max-w-4xl">
      <h1 className="sr-only">{t('admin.home.tools')}</h1>
      <div className="mb-4">
        <TabBar
          label={t('admin.home.tools')}
          active={tab}
          onChange={setTab}
          tabs={TABS.map((id) => ({ id, label: t(`admin.fixes.tabs.${id}`), short: t(`admin.fixes.tabsShort.${id}`), Icon: TAB_ICONS[id], count: counts[id] }))}
        />
      </div>

      {/* key: при перемиканні вкладок галочки й повідомлення «Готово» починаються заново */}
      {tab === 'import' ? (
        <ImportPage key="import" />
      ) : tab === 'deleted' ? (
        <DeletedTab key="deleted" />
      ) : tab === 'settings' ? (
        <>
          <RequisitesEditor />
          <PromoEditor />
        </>
      ) : tab === 'claude' ? (
        <ClaudePage key="claude" />
      ) : (
        <>
          {isLoading && (
            <>
              <Hint>{t('admin.allFixes.hint')}</Hint>
              <FixesSkeleton />
            </>
          )}
          {products && <FixesTab key="fixes" products={products} />}
        </>
      )}
    </div>
  )
}

export function Hint({ children }: { children: string }) {
  return (
    <p className="mb-4 flex items-start gap-2 rounded-2xl bg-sand-100 p-4 text-sm leading-relaxed text-sand-800">
      <Sparkles size={18} strokeWidth={2.25} className="mt-0.5 shrink-0 text-sunset-600" aria-hidden />
      <span>{children}</span>
    </p>
  )
}
