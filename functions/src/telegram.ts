import { createHash, randomUUID } from 'node:crypto'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'
import { logger } from 'firebase-functions'
import { defineSecret } from 'firebase-functions/params'
import { fillText, flowDef, parseFlow, type BotFlow, type FlowMessageId, type FlowVar } from './botFlow.js'
import { itemLabel, type Order } from './schema.js'

/**
 * Telegram-бот магазину (@succulent_vibes_bot).
 *
 * Хто що бачить:
 * - покупець — чат з ботом: підписується кнопкою «Стежити за замовленням» на сайті (t.me/бот?start=<order.telegram.key>),
 *   отримує фото на підтвердження, реквізити, ТТН, бонуси; пише питання;
 * - продавець — керує в адмінці (Замовлення → Чати, картка замовлення) або в Telegram (чат TELEGRAM_CHAT_ID):
 *   під повідомленням про замовлення кнопки наступного кроку (sellerKeyboard), /orders — активні замовлення, режими
 *   «Фото на підтвердження» / «Написати покупцю» / «Ввести ТТН» (tgSettings/pending, telegramBot.ts).
 *
 * Листування кожного замовлення — orders/{id}/messages ({ from: customer | seller | bot, text, photos, at }), його показує адмінка.
 *
 * Службові колекції (лише для функцій, у Rules закриті):
 * - tgMessages/{id повідомлення в чаті продавця} → { orderId } — відповідь (Reply) продавця в Telegram теж іде покупцю;
 * - telegramChats/{chatId покупця} → { orderId } — останнє замовлення, до якого прив'язаний чат (куди йдуть його питання);
 * - telegramLinks/{uid} → { chatId } — наступні замовлення того ж акаунта прив'язуються самі;
 * - tgSettings/flow → тексти й кнопки покупцю на кожному етапі (адмінка → «Замовлення» → «Шлях покупця», botFlow.ts);
 * - tgSettings/main → { requisites } — реквізити для оплати (адмінка → «Налаштування», або /rekvizyty у боті).
 */
export const telegramBotToken = defineSecret('TELEGRAM_BOT_TOKEN')
export const telegramChatId = defineSecret('TELEGRAM_CHAT_ID')
export const TELEGRAM_SECRETS = [telegramBotToken, telegramChatId]

export const BOT_USERNAME = 'succulent_vibes_bot'

/** Telegram-частина замовлення */
export interface OrderTelegram {
  /** Випадковий ключ для посилання t.me/бот?start=<key> */
  key: string
  /** Чат покупця, коли він підписався */
  chatId?: number
  /** Повідомлення про замовлення в чаті продавця — його бот оновлює (статус, оплата) */
  sellerMsgId?: number
}

export type TgOrder = Order & {
  telegram?: OrderTelegram
  ttn?: string
  /** Покупець натиснув «Я оплатив(ла)» — продавцю треба перевірити надходження */
  paymentClaimed?: boolean
}

/** «-» — заглушка секретів, поки бота немає */
export function configured(): boolean {
  const token = telegramBotToken.value()
  const chat = telegramChatId.value()
  return !!token && !!chat && token !== '-' && chat !== '-'
}

export const sellerChat = () => Number(telegramChatId.value())

/** Мітка для заголовка X-Telegram-Bot-Api-Secret-Token: так вебхук знає, що запит саме від Telegram */
export const webhookSecret = () => createHash('sha256').update(telegramBotToken.value()).digest('hex').slice(0, 48)

export class TelegramError extends Error {
  constructor(
    public method: string,
    public status: number,
    public description: string,
  ) {
    super(`Telegram ${method} ${status}: ${description}`)
  }
}

export async function tg<T = unknown>(method: string, body: Record<string, unknown>): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${telegramBotToken.value()}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  const json = (await res.json().catch(() => ({}))) as { ok?: boolean; result?: T; description?: string }
  if (!res.ok || !json.ok) throw new TelegramError(method, res.status, json.description ?? '')
  return json.result as T
}

export type Button = { text: string; callback_data?: string; url?: string; copy_text?: { text: string } }
export type Keyboard = Button[][]

interface SentMessage {
  message_id: number
}

export async function send(chatId: number, text: string, keyboard?: Keyboard, replyTo?: number): Promise<SentMessage> {
  return tg<SentMessage>('sendMessage', {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
    link_preview_options: { is_disabled: true },
    ...(keyboard ? { reply_markup: { inline_keyboard: keyboard } } : {}),
    ...(replyTo ? { reply_parameters: { message_id: replyTo, allow_sending_without_reply: true } } : {}),
  })
}

