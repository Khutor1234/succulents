import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { onRequest } from 'firebase-functions/https'
import { customerWelcome } from './onOrderTelegram.js'
import {
  configured,
  escapeHtml,
  logMessage,
  notifySeller,
  parseTtn,
  quietly,
  saveTelegramPhoto,
  send,
  sellerChat,
  tg,
  TELEGRAM_SECRETS,
  webhookSecret,
  type OrderTelegram,
  type TgOrder,
} from './telegram.js'

/**
 * Вебхук бота: сюди Telegram надсилає все, що пишуть боту, і натискання кнопок.
 * Адреса: https://europe-central2-<проєкт>.cloudfunctions.net/telegramBot
 * GET ?setup=1 — сказати Telegram, куди слати (робиться один раз після деплою; безпечно повторювати).
 *
 * Покупець:
 * - /start <ключ> — підписка на замовлення (кнопка на сайті після оформлення);
 * - кнопки «Так, підтверджую» / «Маю питання» / «Я оплатив(ла)»;
 * - будь-яке повідомлення (текст, фото) — у листування замовлення (адмінка) і сповіщення продавцю.
 * Продавець (TELEGRAM_CHAT_ID) керує всім в адмінці; тут лише:
 * - /rekvizyty <текст> — реквізити для оплати (так само, як в адмінці);
 * - відповідь (Reply) на сповіщення: 14 цифр — ТТН, інше — покупцю (запасний шлях, основний — адмінка).
 */

interface TgUser {
  id: number
  first_name?: string
  username?: string
}
interface TgPhotoSize {
  file_id: string
  width: number
}
interface TgMessage {
  message_id: number
  chat: { id: number; type: string }
  from?: TgUser
  text?: string
  caption?: string
  photo?: TgPhotoSize[]
  reply_to_message?: TgMessage
}
interface TgUpdate {
  message?: TgMessage
  callback_query?: { id: string; from: TgUser; message?: TgMessage; data?: string }
}

const db = () => getFirestore()
const orders = () => db().collection('orders')

export const telegramBot = onRequest({ secrets: TELEGRAM_SECRETS, invoker: 'public' }, async (req, res) => {
  if (!configured()) {
    res.status(503).send('not configured')
    return
  }
  if (req.method === 'GET' && req.query.setup === '1') {
    const url = `https://europe-central2-${process.env.GCLOUD_PROJECT}.cloudfunctions.net/telegramBot`
    await tg('setWebhook', { url, secret_token: webhookSecret(), allowed_updates: ['message', 'callback_query'] })
    await tg('setMyCommands', { commands: [{ command: 'start', description: 'Почати' }] })
    res.send('ok')
    return
  }
  if (req.method !== 'POST' || req.get('X-Telegram-Bot-Api-Secret-Token') !== webhookSecret()) {
    res.status(403).send('forbidden')
    return
  }
  const update = req.body as TgUpdate
  try {
    if (update.callback_query) await onCallback(update.callback_query)
    else if (update.message) await onMessage(update.message)
  } catch (e) {
    // Відповідаємо 200 усе одно: інакше Telegram повторюватиме те саме оновлення
    logger.error('telegramBot failed', { error: e instanceof Error ? { message: e.message, stack: e.stack } : String(e) })
  }
  res.send('ok')
})

async function loadOrder(orderId: string) {
  const snap = await orders().doc(orderId).get()
  return snap.exists ? (snap.data() as TgOrder) : null
}

/** Найбільше фото з повідомлення → у сховище; адреса для листування */
async function photosOf(msg: TgMessage, orderId: string): Promise<string[]> {
  if (!msg.photo?.length) return []
  const biggest = msg.photo.reduce((a, b) => (b.width > a.width ? b : a))
  const url = await saveTelegramPhoto(orderId, biggest.file_id)
  return url ? [url] : []
}

// ───────────────────────── Повідомлення ─────────────────────────

async function onMessage(msg: TgMessage) {
  if (msg.chat.type !== 'private') return
  if (msg.chat.id === sellerChat()) return onSellerMessage(msg)
  return onCustomerMessage(msg)
}

