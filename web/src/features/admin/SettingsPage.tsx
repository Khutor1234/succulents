import { useTranslation } from 'react-i18next'
import { RequisitesEditor } from './OrderTelegram'
import { PromoEditor } from './PromoEditor'

/** /admin/settings — «Налаштування»: реквізити для оплати, знижки, бонуси й доставка. Окремий розділ — прохання власниці 20.12.2026 (раніше — вкладка «Інструментів») */
export function SettingsPage() {
  const { t } = useTranslation()
  return (
    <div className="max-w-4xl">
      <h1 className="sr-only">{t('admin.home.settings')}</h1>
      <RequisitesEditor />
      <PromoEditor />
    </div>
  )
}
