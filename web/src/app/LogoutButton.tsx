import { signOut } from 'firebase/auth'
import { LogOut } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { auth } from '../firebase/config'
import { ICON } from '../shared/icon'

/** «Вийти» на телефоні — внизу кабінету й огляду адмінки (на комп'ютері ця кнопка в шапці) */
export function LogoutButton() {
  const { t } = useTranslation()
  return (
    <button type="button" onClick={() => void signOut(auth)} className="mx-auto flex min-h-12 items-center gap-2 rounded-2xl px-6 font-bold text-red-700 active:bg-red-50 md:hidden">
      <LogOut {...ICON} />
      {t('nav.logout')}
    </button>
  )
}
