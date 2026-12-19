import { QRCodeSVG } from 'qrcode.react'
import { Send } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import type { Order } from '../../lib/types'
import { ICON } from '../../shared/icon'

/** Бот магазину (functions/src/telegram.ts, BOT_USERNAME) */
const BOT = 'succulent_vibes_bot'

/**
 * Кабінет (головна й «Мої замовлення»): посилання на Telegram-бота й QR-код.
 * Посилання з ключем найновішого замовлення (t.me/бот?start=<key>) — тоді бот одразу прив'язує це замовлення
 * (а з ним і наступні); замовлень немає — просто бот.
 */
export function TelegramCard({ orders }: { orders: Order[] | undefined }) {
  const { t } = useTranslation()
  const linked = !!orders?.some((o) => o.telegram?.chatId)
  const active = orders?.find((o) => o.telegram?.key && o.status !== 'done' && o.status !== 'cancelled') ?? orders?.find((o) => o.telegram?.key)
  const link = `https://t.me/${BOT}${active?.telegram?.key ? `?start=${active.telegram.key}` : ''}`
  return (
    <section className="flex items-center gap-5 rounded-[28px] border-2 border-sand-200 bg-sand-50 p-4 sm:px-5">
      <div className="min-w-0 flex-1">
        <h2 className="flex items-center gap-2 font-display text-xl font-extrabold text-brand-600">
          <Send {...ICON} />
          {t(linked ? 'account.telegram.linkedTitle' : 'account.telegram.title')}
        </h2>
        <p className="mt-1 text-sm text-sand-700">{t(linked ? 'account.telegram.linkedText' : 'account.telegram.text')}</p>
        <a
          href={link}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex min-h-11 items-center gap-2 rounded-2xl bg-brand-600 px-5 font-bold text-sand-50 hover:bg-brand-700"
        >
          <Send {...ICON} />
          {t('account.telegram.open')}
        </a>
      </div>
      <div className="hidden shrink-0 flex-col items-center gap-1 sm:flex">
        <QRCodeSVG value={link} size={96} marginSize={2} bgColor="#ffffff" fgColor="#1f2a1f" className="rounded-xl" role="img" aria-label={t('account.telegram.qr')} />
        <p className="max-w-28 text-center text-[11px] text-sand-700">{t('account.telegram.qr')}</p>
      </div>
    </section>
  )
}