const SELLER_HELP = [
  '🌵 Сюди приходять сповіщення: нові замовлення, повідомлення покупців, «я оплатив(ла)».',
  'Під кожним — кнопка «📋 Відкрити в адмінці»: там листування з покупцем, фото на підтвердження, ТТН і оплата.',
  '',
  'Реквізити для оплати теж задаються в адмінці («Замовлення» → «Реквізити для оплати»).',
].join('\n')

async function onSellerMessage(msg: TgMessage) {
  const text = (msg.text ?? msg.caption ?? '').trim()
  const seller = sellerChat()

  const cmd = /^\/(rekvizyty|requisites|реквізити)(@\w+)?\s*([\s\S]*)$/i.exec(text)
  if (cmd) {
    const value = cmd[3].trim()
    const ref = db().collection('tgSettings').doc('main')
    if (!value) {
      const current = ((await ref.get()).data()?.requisites as string | undefined) ?? ''
      await send(seller, current ? `Нинішні реквізити:\n\n${escapeHtml(current)}` : 'Реквізити ще не задані — впишіть їх в адмінці («Замовлення» → «Реквізити для оплати»).')
      return
    }
    await ref.set({ requisites: value, updatedAt: FieldValue.serverTimestamp() }, { merge: true })
    await send(seller, `✅ Реквізити збережено:\n\n${escapeHtml(value)}`)
    return
  }

  // Запасний шлях: відповідь (Reply) на сповіщення про замовлення
  const reply = msg.reply_to_message
  const orderId = reply ? ((await db().collection('tgMessages').doc(String(reply.message_id)).get()).data()?.orderId as string | undefined) : undefined
  const order = orderId ? await loadOrder(orderId) : null
  if (!orderId || !order) {
    await send(seller, SELLER_HELP)
    return
  }

  const ttn = msg.text ? parseTtn(msg.text) : null
  if (ttn) {
    await orders().doc(orderId).update({
      ttn,
      ...(order.status === 'new' || order.status === 'confirmed' ? { status: 'shipped' } : {}),
      updatedAt: FieldValue.serverTimestamp(),
    })
    await send(seller, `🧾 ТТН ${ttn} записано до ${order.number}.`, undefined, msg.message_id)
    return
  }

  const chatId = order.telegram?.chatId
  if (!chatId) {
    await send(seller, `📵 Покупець ${order.number} ще не в Telegram — посилання для нього є в адмінці.`, undefined, msg.message_id)
    return
  }
  try {
    await tg('copyMessage', { chat_id: chatId, from_chat_id: seller, message_id: msg.message_id })
    await logMessage(orderId, 'seller', text, await photosOf(msg, orderId))
  } catch (e) {
    await send(seller, `Не вдалось надіслати покупцю ${order.number} (можливо, він заблокував бота). Телефон: ${escapeHtml(order.delivery.phone)}`, undefined, msg.message_id)
    logger.warn('Telegram relay to customer failed', { orderId, error: e instanceof Error ? e.message : String(e) })
  }
}