/** Адреса замовлення в адмінці — кнопка «Відкрити в адмінці» в сповіщеннях продавцю */
export function adminUrl(orderId: string): string {
  return `https://${process.env.GCLOUD_PROJECT ?? 'succulents-shop-ua'}.web.app/admin/orders?order=${orderId}`
}

export const adminButton = (orderId: string): Keyboard => [[{ text: '📋 Відкрити в адмінці', url: adminUrl(orderId) }]]

/**
 * Кнопки під повідомленням продавця про замовлення — лише наступний крок (керування з Telegram, telegramBot.ts → s:…):
 * нове — фото на підтвердження; підтверджене — оплату отримано / реквізити; оплачене — ТТН;
 * відправлене — виконано (відгук бот просить сам). Плюс «Написати покупцю» і «Скасувати замовлення» (окремим питанням).
 */
export function sellerKeyboard(orderId: string, order: TgOrder, off: string[] = []): Keyboard {
  const stage = order.status === 'confirmed' && order.payment.paid ? 'paid' : order.status
  const b = (text: string, action: string): Button => ({ text, callback_data: `s:${action}:${orderId}` })
  const subscribed = !!order.telegram?.chatId
  const rows: Keyboard = []
  switch (order.status) {
    case 'new':
      // Підтверджує покупець (кнопкою під фото), тож кнопки «Підтвердити» в продавця немає.
      // Покупець не в Telegram (домовились у Viber чи телефоном) — одразу «Оплату отримано» (замовлення стане підтвердженим)
      if (subscribed) rows.push([b('📸 Фото на підтвердження', 'ask')], [b('✅ Попросити підтвердити (без фото)', 'askNow')])
      else rows.push([b('💰 Оплату отримано', 'paid')])
      break
    case 'confirmed':
      if (!order.payment.paid) rows.push([b('💰 Оплату отримано', 'paid')], ...(subscribed ? [[b('💳 Реквізити ще раз', 'req')]] : []))
      else rows.push([b('🧾 Ввести ТТН', 'ttn')])
      break
    case 'shipped':
      if (!order.ttn) rows.push([b('🧾 Ввести ТТН', 'ttn')])
      rows.push([b('🎉 Виконано', 'done')])
      break
  }
  if (subscribed) rows.push([b('💬 Написати покупцю', 'msg')])
  if (order.status === 'new' || order.status === 'confirmed' || order.status === 'shipped') rows.push([b('❌ Скасувати замовлення', 'cancel')])
  // Вимкнені власницею в «Шляху покупця»
  return rows.filter(([x]) => !off.includes(`${stage}.${x.callback_data!.split(':')[1]}`))
}

/** Сповіщення продавцю про замовлення — відповіддю на повідомлення замовлення; extra — кнопки (напр. «Відповісти») */
export async function notifySeller(orderId: string, order: TgOrder, text: string, extra: Keyboard = []): Promise<void> {
  await quietly(
    (async () => {
      const sent = await send(sellerChat(), text, extra.length ? extra : undefined, order.telegram?.sellerMsgId)
      await remember(sent.message_id, orderId)
    })(),
  )
}

export async function remember(sellerMessageId: number, orderId: string) {
  await getFirestore().collection('tgMessages').doc(String(sellerMessageId)).set({ orderId, at: new Date() })
}

/** Повідомлення не змінилось (той самий текст і кнопки) — Telegram відповідає помилкою, це не страшно */
export async function quietly(p: Promise<unknown>) {
  try {
    await p
  } catch (e) {
    if (e instanceof TelegramError && /not modified|message to edit not found/i.test(e.description)) return
    logger.warn('Telegram call failed', { error: e instanceof Error ? e.message : String(e) })
  }
}

// ───────────────────────── Листування (chats/{chatId}) ─────────────────────────
//
// Одна розмова на покупця (чат Telegram) — через усі його замовлення, за весь час.
// chats/{chatId} — для списку в адмінці (Замовлення → Чати): ім'я, телефон, останнє повідомлення, скільки непрочитаних;
// chats/{chatId}/messages — повідомлення { from, text, photos, buttons, orderId, orderNumber, at }.
// (До 08.12.2026 листування лежало в orders/{id}/messages — адмінка показує й ці старі записи.)

export type ChatFrom = 'customer' | 'seller' | 'bot'

