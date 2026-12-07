import { collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, setDoc, type Timestamp } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { Bot, Check, Copy, CreditCard, ImagePlus, Loader2, Send, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { db, functions } from '../../firebase/config'
import type { Order, OrderStatus } from '../../lib/types'
import { ICON } from '../../shared/icon'
import { useUpdateOrder } from './api'
import { uploadOrderPhoto } from './imageUpload'

/** Бот магазину (functions/src/telegram.ts, BOT_USERNAME) */
const BOT = 'succulent_vibes_bot'

interface ChatMessage {
  id: string
  from: 'customer' | 'seller' | 'bot'
  text: string
  photos: string[]
  at?: Timestamp
}

type ChatRequest =
  | { action: 'send'; orderId: string; text: string; photos: string[]; askConfirm: boolean }
  | { action: 'requisites'; orderId: string }
const orderChat = httpsCallable<ChatRequest, { result: 'sent' | 'not-subscribed' | 'no-requisites' }>(functions, 'orderChat')

/** Листування замовлення (orders/{id}/messages) — живе: нове повідомлення покупця з'являється одразу */
function useOrderMessages(orderId: string) {
  const [messages, setMessages] = useState<ChatMessage[] | null>(null)
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'orders', orderId, 'messages'), orderBy('at')),
        (snap) => setMessages(snap.docs.map((d) => ({ id: d.id, photos: [], text: '', ...d.data() }) as unknown as ChatMessage)),
        () => setMessages([]),
      ),
    [orderId],
  )
  return messages
}

/**
 * Блок «Telegram» у картці замовлення: усе спілкування з покупцем тут, а не в чаті бота.
 * - покупець ще не підписаний — посилання, яке можна надіслати йому у Viber чи SMS;
 * - підписаний — листування (його повідомлення, наші, автоматичні), поле «Написати» з фото
 *   і галочкою «Попросити підтвердити» (у нового замовлення), «Надіслати реквізити ще раз».
 */
export function OrderTelegram({ order }: { order: Order }) {
  const { t } = useTranslation()
  if (!order.telegram) return null
  const link = `https://t.me/${BOT}?start=${order.telegram.key}`

  return (
    <section className="rounded-2xl border-2 border-sand-200 p-4">
      <h3 className="mb-3 flex items-center gap-2 font-display font-extrabold text-brand-600">
        <Send {...ICON} />
        {t('admin.tg.title')}
      </h3>
      {order.telegram.chatId ? <Chat order={order} /> : <NotSubscribed link={link} />}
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

function Chat({ order }: { order: Order }) {
  const { t } = useTranslation()
  const messages = useOrderMessages(order.id)
  const listRef = useRef<HTMLDivElement>(null)
  const [text, setText] = useState('')
  const [files, setFiles] = useState<{ file: File; preview: string }[]>([])
  const [ask, setAsk] = useState(order.status === 'new')
  const [busy, setBusy] = useState<'send' | 'requisites' | null>(null)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)

  // Нове повідомлення — прокрутити донизу
  useEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages?.length])

  const canAsk = order.status === 'new'
  const askNow = canAsk && ask
  const canSend = !busy && (text.trim() !== '' || files.length > 0 || askNow)

  async function sendMessage() {
    setBusy('send')
    setNote(null)
    try {
      const photos = await Promise.all(files.map((f) => uploadOrderPhoto(f.file, order.id)))
      const { data } = await orderChat({ action: 'send', orderId: order.id, text: text.trim(), photos, askConfirm: askNow })
      if (data.result === 'sent') {
        files.forEach((f) => URL.revokeObjectURL(f.preview))
        setText('')
        setFiles([])
        setNote({ ok: true, text: askNow ? t('admin.tg.sentAsk') : t('admin.tg.sent') })
      } else setNote({ ok: false, text: t('admin.tg.notSubscribed') })
    } catch {
      setNote({ ok: false, text: t('admin.tg.error') })
    } finally {
      setBusy(null)
    }
  }

  async function resendRequisites() {
    setBusy('requisites')
    setNote(null)
    try {
      const { data } = await orderChat({ action: 'requisites', orderId: order.id })
      setNote(data.result === 'sent' ? { ok: true, text: t('admin.tg.requisitesSent') } : { ok: false, text: t(data.result === 'no-requisites' ? 'admin.tg.noRequisites' : 'admin.tg.notSubscribed') })
    } catch {
      setNote({ ok: false, text: t('admin.tg.error') })
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="space-y-3 text-sm">
      <div ref={listRef} className="max-h-[28rem] space-y-2 overflow-y-auto rounded-xl bg-sand-100 p-3">
        {messages === null && <p className="text-sand-700">{t('loading')}</p>}
        {messages?.length === 0 && <p className="text-sand-700">{t('admin.tg.empty')}</p>}
        {messages?.map((m) => <Bubble key={m.id} m={m} />)}
      </div>

      {/* Поле «Написати»: текст, фото, у нового замовлення — «Попросити підтвердити» */}
      <div className="space-y-2">
        {files.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {files.map((f, i) => (
              <div key={f.preview} className="relative">
                <img src={f.preview} alt="" className="h-20 w-20 rounded-xl object-cover" />
                <button
                  onClick={() => {
                    URL.revokeObjectURL(f.preview)
                    setFiles(files.filter((_, j) => j !== i))
                  }}
                  aria-label={t('admin.tg.removePhoto')}
                  className="absolute -top-2 -right-2 flex h-7 w-7 items-center justify-center rounded-full bg-ink text-sand-50 dark:bg-sand-50 dark:text-ink"
                >
                  <X size={14} strokeWidth={2.5} aria-hidden />
                </button>
              </div>
            ))}
          </div>
        )}
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder={askNow ? t('admin.tg.askPlaceholder') : t('admin.tg.placeholder')}
          className="w-full rounded-xl border-2 border-sand-200 bg-sand-50 px-3 py-2 focus:border-brand-500 focus:outline-none"
        />
        {canAsk && (
          <label className="flex items-start gap-2">
            <input type="checkbox" checked={ask} onChange={(e) => setAsk(e.target.checked)} className="mt-0.5 h-5 w-5 shrink-0 accent-brand-600" />
            <span>
              <strong>{t('admin.tg.ask')}</strong>
              <span className="block text-xs text-sand-700">{t('admin.tg.askHint')}</span>
            </span>
          </label>
        )}
        <div className="flex flex-wrap gap-2">
          <label className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-sand-300 px-4 font-bold hover:border-brand-500">
            <ImagePlus {...ICON} />
            {t('admin.tg.addPhotos')}
            <input
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(e) => {
                const picked = [...(e.target.files ?? [])].map((file) => ({ file, preview: URL.createObjectURL(file) }))
                setFiles([...files, ...picked].slice(0, 20))
                e.target.value = ''
              }}
            />
          </label>
          <button
            onClick={sendMessage}
            disabled={!canSend}
            className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 font-bold text-sand-50 hover:bg-brand-700 active:scale-95 disabled:opacity-50 sm:flex-none"
          >
            {busy === 'send' ? <Loader2 {...ICON} className="animate-spin" /> : <Send {...ICON} />}
            {askNow ? t('admin.tg.sendAsk') : t('admin.tg.send')}
          </button>
          {order.status === 'confirmed' && !order.payment.paid && (
            <button
              onClick={resendRequisites}
              disabled={!!busy}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border-2 border-sand-300 px-4 font-bold hover:border-brand-500 disabled:opacity-50"
            >
              {busy === 'requisites' ? <Loader2 {...ICON} className="animate-spin" /> : <CreditCard {...ICON} />}
              {t('admin.tg.resendRequisites')}
            </button>
          )}
        </div>
        {note && <p className={note.ok ? 'font-bold text-brand-600' : 'font-bold text-red-700'}>{note.text}</p>}
      </div>
    </div>
  )
}

