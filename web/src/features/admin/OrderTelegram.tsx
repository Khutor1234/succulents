import { useRemembered } from '../../app/remember'
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore'
import { Check, Copy, MessageCircle, Send } from 'lucide-react'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { db } from '../../firebase/config'
import type { Order, OrderStatus } from '../../lib/types'
import { ICON } from '../../shared/icon'
import { SETTINGS_BOX, SETTINGS_CARD } from './SettingsField'
import { useUpdateOrder } from './api'
import { chatHref, useChat } from './chats'

/** Бот магазину (functions/src/telegram.ts, BOT_USERNAME) */
const BOT = 'succulent_vibes_bot'

/**
 * Telegram у картці замовлення:
 * - покупець підписаний — кнопка «Чат з покупцем» (з числом нових повідомлень) → Замовлення → Чати;
 * - ще не підписаний — посилання, яке можна надіслати йому у Viber чи SMS.
 */
export function OrderTelegram({ order }: { order: Order }) {
  const { t } = useTranslation()
  const chatId = order.telegram?.chatId ? String(order.telegram.chatId) : undefined
  const chat = useChat(chatId)
  if (!order.telegram) return null
  if (chatId) {
    const unread = chat?.unread ?? 0
    return (
      <Link
        to={chatHref(chatId, order.id)}
        className="flex min-h-12 items-center justify-center gap-2 rounded-2xl border-2 border-brand-600 px-4 font-bold text-brand-600 hover:bg-brand-50"
      >
        <MessageCircle {...ICON} />
        {t('admin.chats.open')}
        {unread > 0 && (
          <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-brand-600 px-1.5 text-xs text-sand-50">{unread}</span>
        )}
      </Link>
    )
  }
  return (
    <section className="rounded-2xl border-2 border-sand-200 p-4">
      <h3 className="mb-3 flex items-center gap-2 font-display font-extrabold text-brand-600">
        <Send {...ICON} />
        {t('admin.tg.title')}
      </h3>
      <NotSubscribed link={`https://t.me/${BOT}?start=${order.telegram.key}`} />
    </section>
  )
}

function NotSubscribed({ link }: { link: string }) {
  const { t } = useTranslation()
  const [copied, setCopied] = useState(false)
  return (
    <div className="space-y-2 text-sm">
      <p className="font-bold">📵 {t('admin.tg.notSubscribed')}</p>
      <p className="text-sand-700">{t('admin.tg.sendLink')}</p>
      <div className="flex gap-2">
        <input readOnly value={link} onFocus={(e) => e.target.select()} className="min-h-11 min-w-0 flex-1 rounded-xl border-2 border-sand-200 bg-sand-50 px-3 text-sm" />
        <button
          onClick={() => {
            void navigator.clipboard.writeText(link)
            setCopied(true)
            setTimeout(() => setCopied(false), 2000)
          }}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl border-2 border-brand-600 px-3 font-bold text-brand-600 hover:bg-brand-50"
        >
          {copied ? <Check {...ICON} /> : <Copy {...ICON} />}
          {copied ? t('admin.tg.copied') : t('admin.tg.copy')}
        </button>
      </div>
    </div>
  )
}

/**
 * ТТН Нової Пошти: записати — замовлення стає «Відправлене», покупцю в Telegram піде номер і посилання на відстеження.
 */