/** buttons — підписи кнопок під повідомленням (адмінка малює їх, як бачить покупець) */
export async function logMessage(
  orderId: string,
  order: TgOrder,
  from: ChatFrom,
  text: string,
  photos: string[] = [],
  buttons: string[] = [],
  attachments: Attachment[] = [],
) {
  const chatId = order.telegram?.chatId
  if (!chatId) return
  const chat = getFirestore().collection('chats').doc(String(chatId))
  await chat.collection('messages').add({
    from,
    text,
    photos,
    ...(buttons.length ? { buttons } : {}),
    ...(attachments.length ? { attachments } : {}),
    orderId,
    orderNumber: order.number,
    at: FieldValue.serverTimestamp(),
  })
  const preview = text || (photos.length ? '📷 Фото' : attachments.length ? ATTACHMENT_LABEL[attachments[0].kind] : '')
  await chat.set(
    {
      name: order.delivery.fullName,
      phone: order.delivery.phone,
      lastText: preview.length > 200 ? preview.slice(0, 200) + '…' : preview,
      lastFrom: from,
      lastAt: FieldValue.serverTimestamp(),
      lastOrderId: orderId,
      lastOrderNumber: order.number,
      // Покупець написав — +1 непрочитане; відповіли з адмінки — усе прочитано
      ...(from === 'customer' ? { unread: FieldValue.increment(1) } : from === 'seller' ? { unread: 0 } : {}),
    },
    { merge: true },
  )
}

/** HTML-текст для Telegram → звичайний текст для журналу в адмінці */
export const plain = (html: string) =>
  html.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

/**
 * Повідомлення покупцю (і запис у листування). Покупець не підписаний чи заблокував бота — повертає false.
 * from: 'bot' — автоматичне (реквізити, ТТН…), 'seller' — написане продавцем в адмінці.
 */
export async function toCustomer(orderId: string, order: TgOrder, text: string, keyboard?: Keyboard, from: ChatFrom = 'bot'): Promise<boolean> {
  const chatId = order.telegram?.chatId
  if (!chatId) return false
  try {
    await send(chatId, text, keyboard)
  } catch (e) {
    logger.warn('Telegram: customer message failed', { orderId, error: e instanceof Error ? e.message : String(e) })
    return false
  }
  await logMessage(orderId, order, from, plain(text), [], keyboard?.flat().map((b) => b.text) ?? [])
  return true
}

/** Фото покупцю: одне — з підписом, кілька — альбомом з підписом під першим */
export async function sendPhotos(chatId: number, urls: string[], caption: string) {
  if (urls.length === 1) {
    await tg('sendPhoto', { chat_id: chatId, photo: urls[0], caption, parse_mode: 'HTML' })
    return
  }
  // В альбомі до 10 фото
  for (let i = 0; i < urls.length; i += 10) {
    const media = urls.slice(i, i + 10).map((url, j) => ({
      type: 'photo',
      media: url,
      ...(i === 0 && j === 0 && caption ? { caption, parse_mode: 'HTML' } : {}),
    }))
    await tg('sendMediaGroup', { chat_id: chatId, media })
  }
}

/** Фото з Telegram → у сховище orders/<id>/chat/, щоб показати в адмінці. Повертає адресу з ключем доступу */
export const saveTelegramPhoto = (orderId: string, fileId: string) => saveTelegramFile(orderId, fileId, 'photo')

/** Голосове, відео, «кружечок», аудіо, файл — як їх показує адмінка (Замовлення → Чати) */
export interface Attachment {
  kind: 'voice' | 'audio' | 'video' | 'video_note' | 'document'
  url: string
  name?: string
}

export const ATTACHMENT_LABEL: Record<Attachment['kind'], string> = {
  voice: '🎤 Голосове',
  audio: '🎵 Аудіо',
  video: '🎬 Відео',
  video_note: '🎬 Відео-кружечок',
  document: '📎 Файл',
}

// ── Безпечні файли ──
// Приймаємо лише фото, відео, голосові, аудіо й PDF — і перевіряємо сам вміст (перші байти), а не назву чи тип,
// які надіслав покупець: «фото.jpg», що насправді програма чи сторінка зі скриптом, не збережеться.
// Тип у сховищі ставимо свій (ніколи не text/html), а документи віддаються як завантаження, не відкриваються на сторінці.

export type FileCategory = 'image' | 'audio' | 'video' | 'pdf'
interface Sniffed {
  category: FileCategory
  type: string
  ext: string
}