async function onCustomerMessage(msg: TgMessage) {
  const chatId = msg.chat.id
  const text = (msg.text ?? '').trim()
  const start = /^\/start(?:\s+([A-Za-z0-9_-]{8,64}))?$/.exec(text)
  if (start) {
    const key = start[1]
    const found = key ? (await orders().where('telegram.key', '==', key).limit(1).get()).docs[0] : undefined
    if (!found) {
      await send(chatId, '🌵 Вітаю! Тут приходять оновлення про замовлення в магазині «сукуленти.». Після оформлення замовлення на сайті натисніть «Стежити за замовленням».')
      return
    }
    const order = found.data() as TgOrder
    const linkedTo = order.telegram?.chatId
    if (linkedTo && linkedTo !== chatId) {
      await send(chatId, 'За цим замовленням уже стежить інший акаунт Telegram.')
      return
    }
    const telegram: OrderTelegram = { ...(order.telegram as OrderTelegram), chatId }
    await found.ref.update({ telegram })
    await db().collection('telegramChats').doc(String(chatId)).set({ orderId: found.id, at: FieldValue.serverTimestamp() })
    if (order.userId) {
      await db().collection('telegramLinks').doc(order.userId).set({ chatId, username: msg.from?.username ?? null, at: FieldValue.serverTimestamp() })
    }
    if (!linkedTo) await customerWelcome(found.id, { ...order, telegram })
    else await send(chatId, `Ви вже стежите за замовленням ${order.number} 👍`)
    return
  }

  // Будь-яке інше повідомлення покупця → у листування замовлення + сповіщення продавцю
  const chat = await db().collection('telegramChats').doc(String(chatId)).get()
  const orderId = chat.data()?.orderId as string | undefined
  const order = orderId ? await loadOrder(orderId) : null
  if (!orderId || !order) {
    await send(chatId, 'Щоб я знав, про яке замовлення мова, натисніть «Стежити за замовленням» на сайті після оформлення.')
    return
  }
  const body = (msg.text ?? msg.caption ?? '').trim()
  const photos = await photosOf(msg, orderId)
  await logMessage(orderId, 'customer', body, photos)
  const preview = body ? `\n\n«${escapeHtml(body.length > 500 ? body.slice(0, 500) + '…' : body)}»` : ''
  await notifySeller(orderId, order, `💬 <b>${order.number}</b> · ${escapeHtml(order.delivery.fullName)} пише${photos.length ? ' (📷 фото)' : ''}:${preview}`)
}

// ───────────────────────── Кнопки ─────────────────────────

async function onCallback(cb: NonNullable<TgUpdate['callback_query']>) {
  const [who, action, orderId] = (cb.data ?? '').split(':')
  const answer = (text?: string) => quietly(tg('answerCallbackQuery', { callback_query_id: cb.id, ...(text ? { text } : {}) }))
  const order = orderId ? await loadOrder(orderId) : null
  if (!order) return answer('Замовлення не знайдено')
  const chatId = cb.message?.chat.id

  // Кнопки зі старих сповіщень продавцю — тепер усе в адмінці
  if (who === 's') return answer('Тепер це робиться в адмінці — кнопка «Відкрити в адмінці»')
  if (who !== 'c' || !chatId || chatId !== order.telegram?.chatId) return answer()

  const ref = orders().doc(orderId)
  // Кнопки під цим повідомленням більше не потрібні
  if (cb.message) await quietly(tg('editMessageReplyMarkup', { chat_id: chatId, message_id: cb.message.message_id, reply_markup: { inline_keyboard: [] } }))
  switch (action) {
    case 'ok':
      await logMessage(orderId, 'customer', '✅ Так, підтверджую')
      if (order.status === 'new') await ref.update({ status: 'confirmed', updatedAt: FieldValue.serverTimestamp() })
      await notifySeller(orderId, order, `✅ Покупець підтвердив замовлення ${order.number}.${order.payment.paid ? '' : ' Реквізити йому надіслано.'}`)
      return answer('Дякуємо! Замовлення підтверджене')
    case 'q':
      await logMessage(orderId, 'customer', '💬 Маю питання')
      await send(chatId, 'Напишіть ваше питання сюди — я відповім якнайшвидше.')
      await notifySeller(orderId, order, `💬 Покупець ${order.number} має питання щодо фото — зараз напише.`)
      return answer()
    case 'paid':
      await logMessage(orderId, 'customer', '✅ Я оплатив(ла)')
      await ref.update({ paymentClaimed: true, updatedAt: FieldValue.serverTimestamp() })
      await send(chatId, 'Дякуємо! Перевірю оплату й напишу, щойно вона надійде. Якщо маєте квитанцію — можете надіслати її фото сюди.')
      await notifySeller(orderId, order, `💳 Покупець ${order.number} каже, що оплатив ${order.total / 100} грн. Перевірте надходження й поставте «Оплату отримано» в адмінці.`)
      return answer()
    default:
      return answer()
  }
}
