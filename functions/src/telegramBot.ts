import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { onRequest } from 'firebase-functions/https'
import { customerWelcome, sendRequisites } from './onOrderTelegram.js'
import {
  configured,
  escapeHtml,
  parseTtn,
  quietly,
  remember,
  send,
  sendSeller,
  sellerChat,
  sellerKeyboard,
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
 * Продавець (TELEGRAM_CHAT_ID):
 * - кнопки під замовленням: попросити підтвердити, підтвердити й надіслати реквізити, оплату отримано, відправлено, виконано, скасувати;
 * - відповідь (Reply) на повідомлення замовлення: 14 цифр — це ТТН (замовлення стає «Відправлене»), інше (текст, фото, альбом) — пересилаємо покупцю;
 * - /rekvizyty <текст> — реквізити для оплати; /rekvizyty без тексту — показати нинішні.
 * Покупець:
 * - /start <ключ> — підписка на замовлення (кнопка на сайті після оформлення);
 * - кнопки «Так, підтверджую» / «Маю питання» / «Я оплатив(ла)»;
 * - будь-яке повідомлення — пересилаємо продавцю з номером замовлення.
 */

interface TgUser {
  id: number
  first_name?: string
  username?: string
}
interface TgMessage {
  message_id: number
  chat: { id: number; type: string }
  from?: TgUser
  text?: string
  caption?: string
  photo?: unknown[]
  reply_to_message?: TgMessage
}
interface TgUpdate {
  message?: TgMessage
  callback_query?: { id: string; from: TgUser; message?: TgMessage; data?: string }
}

const db = () => getFirestore()
const settings = () => db().collection('tgSettings').doc('main')

/** Замовлення, для якого продавець зараз шле фото (після «Фото й попросити підтвердити»); забуваємо через 3 години */
async function photosFor(): Promise<string | null> {
  const v = (await settings().get()).data()?.photosFor as { orderId: string; at: number } | undefined
  return v && Date.now() - v.at < 3 * 3600_000 ? v.orderId : null
}
const orders = () => db().collection('orders')

export const telegramBot = onRequest({ secrets: TELEGRAM_SECRETS, invoker: 'public' }, async (req, res) => {
  if (!configured()) {
    res.status(503).send('not configured')
    return
  }
  if (req.method === 'GET' && req.query.setup === '1') {
    const url = `https://europe-central2-${process.env.GCLOUD_PROJECT}.cloudfunctions.net/telegramBot`
    await tg('setWebhook', { url, secret_token: webhookSecret(), allowed_updates: ['message', 'callback_query'] })
    await tg('setMyCommands', {
      commands: [{ command: 'start', description: 'Почати' }],
    })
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

// ───────────────────────── Повідомлення ─────────────────────────

async function onMessage(msg: TgMessage) {
  if (msg.chat.type !== 'private') return
  if (msg.chat.id === sellerChat()) return onSellerMessage(msg)
  return onCustomerMessage(msg)
}

const SELLER_HELP = [
  '🌵 Як працювати з замовленнями:',
  '• Нове замовлення приходить сюди з усією інформацією й кнопками наступного кроку.',
  '• «📸 Фото й попросити підтвердити» — бот попросить надіслати фото рослин просто сюди (можна кілька разом), потім натисніть «Готово» — покупець отримає кнопки «Так, підтверджую» / «Маю питання».',
  '• Щоб написати покупцю — відповідайте (Reply) на повідомлення замовлення: текст, фото, кілька фото разом — усе піде йому.',
  '• Номер ТТН (14 цифр) відповіддю на замовлення — замовлення стане «Відправлене», покупець отримає номер і посилання на відстеження.',
  '• Питання покупця приходять сюди з номером замовлення — відповідайте на них так само (Reply).',
  '• Реквізити для оплати: <code>/rekvizyty</code> і з нового рядка текст реквізитів. Без тексту — показати нинішні.',
].join('\n')

async function onSellerMessage(msg: TgMessage) {
  const text = (msg.text ?? '').trim()
  const seller = sellerChat()

  const cmd = /^\/(rekvizyty|requisites|реквізити)(@\w+)?\s*([\s\S]*)$/i.exec(text)
  if (cmd) {
    const value = cmd[3].trim()
    const ref = db().collection('tgSettings').doc('main')
    if (!value) {
      const current = ((await ref.get()).data()?.requisites as string | undefined) ?? ''
      await send(seller, current ? `Нинішні реквізити:\n\n${escapeHtml(current)}` : 'Реквізити ще не задані. Надішліть <code>/rekvizyty</code> і з нового рядка — текст реквізитів.')
      return
    }
    await ref.set({ requisites: value, updatedAt: FieldValue.serverTimestamp() }, { merge: true })
    await send(seller, `✅ Реквізити збережено. Покупці отримуватимуть:\n\n${escapeHtml(value)}`)
    return
  }
  if (/^\/(start|help)/.test(text)) {
    await send(seller, SELLER_HELP)
    return
  }

  const reply = msg.reply_to_message
  if (!reply) {
    // Після «Фото й попросити підтвердити» фото (і текст) можна слати просто в чат — без Reply
    const waiting = await photosFor()
    if (waiting) {
      const order = await loadOrder(waiting)
      if (order) return relayToCustomer(msg, waiting, order)
    }
    await send(seller, 'Щоб написати покупцю, відповідайте (Reply) на повідомлення його замовлення.\n\n' + SELLER_HELP)
    return
  }
  const link = await db().collection('tgMessages').doc(String(reply.message_id)).get()
  let orderId = link.data()?.orderId as string | undefined
  if (!orderId) {
    // Запасний шлях: номер замовлення в тексті повідомлення, на яке відповіли
    const number = /SC-\d+/.exec(reply.text ?? reply.caption ?? '')?.[0]
    if (number) orderId = (await orders().where('number', '==', number).limit(1).get()).docs[0]?.id
  }
  if (!orderId) {
    await send(seller, 'Не зрозумів, до якого замовлення це. Відповідайте (Reply) на повідомлення з номером замовлення.')
    return
  }
  const order = await loadOrder(orderId)
  if (!order) return

  // ТТН Нової Пошти → «Відправлене» (покупцю напише тригер onOrderTelegram)
  const ttn = text ? parseTtn(text) : null
  if (ttn) {
    await orders().doc(orderId).update({
      ttn,
      ...(order.status === 'new' || order.status === 'confirmed' ? { status: 'shipped' } : {}),
      updatedAt: FieldValue.serverTimestamp(),
    })
    await send(seller, `🧾 ТТН ${ttn} записано до ${order.number}${order.status === 'shipped' ? '' : ', замовлення — «Відправлене»'}.${order.telegram?.chatId ? ' Покупцю надіслано.' : ''}`, undefined, msg.message_id)
    return
  }

  return relayToCustomer(msg, orderId, order)
}

/** Повідомлення продавця (текст, фото) — копією покупцю */
async function relayToCustomer(msg: TgMessage, orderId: string, order: TgOrder) {
  const seller = sellerChat()
  const chatId = order.telegram?.chatId
  if (!chatId) {
    await send(seller, `📵 Покупець ${order.number} ще не підписаний на бота — напишіть йому на ${escapeHtml(order.delivery.phone)}.`, undefined, msg.message_id)
    return
  }
  try {
    await tg('copyMessage', { chat_id: chatId, from_chat_id: seller, message_id: msg.message_id })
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
      await send(chatId, '🌵 Вітаю! Тут приходять оновлення про замовлення в магазині «сукуленти.». Після оформлення замовлення на сайті натисніть «Стежити за замовленням у Telegram».')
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

  // Будь-яке інше повідомлення покупця → продавцю, з номером замовлення (відповісти можна Reply)
  const chat = await db().collection('telegramChats').doc(String(chatId)).get()
  const orderId = chat.data()?.orderId as string | undefined
  const order = orderId ? await loadOrder(orderId) : null
  if (!orderId || !order) {
    await send(chatId, 'Щоб я знав, про яке замовлення мова, натисніть «Стежити за замовленням у Telegram» на сайті після оформлення.')
    return
  }
  const who = escapeHtml(order.delivery.fullName)
  await sendSeller(orderId, `💬 <b>${order.number}</b> · ${who} пише:`, undefined, order.telegram?.sellerMsgId)
  const copied = await tg<{ message_id: number }>('copyMessage', { chat_id: sellerChat(), from_chat_id: chatId, message_id: msg.message_id })
  await remember(copied.message_id, orderId)
}

// ───────────────────────── Кнопки ─────────────────────────

async function onCallback(cb: NonNullable<TgUpdate['callback_query']>) {
  const [who, action, orderId] = (cb.data ?? '').split(':')
  const answer = (text?: string) => quietly(tg('answerCallbackQuery', { callback_query_id: cb.id, ...(text ? { text } : {}) }))
  const order = orderId ? await loadOrder(orderId) : null
  if (!order) return answer('Замовлення не знайдено')
  const ref = orders().doc(orderId)
  const chatId = cb.message?.chat.id

  if (who === 's' && chatId === sellerChat()) return onSellerButton(action, orderId, order, ref, answer, cb.message?.message_id)
  if (who === 'c' && chatId && chatId === order.telegram?.chatId) return onCustomerButton(action, orderId, order, ref, answer, cb.message)
  return answer()
}

type Ref = FirebaseFirestore.DocumentReference
type Answer = (text?: string) => Promise<void>

async function onSellerButton(action: string, orderId: string, order: TgOrder, ref: Ref, answer: Answer, messageId?: number) {
  const set = (data: Record<string, unknown>) => ref.update({ ...data, updatedAt: FieldValue.serverTimestamp() })
  const customer = order.telegram?.chatId
  switch (action) {
    case 'ask': {
      if (!customer) return answer('Покупець ще не підписаний на бота — напишіть йому на телефон')
      await settings().set({ photosFor: { orderId, at: Date.now() } }, { merge: true })
      await sendSeller(
        orderId,
        `📸 Надішліть фото рослин для <b>${order.number}</b> просто сюди (можна кілька разом, можна з підписом) — вони підуть покупцю.\nКоли все надіслали — натисніть «Готово».`,
        [[{ text: '✅ Готово — попросити підтвердити', callback_data: `s:askSend:${orderId}` }], [{ text: '↩️ Скасувати', callback_data: `s:askCancel:${orderId}` }]],
        order.telegram?.sellerMsgId,
      )
      return answer('Чекаю на фото')
    }
    case 'askCancel':
      await settings().set({ photosFor: FieldValue.delete() }, { merge: true })
      if (messageId) await quietly(tg('editMessageText', { chat_id: sellerChat(), message_id: messageId, text: 'Добре, фото не надсилаємо.' }))
      return answer()
    case 'askSend': {
      if (!customer) return answer('Покупець ще не підписаний на бота')
      await settings().set({ photosFor: FieldValue.delete() }, { merge: true })
      if (messageId) await quietly(tg('editMessageReplyMarkup', { chat_id: sellerChat(), message_id: messageId, reply_markup: { inline_keyboard: [] } }))
      await send(customer, `🌿 Подивіться, будь ласка, фото рослин вище. Усе підходить — оформлюємо замовлення ${order.number}?`, [
        [{ text: '✅ Так, підтверджую', callback_data: `c:ok:${orderId}` }],
        [{ text: '💬 Маю питання', callback_data: `c:q:${orderId}` }],
      ])
      await send(sellerChat(), `🙋 Покупця ${order.number} попросили підтвердити замовлення. Щойно він натисне — напишу.`)
      return answer('Покупцю надіслано')
    }
    case 'confirm':
      if (order.status !== 'new') return answer('Замовлення вже не нове')
      await set({ status: 'confirmed' })
      return answer(customer ? 'Підтверджено, реквізити надіслано' : 'Підтверджено. Покупець не в боті — реквізити надішліть самі')
    case 'requisites':
      await sendRequisites(orderId, order)
      return answer('Реквізити надіслано')
    case 'paid':
      if (order.payment.paid) return answer('Вже позначено як оплачене')
      await set({ 'payment.paid': true })
      return answer('Позначено: оплачено')
    case 'ship':
      if (order.status !== 'confirmed') return answer('Спершу підтвердіть замовлення')
      await set({ status: 'shipped' })
      return answer('Позначено: відправлено')
    case 'done':
      if (order.status !== 'shipped') return answer('Замовлення ще не відправлене')
      await set({ status: 'done' })
      return answer('Виконано! Бонуси нараховано')
    case 'cancel':
      if (order.status === 'done' || order.status === 'cancelled') return answer('Це замовлення вже не скасувати')
      if (messageId) {
        await quietly(
          tg('editMessageReplyMarkup', {
            chat_id: sellerChat(),
            message_id: messageId,
            reply_markup: {
              inline_keyboard: [[{ text: '❌ Так, скасувати замовлення', callback_data: `s:cancelYes:${orderId}` }], [{ text: '↩️ Ні, назад', callback_data: `s:cancelNo:${orderId}` }]],
            },
          }),
        )
      }
      return answer('Точно скасувати?')
    case 'cancelYes':
      if (order.status === 'done' || order.status === 'cancelled') return answer()
      await set({ status: 'cancelled' })
      return answer('Скасовано, товари повернуться на склад')
    case 'cancelNo':
      if (messageId) await quietly(tg('editMessageReplyMarkup', { chat_id: sellerChat(), message_id: messageId, reply_markup: { inline_keyboard: sellerKeyboard(orderId, order) } }))
      return answer()
    default:
      return answer()
  }
}

async function onCustomerButton(action: string, orderId: string, order: TgOrder, ref: Ref, answer: Answer, message?: TgMessage) {
  const customer = order.telegram!.chatId!
  const seller = order.telegram?.sellerMsgId
  // Кнопки під цим повідомленням більше не потрібні
  if (message) await quietly(tg('editMessageReplyMarkup', { chat_id: customer, message_id: message.message_id, reply_markup: { inline_keyboard: [] } }))
  switch (action) {
    case 'ok':
      if (order.status === 'new') await ref.update({ status: 'confirmed', updatedAt: FieldValue.serverTimestamp() })
      await sendSeller(orderId, `✅ Покупець підтвердив замовлення ${order.number}.${order.payment.paid ? '' : ' Реквізити йому надіслано.'}`, undefined, seller)
      return answer('Дякуємо! Замовлення підтверджене')
    case 'q':
      await send(customer, 'Напишіть ваше питання сюди — я передам його й відповім якнайшвидше.')
      await sendSeller(orderId, `💬 Покупець ${order.number} має питання щодо фото — зараз напише.`, undefined, seller)
      return answer()
    case 'paid':
      await send(customer, 'Дякуємо! Перевірю оплату й напишу, щойно вона надійде. Якщо маєте квитанцію — можете надіслати її фото сюди.')
      await sendSeller(orderId, `💳 Покупець ${order.number} каже, що оплатив ${order.total / 100} грн. Перевірте надходження.`, [[{ text: '💰 Оплату отримано', callback_data: `s:paid:${orderId}` }]], seller)
      return answer()
    default:
      return answer()
  }
}