/** Що це за файл насправді — за першими байтами. Невідоме — null */
export function sniffFile(b: Buffer): Sniffed | null {
  const ascii = (from: number, to: number) => b.subarray(from, to).toString('latin1')
  if (b.length < 12) return null
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { category: 'image', type: 'image/jpeg', ext: 'jpg' }
  if (ascii(0, 8) === '\x89PNG\r\n\x1a\n') return { category: 'image', type: 'image/png', ext: 'png' }
  if (ascii(0, 4) === 'RIFF' && ascii(8, 12) === 'WEBP') return { category: 'image', type: 'image/webp', ext: 'webp' }
  if (ascii(0, 5) === '%PDF-') return { category: 'pdf', type: 'application/pdf', ext: 'pdf' }
  if (ascii(0, 4) === 'OggS') return { category: 'audio', type: 'audio/ogg', ext: 'ogg' }
  if (ascii(0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) return { category: 'audio', type: 'audio/mpeg', ext: 'mp3' }
  if (ascii(4, 8) === 'ftyp') {
    const brand = ascii(8, 12)
    if (/^(heic|heix|heim|heis|mif1|msf1|heif)$/.test(brand)) return { category: 'image', type: 'image/heic', ext: 'heic' }
    if (/^M4A /.test(brand)) return { category: 'audio', type: 'audio/mp4', ext: 'm4a' }
    if (brand === 'qt  ') return { category: 'video', type: 'video/quicktime', ext: 'mov' }
    return { category: 'video', type: 'video/mp4', ext: 'mp4' }
  }
  return null
}

/** Що Telegram надіслав → які файли тут дозволені */
const ALLOWED: Record<'photo' | Attachment['kind'], FileCategory[]> = {
  photo: ['image'],
  voice: ['audio'],
  audio: ['audio'],
  video: ['video'],
  video_note: ['video'],
  document: ['image', 'pdf', 'audio', 'video'],
}

/** Найбільший файл, який бот може взяти з Telegram */
export const MAX_FILE = 20 * 1024 * 1024

/**
 * Файл з Telegram → у сховище orders/<id>/chat/, лише якщо це справді дозволений файл (sniffFile).
 * Повертає адресу з ключем доступу; не той файл чи не вдалось — null.
 */
export async function saveTelegramFile(orderId: string, fileId: string, kind: 'photo' | Attachment['kind']): Promise<string | null> {
  try {
    const file = await tg<{ file_path: string; file_size?: number }>('getFile', { file_id: fileId })
    if ((file.file_size ?? 0) > MAX_FILE) return null
    const res = await fetch(`https://api.telegram.org/file/bot${telegramBotToken.value()}/${file.file_path}`)
    if (!res.ok) return null
    const bytes = Buffer.from(await res.arrayBuffer())
    const real = sniffFile(bytes)
    if (!real || !ALLOWED[kind].includes(real.category)) {
      logger.warn('Telegram file rejected', { orderId, kind, detected: real?.type ?? 'unknown' })
      return null
    }
    const bucket = getStorage().bucket()
    const path = `orders/${orderId}/chat/${randomUUID()}.${real.ext}`
    const token = randomUUID()
    await bucket.file(path).save(bytes, {
      contentType: real.type,
      metadata: {
        ...(real.category === 'pdf' ? { contentDisposition: `attachment; filename="file.${real.ext}"` } : {}),
        metadata: { firebaseStorageDownloadTokens: token },
      },
    })
    return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`
  } catch (e) {
    logger.warn('Telegram file save failed', { orderId, error: e instanceof Error ? e.message : String(e) })
    return null
  }
}

// ───────────────────────── Повідомлення продавцю про замовлення ─────────────────────────

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
}

export function formatUah(kopecks: number): string {
  return `${(kopecks / 100).toLocaleString('uk-UA')} грн`
}

const STATUS_LABEL: Record<Order['status'], string> = {
  new: '🆕 Нове',
  confirmed: '✅ Підтверджене',
  shipped: '🚚 Відправлене',
  done: '🎉 Виконане',
  cancelled: '❌ Скасоване',
}

export const trackingUrl = (ttn: string) => `https://novaposhta.ua/tracking/${ttn}/`

/** Повідомлення продавцю про замовлення — з усією інформацією; бот оновлює його на кожну зміну */
export function formatOrderMessage(order: TgOrder): string {
  const d = order.delivery
  const subscribed = !!order.telegram?.chatId
  const lines = [
    `🌵 <b>Замовлення ${escapeHtml(order.number)}</b> · ${STATUS_LABEL[order.status]}`,
    '',
    ...order.items.filter((i) => i.qty > 0).map((i) => `• ${escapeHtml(itemLabel(i))} × ${i.qty} — ${formatUah(i.price * i.qty)}${i.promo && i.basePrice && i.basePrice > i.price ? ` (${i.promo === 'bundle' ? 'набір' : 'знижка'}, було ${formatUah(i.basePrice * i.qty)})` : ''}`),
    '',
    ...(order.freeShipping ? ['🚚 Доставка безкоштовна для покупця — оплачуєте ви'] : []),
    ...(order.bonusUsed > 0 ? [`Сума: ${formatUah(order.subtotal)}`, `Бонусами списано: −${formatUah(order.bonusUsed)}`] : []),
    ...(order.adjustment ? [`${order.adjustment < 0 ? 'Знижка' : 'Доплата'}: ${formatUah(order.adjustment)}${order.adjustmentNote ? ` (${escapeHtml(order.adjustmentNote)})` : ''}`] : []),
    `<b>До сплати: ${formatUah(order.total)}</b> · ${order.payment.paid ? '💰 оплачено' : order.paymentClaimed ? '💳 покупець каже, що оплатив' : '⏳ не оплачено'}`,
    order.userId
      ? `🎁 Бонуси: ${order.bonusEarned > 0 ? `+${formatUah(order.bonusEarned)} після «Виконане»` : 'не нараховуються'}${order.bonusCredited ? ' (нараховано ✅)' : ''}`
      : '🎁 Гість — бонусів немає',
    '',
    `👤 ${escapeHtml(d.fullName)}${order.level ? ` · 🏅 ${escapeHtml(order.level.name)} −${order.level.percent}%` : ''}`,
    `📞 ${escapeHtml(d.phone)}`,
    `✉️ ${escapeHtml(order.email)}`,
    `📦 ${escapeHtml(d.city)}, ${escapeHtml(d.warehouse || 'відділення не вказано')}`,
  ]
  if (d.comment) lines.push(`💬 ${escapeHtml(d.comment)}`)
  if (order.ttn) lines.push(`🧾 ТТН: <code>${escapeHtml(order.ttn)}</code>`)
  lines.push(
    '',
    subscribed ? '📲 Покупець стежить у Telegram' : '📵 Покупець ще не в Telegram — посилання для нього є в адмінці',
  )
  return lines.join('\n')
}

/** Оновити повідомлення продавця про замовлення (статус, оплата, ТТН) */
export async function refreshSeller(orderId: string, order: TgOrder) {
  const msgId = order.telegram?.sellerMsgId
  if (!msgId) return
  await quietly(
    tg('editMessageText', {
      chat_id: sellerChat(),
      message_id: msgId,
      text: formatOrderMessage(order),
      parse_mode: 'HTML',
      link_preview_options: { is_disabled: true },
      reply_markup: { inline_keyboard: sellerKeyboard(orderId, order, (await getFlow()).sellerOff) },
    }),
  )
}

/** Нове повідомлення продавцю про замовлення (з кнопками); надалі бот оновлює саме його */
export async function postSellerOrder(orderId: string, order: TgOrder) {
  const sent = await send(sellerChat(), formatOrderMessage(order), sellerKeyboard(orderId, order, (await getFlow()).sellerOff))
  await remember(sent.message_id, orderId)
  await getFirestore().collection('orders').doc(orderId).update({ 'telegram.sellerMsgId': sent.message_id })
  return sent
}

export async function getRequisites(): Promise<string> {
  const snap = await getFirestore().collection('tgSettings').doc('main').get()
  return ((snap.data()?.requisites as string | undefined) ?? '').trim()
}

/** Номер ТТН Нової Пошти: 14 цифр (пробіли між групами можна) */
export function parseTtn(text: string): string | null {
  const digits = text.replace(/[\s-]/g, '')
  return /^\d{14}$/.test(digits) ? digits : null
}

// ───────────────────────── Шлях покупця (tgSettings/flow) ─────────────────────────

export async function getFlow(): Promise<BotFlow> {
  return parseFlow((await getFirestore().collection('tgSettings').doc('flow').get()).data())
}

/** Текст власниці → HTML для Telegram; values — уже екрановані */
export const flowHtml = (text: string, values: Partial<Record<FlowVar, string>>) => fillText(text, values, escapeHtml, (s) => `<b>${s}</b>`)

/** Дані замовлення для {номер}, {сума}… */
export function orderVars(order: TgOrder): Partial<Record<FlowVar, string>> {
  return {
    // «Прізвище Ім'я По батькові» чи «Ім'я Прізвище» не розрізнити — тож ім'я повністю, як у замовленні
    імя: escapeHtml(order.delivery.fullName),
    номер: escapeHtml(order.number),
    сума: formatUah(order.total),
    товари: order.items.filter((i) => i.qty > 0).map((i) => `• ${escapeHtml(itemLabel(i))} × ${i.qty}`).join('\n'),
    доставка: order.freeShipping ? 'Доставка безкоштовна 🚚' : '',
    ттн: order.ttn ? `<code>${escapeHtml(order.ttn)}</code>` : '',
    бонуси: order.userId && order.bonusEarned > 0 ? formatUah(order.bonusEarned) : '',
  }
}

/**
 * Повідомлення етапу з кнопками — як його налаштовано в «Шляху покупця». Вимкнене — null.
 * stars — перед кнопками ряд оцінок (прохання про відгук).
 */
export async function flowMessage(
  id: FlowMessageId,
  orderId: string,
  order: TgOrder,
  extra: Partial<Record<FlowVar, string>> = {},
): Promise<{ text: string; keyboard?: Keyboard } | null> {
  const m = (await getFlow()).messages[id]
  if (!m.on) return null
  const keyboard: Keyboard = []
  if (id === 'review') keyboard.push([1, 2, 3, 4, 5].map((r) => ({ text: `${r}⭐`, callback_data: `c:r${r}:${orderId}` })))
  for (const { id: b } of flowDef(id).buttons ?? []) {
    const { on, label: text } = m.buttons[b]
    if (!on) continue
    // Посиланням з Telegram застосунок Нової Пошти не відкривається (вбудований браузер) — тож номер копіюється кнопкою
    if (b === 'copy') keyboard.push([{ text, copy_text: { text: order.ttn ?? '' } }])
    else if (b === 'track') keyboard.push([{ text, url: trackingUrl(order.ttn ?? '') }])
    else keyboard.push([{ text, callback_data: `c:${b}:${orderId}` }])
  }
  for (const b of m.own) keyboard.push([b.kind === 'link' ? { text: b.label, url: b.value } : { text: b.label, callback_data: `c:x${b.id}:${orderId}` }])
  return { text: flowHtml(m.text, { ...orderVars(order), ...extra }), ...(keyboard.length ? { keyboard } : {}) }
}

/** Повідомлення етапу покупцю (і в листування); вимкнене чи покупець не в Telegram — false */
export async function sendFlow(id: FlowMessageId, orderId: string, order: TgOrder, extra?: Partial<Record<FlowVar, string>>): Promise<boolean> {
  const m = await flowMessage(id, orderId, order, extra)
  return !!m && toCustomer(orderId, order, m.text, m.keyboard)
}

/**
 * Повідомлення продавця покупцю — спільне для адмінки (orderChat) і бота (режими «Фото на підтвердження» / «Написати»).
 * photos — що надіслати в Telegram (адреси або file_id), logPhotos — адреси для листування в адмінці.
 * askConfirm — під ним кнопки «Так, підтверджую» / «Маю питання». Помилку Telegram кидає далі.
 */
export async function deliverToCustomer(
  orderId: string,
  order: TgOrder,
  { text, photos = [], logPhotos = photos, askConfirm = false }: { text: string; photos?: string[]; logPhotos?: string[]; askConfirm?: boolean },
) {
  const chatId = order.telegram?.chatId
  if (!chatId) throw new Error('not-subscribed')
  // Просимо підтвердити: з фото і без них — різні тексти
  const confirm = askConfirm ? await flowMessage(photos.length ? 'askPhoto' : 'askNoPhoto', orderId, order) : null
  if (photos.length) {
    // Підпис під фото (до 1024 символів); довший текст — окремим повідомленням
    const caption = text.length <= 1000 ? text : ''
    await sendPhotos(chatId, photos, escapeHtml(caption))
    if (!caption && text) await send(chatId, escapeHtml(text))
  } else if (text && !confirm) {
    await send(chatId, escapeHtml(text))
  }
  if (confirm) {
    // Без фото текст іде разом із питанням — одним повідомленням
    const body = !photos.length && text ? `${escapeHtml(text)}\n\n${confirm.text}` : confirm.text
    await send(chatId, body, confirm.keyboard)
  }
  if (text || logPhotos.length) await logMessage(orderId, order, 'seller', text, logPhotos)
  if (confirm) await logMessage(orderId, order, 'bot', plain(confirm.text), [], confirm.keyboard?.flat().map((b) => b.text) ?? [])
}
