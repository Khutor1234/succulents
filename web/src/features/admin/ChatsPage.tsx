import { Bot, ChevronLeft, CreditCard, ImagePlus, Loader2, MessageCircle, Phone, ReceiptText, Send, X } from 'lucide-react'
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Link, useSearchParams } from 'react-router'
import { MessagesSkeleton, ChatsSkeleton } from '../../shared/Skeleton'
import type { Order } from '../../lib/types'
import { ICON } from '../../shared/icon'
import { markChatRead, orderChat, useChatMessages, useChatOrders, useChats, type ChatMessage, type ChatSummary } from './chats'
import { LevelTag, useCustomerLevels } from './customerLevels'
import { uploadOrderPhoto } from './imageUpload'
import { TtnField } from './OrderTelegram'

/**
 * Замовлення → Чати: усі розмови з покупцями в Telegram.
 * Зліва (на телефоні — окремим екраном) список: ім'я, останнє повідомлення, скільки непрочитаних.
 * Розмова — за весь час, через усі замовлення покупця (позначки «SC-…» між ними).
 * На телефоні розмова відкривається на весь екран, як у месенджері: поле «Написати» внизу.
 */
export function ChatsPage() {
  const { t } = useTranslation()
  const chats = useChats()
  const [params, setParams] = useSearchParams()
  const openId = params.get('chat')
  // Чат ще без запису в списку (листування до 08.12.2026) — усе одно відкриваємо; ім'я й телефон візьмемо із замовлення
  const open =
    chats?.find((c) => c.id === openId) ??
    (openId ? { id: openId, name: '', phone: '', lastText: '', lastFrom: 'bot' as const, lastOrderId: '', lastOrderNumber: '' } : null)

  const close = () =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('chat')
        next.delete('about')
        return next
      },
      { replace: true },
    )
  const select = (id: string) =>
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.set('chat', id)
        next.delete('about')
        return next
      },
      { replace: !!openId },
    )

  if (chats === null) return <ChatsSkeleton />

  return (
    <div className="md:grid md:h-[calc(100dvh-19rem)] md:min-h-[28rem] md:grid-cols-[20rem_minmax(0,1fr)] md:gap-4">
      <ChatList chats={chats} activeId={openId} onSelect={select} />
      {open ? (
        <Conversation key={open.id} chat={open} about={params.get('about')} onBack={close} />
      ) : (
        <div className="hidden items-center justify-center rounded-3xl border-2 border-dashed border-sand-300 text-sand-700 md:flex">
          {chats.length ? t('admin.chats.pick') : null}
        </div>
      )}
    </div>
  )
}

