import { createHash, randomUUID } from 'node:crypto'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'
import { logger } from 'firebase-functions'
import { defineSecret } from 'firebase-functions/params'
import type { Order } from './schema.js'

/**
 * Telegram-бот магазину (@succulent_vibes_bot).
 *
 * Хто що бачить:
 * - покупець — чат з ботом: підписується кнопкою «Стежити за замовленням» на сайті (t.me/бот?start=<order.telegram.key>),
 *   отримує фото на підтвердження, реквізити, ТТН, бонуси; пише питання;
 * - продавець — керує всім в адмінці (картка замовлення: листування, фото, ТТН, оплата);
 *   у Telegram (чат TELEGRAM_CHAT_ID) отримує лише сповіщення з кнопкою «Відкрити в адмінці».
 *
 * Листування кожного замовлення — orders/{id}/messages ({ from: customer | seller | bot, text, photos, at }), його показує адмінка.
 *
 * Службові колекції (лише для функцій, у Rules закриті):
 * - tgMessages/{id повідомлення в чаті продавця} → { orderId } — відповідь (Reply) продавця в Telegram теж іде покупцю;
 * - telegramChats/{chatId покупця} → { orderId } — останнє замовлення, до якого прив'язаний чат (куди йдуть його питання);
 * - telegramLinks/{uid} → { chatId } — наступні замовлення того ж акаунта прив'язуються самі;
 * - tgSettings/main → { requisites } — реквізити для оплати (адмінка → «Замовлення», або /rekvizyty у боті).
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

export type Button = { text: string; callback_data?: string; url?: string }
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

/** Сповіщення продавцю про замовлення — з кнопкою «Відкрити в адмінці», відповіддю на повідомлення замовлення */
export async function notifySeller(orderId: string, order: TgOrder, text: string): Promise<void> {
  await quietly(
    (async () => {
      const sent = await send(sellerChat(), text, adminButton(orderId), order.telegram?.sellerMsgId)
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

// ───────────────────────── Листування (orders/{id}/messages) ─────────────────────────

export type ChatFrom = 'customer' | 'seller' | 'bot'

export async function logMessage(orderId: string, from: ChatFrom, text: string, photos: string[] = []) {
  await getFirestore()
    .collection('orders')
    .doc(orderId)
    .collection('messages')
    .add({ from, text, photos, at: FieldValue.serverTimestamp() })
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
  await logMessage(orderId, from, plain(text))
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

/** Фото з Telegram (від покупця) → у сховище orders/<id>/chat/, щоб показати в адмінці. Повертає адресу з ключем доступу */
export async function saveTelegramPhoto(orderId: string, fileId: string): Promise<string | null> {
  try {
    const file = await tg<{ file_path: string }>('getFile', { file_id: fileId })
    const res = await fetch(`https://api.telegram.org/file/bot${telegramBotToken.value()}/${file.file_path}`)
    if (!res.ok) return null
    const bytes = Buffer.from(await res.arrayBuffer())
    const bucket = getStorage().bucket()
    const path = `orders/${orderId}/chat/${randomUUID()}.jpg`
    const token = randomUUID()
    await bucket.file(path).save(bytes, { contentType: 'image/jpeg', metadata: { metadata: { firebaseStorageDownloadTokens: token } } })
    return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`
  } catch (e) {
    logger.warn('Telegram photo save failed', { orderId, error: e instanceof Error ? e.message : String(e) })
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

export const trackingUrl = (ttn: string) => `https://novaposhta.ua/tracking/?cargo_number=${ttn}`

/** Повідомлення продавцю про замовлення — з усією інформацією; бот оновлює його на кожну зміну */
export function formatOrderMessage(order: TgOrder): string {
  const d = order.delivery
  const subscribed = !!order.telegram?.chatId
  const lines = [
    `🌵 <b>Замовлення ${escapeHtml(order.number)}</b> · ${STATUS_LABEL[order.status]}`,
    '',
    ...order.items.filter((i) => i.qty > 0).map((i) => `• ${escapeHtml(i.name.uk)} × ${i.qty} — ${formatUah(i.price * i.qty)}`),
    '',
    ...(order.bonusUsed > 0 ? [`Сума: ${formatUah(order.subtotal)}`, `Бонусами списано: −${formatUah(order.bonusUsed)}`] : []),
    ...(order.adjustment ? [`${order.adjustment < 0 ? 'Знижка' : 'Доплата'}: ${formatUah(order.adjustment)}${order.adjustmentNote ? ` (${escapeHtml(order.adjustmentNote)})` : ''}`] : []),
    `<b>До сплати: ${formatUah(order.total)}</b> · ${order.payment.paid ? '💰 оплачено' : order.paymentClaimed ? '💳 покупець каже, що оплатив' : '⏳ не оплачено'}`,
    order.userId
      ? `🎁 Бонуси: ${order.bonusEarned > 0 ? `+${formatUah(order.bonusEarned)} після «Виконане»` : 'не нараховуються'}${order.bonusCredited ? ' (нараховано ✅)' : ''}`
      : '🎁 Гість — бонусів немає',
    '',
    `👤 ${escapeHtml(d.fullName)}`,
    `📞 ${escapeHtml(d.phone)}`,
    `✉️ ${escapeHtml(order.email)}`,
    d.taxi ? `🚕 Таксі: ${escapeHtml(d.city)} — спитати адресу` : `📦 ${escapeHtml(d.city)}, ${escapeHtml(d.warehouse)}`,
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
      reply_markup: { inline_keyboard: adminButton(orderId) },
    }),
  )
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

/** Кнопки покупцю під фото на підтвердження */
export const confirmButtons = (orderId: string): Keyboard => [
  [{ text: '✅ Так, підтверджую', callback_data: `c:ok:${orderId}` }],
  [{ text: '💬 Маю питання', callback_data: `c:q:${orderId}` }],
]
