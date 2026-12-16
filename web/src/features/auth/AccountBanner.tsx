import { sendEmailVerification } from 'firebase/auth'
import { X } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLang } from '../../i18n'
import { formatPrice } from '../../lib/format'
import { BarrelCactus } from '../../shared/desert'
import { ICON } from '../../shared/icon'
import { useAuth } from './authStore'

/**
 * Смужка під шапкою:
 * - «Вітаємо, нараховано 100 грн» — одразу після вітального бонусу;
 * - «Підтвердіть email» — для тих, хто зареєструвався паролем і ще не підтвердив пошту (бонус чекає на це).
 */
export function AccountBanner() {
  const { t } = useTranslation()
  const lang = useLang()
  const { user, welcomeBonus, dismissWelcome, resync } = useAuth()
  const [sent, setSent] = useState(false)
  const [checking, setChecking] = useState(false)

  if (welcomeBonus > 0) {
    return (
      // У стилі сайту (прохання власниці 16.12.2026): пісочна смужка з дюною внизу, круглий кактус, що розцвітає, — замість 🎉
      <div role="status" className="relative animate-toast-in overflow-hidden bg-sand-200">
        <svg viewBox="0 0 200 14" preserveAspectRatio="none" aria-hidden className="absolute inset-x-0 -bottom-px h-2.5 w-full fill-sand-300">
          <path d="M0 8C40-2 80 0 110 7s60 6 90-4V14H0Z" />
        </svg>
        <div className="relative mx-auto flex max-w-6xl items-center gap-3 px-4 pt-3 pb-4 sm:gap-4">
          <BarrelCactus className="h-11 w-11 shrink-0 animate-grow" />
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-brand-700">{t('welcome.grantedTitle', { amount: formatPrice(welcomeBonus, lang) })}</p>
            <p className="text-sm text-sand-700">{t('welcome.grantedText')}</p>
            {/* Телефон: кнопка не вміщається поруч — посилання під текстом */}
            <Link to="/account" onClick={dismissWelcome} className="mt-1 inline-flex min-h-8 items-center text-sm font-bold text-sunset-600 underline underline-offset-4 sm:hidden">
              {t('welcome.toAccount')}
            </Link>
          </div>
          <Link to="/account" onClick={dismissWelcome} className="hidden min-h-10 shrink-0 items-center rounded-xl bg-sunset-600 px-4 font-bold text-sand-50 hover:bg-sunset-700 sm:inline-flex">
            {t('welcome.toAccount')}
          </Link>
          <button onClick={dismissWelcome} aria-label={t('cart.closeToast')} className="flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-xl text-sand-700 hover:bg-sand-300">
            <X {...ICON} />
          </button>
        </div>
      </div>
    )
  }

  if (user && !user.emailVerified) {
    return (
      <div className="bg-sand-300">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 text-sm">
          <p className="flex-1">{t('welcome.verify', { email: user.email })}</p>
          <button
            disabled={sent}
            onClick={() => void sendEmailVerification(user).then(() => setSent(true))}
            className="min-h-10 rounded-xl bg-sand-50 px-3 font-bold disabled:opacity-60"
          >
            {sent ? t('welcome.sent') : t('welcome.resend')}
          </button>
          <button
            disabled={checking}
            onClick={() => {
              setChecking(true)
              void resync().finally(() => setChecking(false))
            }}
            className="min-h-10 rounded-xl bg-brand-600 px-3 font-bold text-sand-50"
          >
            {t('welcome.verified')}
          </button>
        </div>
      </div>
    )
  }

  return null
}