function ChatList({ chats, activeId, onSelect }: { chats: ChatSummary[]; activeId: string | null; onSelect: (id: string) => void }) {
  const { t } = useTranslation()
  const { ofChat } = useCustomerLevels()
  if (!chats.length) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-sand-300 px-6 py-12 text-center text-sand-700 md:col-span-2">
        <MessageCircle size={32} strokeWidth={1.75} aria-hidden />
        {t('admin.chats.empty')}
      </div>
    )
  }
  return (
    <ul className="space-y-2 md:overflow-y-auto md:pr-1">
      {chats.map((c) => {
        const unread = c.unread ?? 0
        const prefix = c.lastFrom === 'seller' ? `${t('admin.tg.from.seller')}: ` : c.lastFrom === 'bot' ? '🤖 ' : ''
        return (
          <li key={c.id}>
            <button
              onClick={() => onSelect(c.id)}
              className={`flex w-full items-center gap-3 rounded-2xl border-2 p-3 text-left transition-colors ${
                activeId === c.id ? 'border-brand-500 bg-brand-50' : 'border-sand-200 bg-sand-50 hover:border-brand-500'
              }`}
            >
              <Avatar name={c.name} />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2">
                  <LevelTag level={ofChat(c.id)} coin />
                  <span className={`truncate ${unread ? 'font-extrabold' : 'font-bold'}`}>{c.name}</span>
                  <span className="ml-auto shrink-0 text-xs text-sand-700">{shortTime(c.lastAt?.toDate())}</span>
                </span>
                <span className="mt-0.5 flex items-center gap-2">
                  <span className={`truncate text-sm ${unread ? 'font-bold text-ink' : 'text-sand-700'}`}>
                    {prefix}
                    {c.lastText}
                  </span>
                  {unread > 0 && (
                    <span className="ml-auto inline-flex h-6 min-w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 px-1.5 text-xs font-bold text-sand-50">
                      {unread}
                    </span>
                  )}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}

function Avatar({ name }: { name: string }) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('')
  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-100 font-bold text-brand-700" aria-hidden>
      {initials || '?'}
    </span>
  )
}

/** Сьогодні — лише час, інакше — дата */
function shortTime(d: Date | undefined) {
  if (!d) return ''
  const today = new Date().toDateString() === d.toDateString()
  return d.toLocaleString('uk-UA', today ? { hour: '2-digit', minute: '2-digit' } : { day: 'numeric', month: 'numeric' })
}

function Conversation({ chat, about, onBack }: { chat: ChatSummary; about: string | null; onBack: () => void }) {
  const { t } = useTranslation()
  const { ofChat } = useCustomerLevels()
  const orders = useChatOrders(chat.id)
  const messages = useChatMessages(chat.id, orders)
  const name = chat.name || orders[0]?.delivery.fullName || ''
  const phone = chat.phone || orders[0]?.delivery.phone || ''
  const listRef = useRef<HTMLDivElement>(null)

  // Відкрили чат чи прийшло нове повідомлення — прочитано
  const unread = chat.unread ?? 0
  useEffect(() => {
    if (unread > 0) void markChatRead(chat.id).catch(() => {})
  }, [chat.id, unread])

  // На телефоні розмова — на весь екран: сторінку під нею не гортаємо
  useEffect(() => {
    if (!window.matchMedia('(max-width: 767px)').matches) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [])

  // Нове повідомлення — донизу
  useLayoutEffect(() => {
    const el = listRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [messages?.length])

  // Про яке замовлення пишемо: з адреси (кнопка в картці замовлення), інакше — найновіше
  const [orderId, setOrderId] = useState<string | null>(about)
  const target = orders.find((o) => o.id === orderId) ?? orders[0]

  // Вибрали інше замовлення в «Пишу про:» — прокрутити до початку листування про нього (і ненадовго підсвітити позначку)
  const [flash, setFlash] = useState<string | null>(null)
  function pickOrder(id: string) {
    setOrderId(id)
    const list = listRef.current
    const mark = list?.querySelector<HTMLElement>(`[data-order="${id}"]`)
    if (!list || !mark) return
    list.scrollTo({ top: mark.offsetTop - 8, behavior: 'smooth' })
    setFlash(id)
    setTimeout(() => setFlash((f) => (f === id ? null : f)), 1800)
  }

  return (
    <section className="fixed inset-0 z-50 flex flex-col bg-sand-50 md:static md:z-auto md:overflow-hidden md:rounded-3xl md:border-2 md:border-sand-200">
      {/* Шапка: назад (телефон), покупець, телефон */}
      <header className="flex items-center gap-2 border-b-2 border-sand-200 px-2 py-2 pt-[max(0.5rem,env(safe-area-inset-top))] md:px-4">
        <button onClick={onBack} aria-label={t('admin.chats.back')} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full hover:bg-sand-200 md:hidden">
          <ChevronLeft size={26} strokeWidth={2.25} aria-hidden />
        </button>
        <Avatar name={name} />
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2.5">
            <span className="truncate font-bold">{name}</span>
            <LevelTag level={ofChat(chat.id)} />
          </p>
          <a href={`tel:${phone}`} className="inline-flex items-center gap-1 text-xs font-bold text-brand-600">
            <Phone size={12} strokeWidth={2.5} aria-hidden />
            {phone}
          </a>
        </div>
      </header>

      <div ref={listRef} className="relative flex-1 space-y-2 overflow-y-auto overscroll-contain bg-sand-100 px-3 py-3">
        {messages === null && <MessagesSkeleton />}
        {messages?.length === 0 && <p className="text-center text-sand-700">{t('admin.tg.empty')}</p>}
        {messages?.map((m, i) => (
          <Fragment key={m.id}>
            {/* Між замовленнями — позначка, про яке замовлення далі */}
            {m.orderNumber && m.orderNumber !== messages[i - 1]?.orderNumber && (
              <div className="flex justify-center py-1" data-order={m.orderId}>
                <Link
                  to={`/admin/orders?order=${m.orderId}`}
                  className={`rounded-full px-3 py-1 text-xs font-bold transition-colors hover:text-brand-600 ${flash === m.orderId ? 'bg-brand-600 text-sand-50' : 'bg-sand-200 text-sand-700'}`}
                >
                  {t('admin.chats.order', { number: m.orderNumber })}
                </Link>
              </div>
            )}
            <Bubble m={m} />
          </Fragment>
        ))}
      </div>

      {target ? <Composer key={target.id} order={target} orders={orders} onOrder={pickOrder} /> : null}
    </section>
  )
}

export function Bubble({ m }: { m: ChatMessage }) {
  const { t } = useTranslation()
  const time = m.at?.toDate().toLocaleString('uk-UA', { day: 'numeric', month: 'numeric', hour: '2-digit', minute: '2-digit' })
  const mine = m.from !== 'customer'
  // Старі записи: кнопки були в тексті — «… [Так, підтверджую] [Маю питання]»
  const tail = m.buttons?.length ? null : /(?:\s*\[[^\]]+\])+\s*$/.exec(m.text)
  const text = tail ? m.text.slice(0, tail.index) : m.text
  const buttons = m.buttons?.length ? m.buttons : tail ? [...tail[0].matchAll(/\[([^\]]+)\]/g)].map((x) => x[1]) : []
  const style =
    m.from === 'customer'
      ? 'bg-sand-50 border-2 border-sand-200 rounded-bl-md'
      : m.from === 'seller'
        ? 'bg-brand-100 rounded-br-md'
        : 'border-2 border-dashed border-sand-300 bg-sand-50/60 text-sand-700 rounded-br-md'
  return (
    <div className={`flex ${mine ? 'justify-end' : 'justify-start'}`}>
      <div className={`max-w-[85%] rounded-2xl px-3 py-2 text-[15px] md:max-w-[75%] ${style}`}>
        {m.from === 'bot' && (
          <p className="mb-0.5 flex items-center gap-1 text-[11px] font-bold text-sand-700">
            <Bot size={12} strokeWidth={2.5} aria-hidden />
            {t('admin.tg.from.bot')}
          </p>
        )}
        {m.photos.length > 0 && (
          <div className="mb-1 grid grid-cols-2 gap-1.5">
            {m.photos.map((url) => (
              <a key={url} href={url} target="_blank" rel="noopener noreferrer" className={m.photos.length === 1 ? 'col-span-2' : ''}>
                <img src={url} alt="" className="aspect-square w-full rounded-xl object-cover" />
              </a>
            ))}
          </div>
        )}
        {m.attachments?.map((a) => (
          <Attachment key={a.url} a={a} />
        ))}
        {text && <p className="break-words whitespace-pre-line">{text}</p>}
        {buttons.length > 0 && (
          <div className="mt-2 flex flex-col gap-1.5" aria-label={t('admin.tg.buttons')}>
            {buttons.map((b) => (
              <span key={b} className="rounded-xl bg-sand-200 px-3 py-1.5 text-center text-xs font-bold text-brand-700">
                {b}
              </span>
            ))}
          </div>
        )}
        <p className="mt-0.5 text-right text-[11px] text-sand-700">{time}</p>
      </div>
    </div>
  )
}

/** Голосове, аудіо, відео, «кружечок», файл з Telegram — з плеєром прямо в чаті */
export function Attachment({ a }: { a: NonNullable<ChatMessage['attachments']>[number] }) {
  const { t } = useTranslation()
  if (a.kind === 'voice' || a.kind === 'audio')
    return (
      <div className="mb-1">
        <p className="mb-0.5 text-xs font-bold text-sand-700">{a.kind === 'voice' ? `🎤 ${t('admin.chats.voice')}` : `🎵 ${a.name ?? t('admin.chats.audio')}`}</p>
        <audio controls preload="metadata" src={a.url} className="w-64 max-w-full" />
      </div>
    )
  if (a.kind === 'video' || a.kind === 'video_note')
    return (
      <video
        controls
        playsInline
        preload="metadata"
        src={a.url}
        className={`mb-1 ${a.kind === 'video_note' ? 'aspect-square w-56 rounded-full object-cover' : 'max-h-80 w-full rounded-xl'}`}
      />
    )
  return (
    <a href={a.url} target="_blank" rel="noopener noreferrer" className="mb-1 flex items-center gap-2 rounded-xl bg-sand-200 px-3 py-2 text-sm font-bold text-brand-700 underline">
      📎 {a.name ?? t('admin.chats.file')}
    </a>
  )
}

/** Поле «Написати» внизу розмови: фото, текст, у нового замовлення — «Попросити підтвердити» */
function Composer({ order, orders, onOrder }: { order: Order; orders: Order[]; onOrder: (id: string) => void }) {
  const { t } = useTranslation()
  const [text, setText] = useState('')
  const [files, setFiles] = useState<{ file: File; preview: string }[]>([])
  const [ask, setAsk] = useState(order.status === 'new')
  const [showTtn, setShowTtn] = useState(false)
  // ТТН — коли замовлення підтверджене / відправлене (як у картці замовлення)
  const canTtn = ['confirmed', 'shipped', 'done'].includes(order.status)
  const [busy, setBusy] = useState<'send' | 'requisites' | null>(null)
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null)
  const area = useRef<HTMLTextAreaElement>(null)

  const askNow = order.status === 'new' && ask
  const canSend = !busy && (text.trim() !== '' || files.length > 0 || askNow)

  // Поле росте разом із текстом (до ~5 рядків)
  useLayoutEffect(() => {
    const el = area.current
    if (!el) return
    el.style.height = 'auto'
    el.style.height = `${Math.min(el.scrollHeight, 140)}px`
  }, [text])

  async function send() {
    setBusy('send')
    setNote(null)
    try {
      const photos = await Promise.all(files.map((f) => uploadOrderPhoto(f.file, order.id)))
      const { data } = await orderChat({ action: 'send', orderId: order.id, text: text.trim(), photos, askConfirm: askNow })
      if (data.result === 'sent') {
        files.forEach((f) => URL.revokeObjectURL(f.preview))
        setText('')
        setFiles([])
        if (askNow) {
          setAsk(false)
          setNote({ ok: true, text: t('admin.tg.sentAsk') })
        }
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
    <div className="space-y-2 border-t-2 border-sand-200 bg-sand-50 px-2 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:px-3">
      {/* Про яке замовлення (якщо їх кілька) і швидкі дії */}
      <div className="flex items-center gap-2 overflow-x-auto text-xs">
        <span className="shrink-0 font-bold text-sand-700" title={t('admin.chats.aboutHint')}>
          {t('admin.chats.about')}
        </span>
        {orders.length > 1 ? (
          <select
            value={order.id}
            onChange={(e) => onOrder(e.target.value)}
            aria-label={t('admin.chats.about')}
            title={t('admin.chats.aboutHint')}
            className="min-h-9 shrink-0 rounded-full border-2 border-sand-200 bg-sand-50 px-2 font-bold"
          >
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.number} ({t(`admin.statuses.${o.status}`).toLowerCase()})
              </option>
            ))}
          </select>
        ) : (
          <span className="shrink-0 rounded-full bg-sand-200 px-3 py-1.5 font-bold">
            {order.number} ({t(`admin.statuses.${order.status}`).toLowerCase()})
          </span>
        )}
        {order.status === 'new' && (
          <label title={t('admin.tg.askHint')} className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 font-bold ${ask ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-sand-200'}`}>
            <input type="checkbox" checked={ask} onChange={(e) => setAsk(e.target.checked)} className="h-4 w-4 accent-brand-600" />
            {t('admin.tg.ask')}
          </label>
        )}
        {order.status === 'confirmed' && !order.payment.paid && (
          <button onClick={resendRequisites} disabled={!!busy} className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border-2 border-sand-200 px-3 font-bold hover:border-brand-500 disabled:opacity-50">
            {busy === 'requisites' ? <Loader2 size={14} className="animate-spin" aria-hidden /> : <CreditCard size={14} strokeWidth={2.5} aria-hidden />}
            {t('admin.tg.resendRequisites')}
          </button>
        )}
        {canTtn && (
          <button
            onClick={() => setShowTtn(!showTtn)}
            aria-expanded={showTtn}
            className={`inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border-2 px-3 font-bold hover:border-brand-500 ${showTtn ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-sand-200'}`}
          >
            <ReceiptText size={14} strokeWidth={2.5} aria-hidden />
            {order.ttn ? t('admin.chats.ttnHas', { ttn: order.ttn }) : t('admin.chats.ttnAdd')}
          </button>
        )}
      </div>

      {showTtn && canTtn && <TtnField order={order} onStatusChanged={() => setShowTtn(false)} />}

      {files.length > 0 && (
        <div className="flex gap-2 overflow-x-auto pt-2">
          {files.map((f, i) => (
            <div key={f.preview} className="relative shrink-0">
              <img src={f.preview} alt="" className="h-16 w-16 rounded-xl object-cover" />
              <button
                onClick={() => {
                  URL.revokeObjectURL(f.preview)
                  setFiles(files.filter((_, j) => j !== i))
                }}
                aria-label={t('admin.tg.removePhoto')}
                className="absolute -top-2 -right-2 flex h-6 w-6 items-center justify-center rounded-full bg-ink text-sand-50 dark:bg-sand-50 dark:text-ink"
              >
                <X size={13} strokeWidth={2.5} aria-hidden />
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="flex items-end gap-2">
        <label className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full text-sand-700 hover:bg-sand-200 hover:text-brand-600" aria-label={t('admin.tg.addPhotos')}>
          <ImagePlus size={24} strokeWidth={2} aria-hidden />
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
        <textarea
          ref={area}
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={1}
          placeholder={askNow ? t('admin.tg.askPlaceholder') : t('admin.tg.placeholder')}
          // 16px — щоб телефон не збільшував сторінку, коли ставиш курсор
          className="max-h-36 min-h-11 flex-1 resize-none rounded-3xl border-2 border-sand-200 bg-sand-50 px-4 py-2 text-base focus:border-brand-500 focus:outline-none"
        />
        <button
          onClick={send}
          disabled={!canSend}
          aria-label={askNow ? t('admin.tg.sendAsk') : t('admin.tg.send')}
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-600 text-sand-50 hover:bg-brand-700 active:scale-95 disabled:opacity-40"
        >
          {busy === 'send' ? <Loader2 {...ICON} className="animate-spin" /> : <Send size={20} strokeWidth={2.25} aria-hidden />}
        </button>
      </div>
      {note && <p className={`text-sm ${note.ok ? 'font-bold text-brand-600' : 'font-bold text-red-700'}`}>{note.text}</p>}
    </div>
  )
}
