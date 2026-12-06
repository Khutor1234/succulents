import { createHash } from 'node:crypto'
import { getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { defineSecret } from 'firebase-functions/params'
import type { Order } from './schema.js'

/**
 * Telegram-бот магазину (@succulent_vibes_bot): спільне для сповіщень (notifications.ts),
 * реакцій на зміни замовлення (onOrderTelegram.ts) і прийому повідомлень (telegramBot.ts).
 *
 * Хто є хто:
 * - продавець — чат TELEGRAM_CHAT_ID: отримує замовлення з кнопками, відповідає (Reply) — бот пересилає покупцю;
 * - покупець — той, хто натиснув «Стежити за замовленням у Telegram» на сайті (t.me/бот?start=<order.telegram.key>).
 *
 * Службові колекції (лише для функцій, у Rules закриті):
 * - tgMessages/{id повідомлення в чаті продавця} → { orderId } — щоб відповідь продавця знала, до якого замовлення;
 * - telegramChats/{chatId покупця} → { orderId } — останнє замовлення, до якого прив'язаний чат (куди йдуть його питання);
 * - telegramLinks/{uid} → { chatId } — наступні замовлення того ж акаунта прив'язуються самі;
 * - tgSettings/main → { requisites } — реквізити для оплати (задаються командою /rekvizyty у боті).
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
  /** Повідомлення про замовлення в чаті продавця — його бот оновлює (статус, кнопки) */
  sellerMsgId?: number
}

export type TgOrder = Order & { telegram?: OrderTelegram; ttn?: string }

/** «-» — заглушка секретів, поки бота немає (перший деплой) */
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

/** Повідомлення продавцю, прив'язане до замовлення: на нього можна відповісти (Reply) — і відповідь піде покупцю */
export async function sendSeller(orderId: string, text: string, keyboard?: Keyboard, replyTo?: number): Promise<number> {
  const sent = await send(sellerChat(), text, keyboard, replyTo)
  await remember(sent.message_id, orderId)
  return sent.message_id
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

/** Повідомлення продавцю про замовлення — з усією інформацією; бот оновлює його на кожну зміну (статус, оплата, ТТН, підписка) */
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
    `<b>До сплати: ${formatUah(order.total)}</b> · ${order.payment.paid ? '💰 оплачено' : '⏳ не оплачено'}`,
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
    subscribed
      ? '📲 Покупець <b>підписаний</b> на бота — відповідайте (Reply) на це повідомлення: текст, фото, ТТН підуть йому'
      : '📵 Покупець <b>ще не підписаний</b> на бота — оновлення йому не приходять, пишіть на телефон',
  )
  return lines.join('\n')
}

/** Кнопки під замовленням у продавця — лише ті, що мають сенс на цьому кроці */
export function sellerKeyboard(orderId: string, order: TgOrder): Keyboard {
  const b = (text: string, action: string): Button => ({ text, callback_data: `s:${action}:${orderId}` })
  const cancel = b('❌ Скасувати', 'cancel')
  switch (order.status) {
    case 'new':
      return [[b('📸 Фото й попросити підтвердити', 'ask')], [b('✅ Підтвердити й надіслати реквізити', 'confirm')], [cancel]]
    case 'confirmed':
      return order.payment.paid
        ? [[b(order.delivery.taxi ? '🚕 Відправлено таксі' : '🚚 Відправлено (без ТТН)', 'ship')], [cancel]]
        : [[b('💰 Оплату отримано', 'paid')], [b('💳 Ще раз надіслати реквізити', 'requisites')], [cancel]]
    case 'shipped':
      return [[b('🎉 Виконано', 'done')]]
    default:
      return []
  }
}

/** Оновити повідомлення продавця про замовлення (текст і кнопки) */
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
      reply_markup: { inline_keyboard: sellerKeyboard(orderId, order) },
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