function Bubble({ m }: { m: ChatMessage }) {
  const { t } = useTranslation()
  const time = m.at?.toDate().toLocaleString('uk-UA', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })
  const mine = m.from !== 'customer'
  const style =
    m.from === 'customer'
      ? 'bg-sand-50 border-2 border-sand-200'
      : m.from === 'seller'
        ? 'bg-brand-100'
        : 'border-2 border-dashed border-sand-300 text-sand-700'
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] rounded-2xl px-3 py-2 ${style}`}>
        <p className="mb-0.5 flex items-center gap-1 text-[11px] font-bold text-sand-700">
          {m.from === 'bot' && <Bot size={12} strokeWidth={2.5} aria-hidden />}
          {t(`admin.tg.from.${m.from}`)}
          {time && <span className="font-normal">· {time}</span>}
        </p>
        {m.photos.length > 0 && (
          <div className="mb-1 flex flex-wrap gap-1.5">
            {m.photos.map((url) => (
              <a key={url} href={url} target="_blank" rel="noopener noreferrer">
                <img src={url} alt="" className="h-24 w-24 rounded-xl object-cover" />
              </a>
            ))}
          </div>
        )}
        {m.text && <p className="break-words whitespace-pre-line">{m.text}</p>}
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
  if (order.delivery.taxi || !['confirmed', 'shipped', 'done'].includes(order.status)) return null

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

  if (value === null) return null
  const empty = !saved.trim()

  return (
    <details open={empty} className={`mb-5 rounded-2xl border-2 p-4 text-sm ${empty ? 'border-sunset-500 bg-sunset-100' : 'border-sand-200'}`}>
      <summary className="cursor-pointer font-bold">
        💳 {t('admin.tg.requisites')}
        {empty && <span className="ml-2 font-normal text-sunset-700">— {t('admin.tg.requisitesEmpty')}</span>}
      </summary>
      <p className="mt-2 text-sand-700">{t('admin.tg.requisitesHint')}</p>
      <textarea
        value={value}
        onChange={(e) => {
          setValue(e.target.value)
          setState('idle')
        }}
        rows={4}
        placeholder={t('admin.tg.requisitesPlaceholder')}
        className="mt-2 w-full rounded-xl border-2 border-sand-200 bg-sand-50 px-3 py-2 focus:border-brand-500 focus:outline-none"
      />
      <div className="mt-2 flex items-center gap-3">
        <button
          onClick={async () => {
            setState('saving')
            try {
              await setDoc(ref, { requisites: value.trim(), updatedAt: serverTimestamp() }, { merge: true })
              setSaved(value.trim())
              setState('saved')
            } catch {
              setState('error')
            }
          }}
          disabled={state === 'saving' || value.trim() === saved}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand-600 px-5 font-bold text-sand-50 hover:bg-brand-700 disabled:opacity-50"
        >
          <Check {...ICON} />
          {t('admin.tg.requisitesSave')}
        </button>
        {state === 'saved' && <span className="font-bold text-brand-600">{t('admin.tg.requisitesSaved')}</span>}
        {state === 'error' && <span className="font-bold text-red-700">{t('admin.saveError')}</span>}
      </div>
    </details>
  )
}