export function TtnField({ order, onStatusChanged }: { order: Order; onStatusChanged: (s: OrderStatus) => void }) {
  const { t } = useTranslation()
  const update = useUpdateOrder()
  const [value, setValue] = useState(order.ttn ?? '')
  const digits = value.replace(/[\s-]/g, '')
  const valid = /^\d{14}$/.test(digits)
  const changed = digits !== (order.ttn ?? '')
  if (!['confirmed', 'shipped', 'done'].includes(order.status)) return null

  function save() {
    const ship = order.status === 'confirmed'
    update.mutate({ id: order.id, ttn: digits, ...(ship ? { status: 'shipped' as const } : {}) }, { onSuccess: () => ship && onStatusChanged('shipped') })
  }

  return (
    <div className="rounded-2xl bg-sand-100 p-3 text-sm">
      <label className="mb-1.5 block font-bold" htmlFor={`ttn-${order.id}`}>
        {t('admin.tg.ttn')}
      </label>
      <div className="flex flex-wrap gap-2">
        <input
          id={`ttn-${order.id}`}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          inputMode="numeric"
          placeholder="20450000000000"
          className="min-h-11 min-w-0 flex-1 rounded-xl border-2 border-sand-200 bg-sand-50 px-3 tabular-nums focus:border-brand-500 focus:outline-none"
        />
        <button
          onClick={save}
          disabled={!valid || !changed || update.isPending}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 font-bold text-sand-50 hover:bg-brand-700 disabled:opacity-50"
        >
          <Check {...ICON} />
          {order.status === 'confirmed' ? t('admin.tg.ttnShip') : t('admin.tg.ttnSave')}
        </button>
      </div>
      <p className="mt-1.5 text-xs text-sand-700">
        {value && !valid ? t('admin.tg.ttnInvalid') : order.telegram?.chatId ? t('admin.tg.ttnHint') : t('admin.tg.ttnHintNoTg')}
      </p>
      {update.isError && <p className="mt-1 font-bold text-red-700">{t('admin.saveError')}</p>}
    </div>
  )
}

/** Реквізити для оплати (tgSettings/main.requisites) — бот надсилає їх покупцю, коли замовлення стає «Підтверджене» */
export function RequisitesEditor() {
  const { t } = useTranslation()
  const ref = doc(db, 'tgSettings', 'main')
  const [value, setValue] = useState<string | null>(null)
  const [saved, setSaved] = useState('')
  const [state, setState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')

  useEffect(() => {
    getDoc(doc(db, 'tgSettings', 'main'))
      .then((s) => {
        const v = (s.data()?.requisites as string | undefined) ?? ''
        setValue(v)
        setSaved(v)
      })
      .catch(() => setValue(''))
  }, [])

  // Поки вантажиться — порожнє поле тієї ж висоти, що минулого разу (пам'ятаємо лише кількість рядків)
  const rows = useRemembered('requisiteRows', value?.split('\n').length) ?? 1
  const empty = value !== null && !saved.trim()

  return (
    <section className="mb-6">
      <h2 className="font-display text-xl font-extrabold text-brand-600">
        {t('admin.tg.requisites')}
        {empty && <span className="ml-2 font-sans text-sm font-bold text-sunset-700">{t('admin.tg.requisitesEmpty')}</span>}
      </h2>
      <p className="mt-0.5 text-sm text-sand-700">{t('admin.tg.requisitesHint')}</p>
      {/* Одне поле, як решта; кілька рядків (картка, IBAN, отримувач) — саме стає вищим */}
      <div className={`mt-3 flex flex-wrap items-end gap-3 ${SETTINGS_CARD.replace('space-y-3 ', '')}`}>
      <label className="block min-w-60 flex-1">
        <span className="block text-sm font-bold">{t('admin.tg.requisitesPlaceholder')}</span>
        <span className={`mt-1 ${SETTINGS_BOX}`}>
      <textarea
        value={value ?? ''}
        disabled={value === null}
        onChange={(e) => {
          setValue(e.target.value)
          setState('idle')
        }}
        rows={rows}
        style={value === null ? { minHeight: `${rows * 1.5 + 1}rem` } : undefined}
        className="field-sizing-content block w-full resize-none bg-transparent px-3 py-2 text-base focus:outline-none"
      />
        </span>
      </label>
      <div className="flex items-center gap-3">
        <button
          onClick={async () => {
            if (value === null) return
            setState('saving')
            try {
              await setDoc(ref, { requisites: value.trim(), updatedAt: serverTimestamp() }, { merge: true })
              setSaved(value.trim())
              setState('saved')
            } catch {
              setState('error')
            }
          }}
          disabled={value === null || state === 'saving' || value.trim() === saved}
          className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-brand-600 px-6 font-bold text-sand-50 hover:bg-brand-700 disabled:opacity-50"
        >
          <Check {...ICON} />
          {t('admin.tg.requisitesSave')}
        </button>
        {state === 'saved' && <span className="font-bold text-brand-600">{t('admin.tg.requisitesSaved')}</span>}
        {state === 'error' && <span className="font-bold text-red-700">{t('admin.saveError')}</span>}
      </div>
      </div>
    </section>
  )
}
