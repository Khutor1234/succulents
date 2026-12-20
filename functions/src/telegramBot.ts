import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { onRequest } from 'firebase-functions/https'
import { askReview, customerWelcome, sendRequisites, STARS } from './onOrderTelegram.js'
import {
  deliverToCustomer,
  configured,
  escapeHtml,
  flowHtml,
  flowMessage,
  formatUah,
  getFlow,
  logMessage,
  notifySeller,
  orderVars,
  parseTtn,
  postSellerOrder,
  quietly,
  saveTelegramFile,
  saveTelegramPhoto,
  MAX_FILE,
  ATTACHMENT_LABEL,
  type Attachment,
  send,
  sellerChat,
  tg,
  toCustomer,
  TELEGRAM_SECRETS,
  webhookSecret,
  type Keyboard,
  type OrderTelegram,
  type TgOrder,
} from './telegram.js'
import type { FlowMessageId } from './botFlow.js'

/**
 * Вебхук бота: сюди Telegram надсилає все, що пишуть боту, і натискання кнопок.
 * Адреса: https://europe-central2-<проєкт>.cloudfunctions.net/telegramBot
 * GET ?setup=1 — сказати Telegram, куди слати, і задати меню команд (після деплою; безпечно повторювати).
 *
 * Покупець:
 * - /start <ключ> — підписка на замовлення (кнопка на сайті після оформлення);
 * - кнопки «Так, підтверджую» / «Маю питання» / «Я оплатив(ла)»;
 * - будь-яке повідомлення (текст, фото) — у листування (адмінка → Чати) і сповіщення продавцю з кнопкою «Відповісти».
 *
 * Продавець (TELEGRAM_CHAT_ID) — те саме, що в адмінці, кнопками (s:<дія>:<orderId>):
 * - під повідомленням про замовлення — кнопки наступного кроку (sellerKeyboard у telegram.ts);
 * - /orders — активні замовлення кнопками, натиснули — повідомлення про замовлення з кнопками;
 * - режими (tgSettings/pending, діють годину): «Фото на підтвердження» — збирає фото й текст, «Надіслати покупцю» шле альбом
 *   з підписом і кнопками підтвердження; «Написати покупцю» — усе, що надіслано далі, одразу йде покупцю; «Ввести ТТН» — 14 цифр;
 * - /rekvizyty <текст> — реквізити для оплати; відповідь (Reply) на сповіщення: 14 цифр — ТТН, інше — покупцю.
 * Усе надіслане з Telegram записується в листування — його видно в адмінці.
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
  voice?: TgFile
  audio?: TgFile
  video?: TgFile
  video_note?: TgFile
  document?: TgFile
  sticker?: { emoji?: string }
  reply_markup?: { inline_keyboard?: Keyboard }
}
interface TgFile {
  file_id: string
  file_name?: string
  mime_type?: string
  file_size?: number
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
    // Меню продавця (кнопка «Меню» біля поля вводу) — лише в її чаті
    await tg('setMyCommands', {
      commands: [
        { command: 'orders', description: 'Активні замовлення' },
        { command: 'rekvizyty', description: 'Реквізити для оплати' },
        { command: 'help', description: 'Що вміє бот' },
      ],
      scope: { type: 'chat', chat_id: sellerChat() },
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

const biggestPhoto = (msg: TgMessage) => (msg.photo?.length ? msg.photo.reduce((a, b) => (b.width > a.width ? b : a)).file_id : null)

/** Найбільше фото з повідомлення → у сховище; адреса для листування */
async function photosOf(msg: TgMessage, orderId: string): Promise<string[]> {
  const fileId = biggestPhoto(msg)
  if (!fileId) return []
  const url = await saveTelegramPhoto(orderId, fileId)
  return url ? [url] : []
}

/**
 * Голосове, відео, «кружечок», аудіо, файл → у сховище (лише безпечні: saveTelegramFile перевіряє вміст).
 * rejected — скільки файлів не прийнято (не той тип, більше 20 МБ, підозрілий вміст).
 */
async function attachmentsOf(msg: TgMessage, orderId: string): Promise<{ attachments: Attachment[]; rejected: number }> {
  const found: [Attachment['kind'], TgFile | undefined][] = [
    ['voice', msg.voice],
    ['audio', msg.audio],
    ['video', msg.video],
    ['video_note', msg.video_note],
    ['document', msg.document],
  ]
  const attachments: Attachment[] = []
  let rejected = 0
  for (const [kind, file] of found) {
    if (!file) continue
    const url = (file.file_size ?? 0) > MAX_FILE ? null : await saveTelegramFile(orderId, file.file_id, kind)
    if (!url) {
      rejected++
      continue
    }
    // Назву файлу показуємо як текст (React її екранує), але обрізаємо
    const name = file.file_name?.slice(0, 80)
    attachments.push({ kind, url, ...(name ? { name } : {}) })
  }
  return { attachments, rejected }
}

/** Відповідь покупцю без замовлення (привітання, незрозумілий файл) — текст зі «Шляху покупця»; вимкнена — мовчимо */
async function reply(chatId: number, id: FlowMessageId) {
  const m = (await getFlow()).messages[id]
  if (m.on) await send(chatId, flowHtml(m.text, {}))
}

/** Відповідь на кнопку покупця; вимкнена — мовчимо */
async function replyFlow(chatId: number, id: FlowMessageId, orderId: string, order: TgOrder) {
  const m = await flowMessage(id, orderId, order)
  if (m) await send(chatId, m.text, m.keyboard)
}

const hasMedia = (msg: TgMessage) => !!(msg.photo?.length || msg.voice || msg.audio || msg.video || msg.video_note || msg.document)

// ───────────────────────── Повідомлення ─────────────────────────

async function onMessage(msg: TgMessage) {
  if (msg.chat.type !== 'private') return
  if (msg.chat.id === sellerChat()) return onSellerMessage(msg)
  return onCustomerMessage(msg)
}

const SELLER_HELP = [
  '🌵 <b>Керування замовленнями</b>',
  '',
  '• Під кожним замовленням — кнопки наступного кроку: фото на підтвердження (або попросити підтвердити без фото), оплату отримано, ТТН, виконано; там же «Скасувати замовлення».',
  '• Коли замовлення виконане, бот сам попросить у покупця відгук.',
  '• /orders — усі активні замовлення: натисніть потрібне, і бот покаже його з кнопками.',
  '• «💬 Написати покупцю» чи «Відповісти» — далі просто пишіть, надсилайте фото, голосові чи відео — усе піде покупцю.',
  '• /rekvizyty — реквізити для оплати.',
  '',
  'Усе, що ви робите тут, видно в адмінці («Замовлення» → «Чати»), і навпаки.',
].join('\n')

const listButton: Keyboard = [[{ text: '📋 Активні замовлення', callback_data: 's:list:-' }]]

async function onSellerMessage(msg: TgMessage) {
  const text = (msg.text ?? msg.caption ?? '').trim()
  const seller = sellerChat()

  const cmd = /^\/(rekvizyty|requisites|реквізити)(@\w+)?\s*([\s\S]*)$/i.exec(text)
  if (cmd) {
    const value = cmd[3].trim()
    const ref = db().collection('tgSettings').doc('main')
    if (!value) {
      const current = ((await ref.get()).data()?.requisites as string | undefined) ?? ''
      await send(
        seller,
        current
          ? `Нинішні реквізити:\n\n${escapeHtml(current)}\n\nЩоб змінити — надішліть /rekvizyty і нові реквізити одним повідомленням.`
          : 'Реквізити ще не задані — надішліть /rekvizyty і реквізити одним повідомленням (або впишіть їх в адмінці).',
      )
      return
    }
    await ref.set({ requisites: value, updatedAt: FieldValue.serverTimestamp() }, { merge: true })
    await send(seller, `✅ Реквізити збережено:\n\n${escapeHtml(value)}`)
    return
  }
  if (/^\/(orders|zamovlennia)(@\w+)?$/i.test(text)) return showActiveOrders()
  if (/^\/(help|start)(@\w+)?$/i.test(text)) {
    await clearPending()
    await send(seller, SELLER_HELP, listButton)
    return
  }

  // Режим, увімкнений кнопкою (фото на підтвердження, написати покупцю, ТТН)
  const pending = await getPending()
  if (pending && !msg.reply_to_message) return onPendingMessage(msg, pending)

  // Відповідь (Reply) на повідомлення про замовлення
  const reply = msg.reply_to_message
  const orderId = reply ? ((await db().collection('tgMessages').doc(String(reply.message_id)).get()).data()?.orderId as string | undefined) : undefined
  const order = orderId ? await loadOrder(orderId) : null
  if (!orderId || !order) {
    await send(seller, SELLER_HELP, listButton)
    return
  }

  const ttn = msg.text ? parseTtn(msg.text) : null
  if (ttn) return saveTtn(orderId, order, ttn, msg.message_id)
  if (await relayToCustomer(orderId, order, msg)) {
    await quietly(tg('setMessageReaction', { chat_id: sellerChat(), message_id: msg.message_id, reaction: [{ type: 'emoji', emoji: '👍' }] }))
  }
}

/** Повідомлення продавця → покупцю як є (текст, фото) + у листування */
async function relayToCustomer(orderId: string, order: TgOrder, msg: TgMessage) {
  const seller = sellerChat()
  const chatId = order.telegram?.chatId
  if (!chatId) {
    await send(seller, `📵 Покупець ${order.number} ще не в Telegram — посилання для нього є в адмінці.`, undefined, msg.message_id)
    return false
  }
  try {
    await tg('copyMessage', { chat_id: chatId, from_chat_id: seller, message_id: msg.message_id })
  } catch (e) {
    await send(seller, `Не вдалось надіслати покупцю ${order.number} (можливо, він заблокував бота). Телефон: ${escapeHtml(order.delivery.phone)}`, undefined, msg.message_id)
    logger.warn('Telegram relay to customer failed', { orderId, error: e instanceof Error ? e.message : String(e) })
    return false
  }
  await logMessage(orderId, order, 'seller', (msg.text ?? msg.caption ?? '').trim(), await photosOf(msg, orderId), [], (await attachmentsOf(msg, orderId)).attachments)
  return true
}

async function saveTtn(orderId: string, order: TgOrder, ttn: string, replyTo?: number) {
  await orders().doc(orderId).update({
    ttn,
    ...(order.status === 'new' || order.status === 'confirmed' ? { status: 'shipped' } : {}),
    updatedAt: FieldValue.serverTimestamp(),
  })
  await send(sellerChat(), `🧾 ТТН ${ttn} записано до ${order.number}${order.telegram?.chatId ? ' — покупцю надіслано посилання на відстеження' : ''}.`, undefined, replyTo)
}

/** /orders — активні замовлення кнопками (нові вгорі) */
async function showActiveOrders() {
  await clearPending()
  const snap = await orders().where('status', 'in', ['new', 'confirmed', 'shipped']).get()
  const list = snap.docs
    .map((d) => ({ id: d.id, ...(d.data() as TgOrder) }))
    .sort((a, b) => b.number.localeCompare(a.number, undefined, { numeric: true }))
    .slice(0, 40)
  if (!list.length) {
    await send(sellerChat(), '🌵 Активних замовлень немає — усі виконані або скасовані.')
    return
  }
  const icon = (o: TgOrder) => (o.status === 'new' ? '🆕' : o.status === 'shipped' ? '🚚' : o.payment.paid ? '💰' : o.paymentClaimed ? '💳' : '⏳')
  await send(
    sellerChat(),
    `📋 <b>Активні замовлення: ${list.length}</b>\n🆕 нове · ⏳ чекає оплату · 💳 каже, що оплатив · 💰 оплачене · 🚚 відправлене\n\nНатисніть замовлення — покажу його з кнопками.`,
    list.map((o) => [{ text: `${icon(o)} ${o.number} · ${o.delivery.fullName}`.slice(0, 60), callback_data: `s:show:${o.id}` }]),
  )
}

// ───────────────────────── Режими продавця (tgSettings/pending) ─────────────────────────

type PendingKind = 'photos' | 'message' | 'ttn'
interface Pending {
  orderId: string
  kind: PendingKind
  /** Повідомлення бота з поясненням і кнопками «Надіслати покупцю» / «Скасувати» — бот дописує в нього, що зібрано */
  promptId: number
  texts: string[]
  /** file_id фото з Telegram */
  photos: string[]
  at: number
}

const pendingRef = () => db().collection('tgSettings').doc('pending')
const PENDING_TTL = 60 * 60 * 1000

async function getPending(): Promise<Pending | null> {
  const p = (await pendingRef().get()).data() as Pending | undefined
  return p?.orderId && Date.now() - p.at < PENDING_TTL ? p : null
}

/** Вийти з режиму; кнопки під його повідомленням прибрати */
async function clearPending() {
  const p = (await pendingRef().get()).data() as Pending | undefined
  if (!p?.orderId) return
  await pendingRef().set({})
  await quietly(tg('editMessageReplyMarkup', { chat_id: sellerChat(), message_id: p.promptId, reply_markup: { inline_keyboard: [] } }))
}

const PROMPT: Record<PendingKind, (o: TgOrder) => string> = {
  photos: (o) =>
    `📸 <b>Фото на підтвердження · ${escapeHtml(o.number)}</b> (${escapeHtml(o.delivery.fullName)})\n\n` +
    'Надішліть сюди фото рослин (можна кілька одразу) і, якщо хочете, текст — він буде підписом під фото.\n' +
    'Потім натисніть «📤 Надіслати покупцю»: покупець отримає фото й кнопки «Так, підтверджую» / «Маю питання».',
  message: (o) =>
    `💬 <b>Повідомлення для ${escapeHtml(o.delivery.fullName)} · ${escapeHtml(o.number)}</b>\n\n` +
    'Пишіть чи надсилайте фото — усе одразу піде покупцю. Закінчили — «✅ Готово».',
  ttn: (o) => `🧾 <b>ТТН для ${escapeHtml(o.number)}</b>\n\nНадішліть номер накладної Нової Пошти (14 цифр).`,
}

function promptKeyboard(kind: PendingKind, orderId: string, ready: boolean): Keyboard {
  const b = (text: string, action: string) => ({ text, callback_data: `s:${action}:${orderId}` })
  if (kind === 'photos') return [[b(ready ? '📤 Надіслати покупцю' : '📤 Попросити підтвердити без фото', 'send')], [b('✖️ Скасувати', 'abort')]]
  if (kind === 'message') return [[b('✅ Готово', 'abort')]]
  return [[b('✖️ Скасувати', 'abort')]]
}

async function startPending(orderId: string, order: TgOrder, kind: PendingKind) {
  await clearPending()
  if (kind !== 'ttn' && !order.telegram?.chatId) {
    await send(sellerChat(), `📵 Покупець ${order.number} ще не в Telegram — посилання для нього є в адмінці.`)
    return
  }
  const sent = await send(sellerChat(), PROMPT[kind](order), promptKeyboard(kind, orderId, false))
  const pending: Pending = { orderId, kind, promptId: sent.message_id, texts: [], photos: [], at: Date.now() }
  await pendingRef().set(pending)
}

async function onPendingMessage(msg: TgMessage, pending: Pending) {
  const order = await loadOrder(pending.orderId)
  if (!order) return clearPending()
  const text = (msg.text ?? msg.caption ?? '').trim()

  if (pending.kind === 'ttn') {
    const ttn = parseTtn(text)
    if (!ttn) {
      await send(sellerChat(), 'Це не схоже на ТТН — потрібно 14 цифр, наприклад 20450123456789.', undefined, msg.message_id)
      return
    }
    await clearPending()
    return saveTtn(pending.orderId, order, ttn, msg.message_id)
  }

  if (pending.kind === 'message') {
    if (await relayToCustomer(pending.orderId, order, msg)) {
      await pendingRef().update({ at: Date.now() })
      await quietly(tg('setMessageReaction', { chat_id: sellerChat(), message_id: msg.message_id, reaction: [{ type: 'emoji', emoji: '👍' }] }))
    }
    return
  }

  // photos: збираємо; альбом приходить окремими повідомленнями майже одночасно — arrayUnion
  const photo = biggestPhoto(msg)
  if (!photo && !text) {
    if (hasMedia(msg)) await send(sellerChat(), 'Тут збираються фото й текст. Голосове чи відео — кнопкою «💬 Написати покупцю».', undefined, msg.message_id)
    return
  }
  await pendingRef().update({
    ...(photo ? { photos: FieldValue.arrayUnion(photo) } : {}),
    ...(text ? { texts: FieldValue.arrayUnion(text) } : {}),
    at: Date.now(),
  })
  const now = (await pendingRef().get()).data() as Pending
  const parts = [now.photos.length ? `📷 фото: ${now.photos.length}` : '📷 фото ще немає', now.texts.length ? '✍️ текст ✓' : '✍️ тексту немає (можна без нього)']
  await quietly(
    tg('editMessageText', {
      chat_id: sellerChat(),
      message_id: now.promptId,
      text: `${PROMPT.photos(order)}\n\n<b>Зібрано:</b> ${parts.join(' · ')}`,
      parse_mode: 'HTML',
      reply_markup: { inline_keyboard: promptKeyboard('photos', now.orderId, now.photos.length > 0 || now.texts.length > 0) },
    }),
  )
}

/** «Надіслати покупцю» в режимі фото: альбом з підписом + питання з кнопками підтвердження */
async function sendPendingPhotos(orderId: string, order: TgOrder) {
  const p = await getPending()
  if (!p || p.orderId !== orderId || p.kind !== 'photos') return 'Цей режим уже закрито'
  await clearPending()
  const logPhotos = (await Promise.all(p.photos.map((id) => saveTelegramPhoto(orderId, id)))).filter((u): u is string => !!u)
  try {
    await deliverToCustomer(orderId, order, { text: p.texts.join('\n\n'), photos: p.photos, logPhotos, askConfirm: true })
  } catch (e) {
    logger.warn('Telegram: photos to customer failed', { orderId, error: e instanceof Error ? e.message : String(e) })
    await send(sellerChat(), `Не вдалось надіслати покупцю ${order.number}. Телефон: ${escapeHtml(order.delivery.phone)}`)
    return 'Не вдалось'
  }
  await send(sellerChat(), `✅ Надіслано покупцю ${order.number}: ${p.photos.length ? `${p.photos.length} фото` : p.texts.length ? 'текст' : 'прохання підтвердити'} і кнопки «Так, підтверджую» / «Маю питання». Щойно підтвердить — сповіщу й надішлю реквізити.`)
  return 'Надіслано'
}

// ───────────────────────── Покупець ─────────────────────────

async function onCustomerMessage(msg: TgMessage) {
  const chatId = msg.chat.id
  const text = (msg.text ?? '').trim()
  const start = /^\/start(?:\s+([A-Za-z0-9_-]{8,64}))?$/.exec(text)
  if (start) {
    const key = start[1]
    const found = key ? (await orders().where('telegram.key', '==', key).limit(1).get()).docs[0] : undefined
    if (!found) {
      await reply(chatId, 'hello')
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
    await db().collection('telegramChats').doc(String(chatId)).set({ orderId: found.id, at: FieldValue.serverTimestamp() }, { merge: true })
    if (order.userId) {
      await db().collection('telegramLinks').doc(order.userId).set({ chatId, username: msg.from?.username ?? null, at: FieldValue.serverTimestamp() })
    }
    if (!linkedTo) await customerWelcome(found.id, { ...order, telegram })
    else await send(chatId, `Ви вже стежите за замовленням ${order.number} 👍`)
    return
  }

  // Будь-яке інше повідомлення покупця → у листування + сповіщення продавцю з кнопкою «Відповісти»
  const chat = await db().collection('telegramChats').doc(String(chatId)).get()
  const orderId = chat.data()?.orderId as string | undefined
  const order = orderId ? await loadOrder(orderId) : null
  if (!orderId || !order) {
    await reply(chatId, 'noOrder')
    return
  }
  // Стікер — як його емодзі
  const body = (msg.text ?? msg.caption ?? msg.sticker?.emoji ?? '').trim()
  const photos = await photosOf(msg, orderId)
  const { attachments, rejected } = await attachmentsOf(msg, orderId)
  const badPhoto = !!msg.photo?.length && !photos.length
  if (rejected || badPhoto) await reply(chatId, 'unsupported')
  // Нічого, що можна показати (геолокація, контакт, опитування чи лише відхилений файл), — продавця не турбуємо
  if (!body && !photos.length && !attachments.length) {
    if (!rejected && !badPhoto) await reply(chatId, 'unsupported')
    return
  }
  await logMessage(orderId, order, 'customer', body, photos, [], attachments)

  // Після оцінки зірочками — наступне повідомлення стає текстом відгуку (до 3 днів)
  const reviewFor = chat.data()?.reviewFor as string | undefined
  const reviewAt = (chat.data()?.reviewAt as number | undefined) ?? 0
  if (reviewFor && Date.now() - reviewAt < 3 * 24 * 3600 * 1000) {
    const review = db().collection('reviews').doc(reviewFor)
    const saved = (await review.get()).data()
    if (saved) {
      await review.update({
        text: [saved.text, body].filter(Boolean).join('\n'),
        ...(photos.length ? { photos: FieldValue.arrayUnion(...photos) } : {}),
        ...(attachments.length ? { attachments: FieldValue.arrayUnion(...attachments) } : {}),
        updatedAt: FieldValue.serverTimestamp(),
      })
      await chat.ref.update({ reviewFor: FieldValue.delete(), reviewAt: FieldValue.delete() })
      await replyFlow(chatId, 'reviewThanks', reviewFor, order)
      const preview = body ? `\n\n«${escapeHtml(body.length > 700 ? body.slice(0, 700) + '…' : body)}»` : ''
      await notifySeller(reviewFor, order, `📝 <b>Відгук</b> · ${saved.orderNumber} · ${escapeHtml(order.delivery.fullName)} · ${STARS(saved.rating)}${photos.length ? ' (📷 фото)' : ''}${preview}`)
      if (photos.length || attachments.length) await quietly(tg('copyMessage', { chat_id: sellerChat(), from_chat_id: chatId, message_id: msg.message_id }))
      return
    }
  }

  const what = [...(photos.length ? ['📷 фото'] : []), ...attachments.map((a) => ATTACHMENT_LABEL[a.kind].toLowerCase())]
  const preview = body ? `\n\n«${escapeHtml(body.length > 500 ? body.slice(0, 500) + '…' : body)}»` : ''
  await notifySeller(orderId, order, body
    ? `💬 <b>${order.number}</b> · ${escapeHtml(order.delivery.fullName)} пише${what.length ? ` (${what.join(', ')})` : ''}:${preview}`
    : `💬 <b>${order.number}</b> · ${escapeHtml(order.delivery.fullName)} надсилає ${what.join(', ')} ⬇️`, [
    [{ text: '💬 Відповісти', callback_data: `s:msg:${orderId}` }],
  ])
  // Фото, голосове, відео від покупця — продавцю саме воно (послухати / подивитись прямо в Telegram)
  if ((photos.length || attachments.length) && !rejected && !badPhoto) await quietly(tg('copyMessage', { chat_id: sellerChat(), from_chat_id: chatId, message_id: msg.message_id }))
}

// ───────────────────────── Кнопки ─────────────────────────

async function onCallback(cb: NonNullable<TgUpdate['callback_query']>) {
  const [who, action, orderId] = (cb.data ?? '').split(':')
  const answer = (text?: string) => quietly(tg('answerCallbackQuery', { callback_query_id: cb.id, ...(text ? { text } : {}) }))
  const chatId = cb.message?.chat.id

  if (who === 's') {
    if (chatId !== sellerChat()) return answer()
    return answer(await onSellerButton(action, orderId, cb.message))
  }

  const order = orderId ? await loadOrder(orderId) : null
  if (!order) return answer('Замовлення не знайдено')
  if (who !== 'c' || !chatId || chatId !== order.telegram?.chatId) return answer()

  const ref = orders().doc(orderId)
  // Підпис натиснутої кнопки — у листування (власниця могла її перейменувати)
  const pressed = (old: string) => cb.message?.reply_markup?.inline_keyboard?.flat().find((b) => b.callback_data === cb.data)?.text ?? old

  // Власна кнопка зі «Шляху покупця» — бот відповідає її текстом; решта кнопок під повідомленням лишається
  if (action.startsWith('x')) {
    const own = Object.values((await getFlow()).messages).flatMap((m) => m.own).find((b) => b.kind === 'reply' && `x${b.id}` === action)
    if (!own) return answer('Ця кнопка вже не діє — просто напишіть сюди')
    await logMessage(orderId, order, 'customer', pressed(own.label))
    await toCustomer(orderId, order, flowHtml(own.value, orderVars(order)))
    return answer()
  }

  // Кнопки під цим повідомленням більше не потрібні
  if (cb.message) await quietly(tg('editMessageReplyMarkup', { chat_id: chatId, message_id: cb.message.message_id, reply_markup: { inline_keyboard: [] } }))
  // Оцінка зірочками (відгук)
  const rated = /^r([1-5])$/.exec(action)
  if (rated) {
    const rating = Number(rated[1])
    await logMessage(orderId, order, 'customer', `${STARS(rating)} — оцінка замовлення`)
    await db().collection('reviews').doc(orderId).set(
      {
        orderId,
        orderNumber: order.number,
        chatId,
        userId: order.userId ?? null,
        name: order.delivery.fullName,
        rating,
        text: '',
        photos: [],
        at: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    await db().collection('telegramChats').doc(String(chatId)).set({ reviewFor: orderId, reviewAt: Date.now() }, { merge: true })
    await replyFlow(chatId, rating >= 4 ? 'reviewGood' : 'reviewBad', orderId, order)
    await notifySeller(orderId, order, `${STARS(rating)} <b>${order.number}</b> · ${escapeHtml(order.delivery.fullName)} оцінив(ла) замовлення.`)
    return answer('Дякуємо!')
  }
  switch (action) {
    case 'rskip':
      await db().collection('telegramChats').doc(String(chatId)).set({ reviewFor: FieldValue.delete(), reviewAt: FieldValue.delete() }, { merge: true })
      await send(chatId, 'Дякуємо за оцінку! 💚')
      return answer()
    case 'ok':
      // Стара кнопка під уже підтвердженим чи скасованим замовленням — продавця не турбуємо
      if (order.status === 'cancelled') {
        await send(chatId, `Замовлення ${order.number} скасоване. Якщо хочете його відновити — просто напишіть сюди.`)
        return answer()
      }
      if (order.status !== 'new') return answer('Замовлення вже підтверджене 👍')
      await logMessage(orderId, order, 'customer', pressed('✅ Так, підтверджую'))
      await ref.update({ status: 'confirmed', updatedAt: FieldValue.serverTimestamp() })
      await notifySeller(orderId, order, `✅ Покупець підтвердив замовлення ${order.number}.${order.payment.paid ? '' : ' Надсилаю йому реквізити.'}`)
      return answer('Дякуємо! Замовлення підтверджене')
    case 'q':
      await logMessage(orderId, order, 'customer', pressed('💬 Маю питання'))
      await replyFlow(chatId, 'question', orderId, order)
      await notifySeller(orderId, order, `💬 Покупець ${order.number} має питання щодо фото — зараз напише.`, [[{ text: '💬 Відповісти', callback_data: `s:msg:${orderId}` }]])
      return answer()
    case 'paid':
      if (order.status === 'cancelled') return answer('Це замовлення скасоване')
      if (order.payment.paid) {
        await send(chatId, `💚 Оплату за замовлення ${order.number} вже отримано, дякуємо!`)
        return answer()
      }
      // Повторне натискання — продавця вдруге не сповіщаємо
      if (order.paymentClaimed) return answer('Дякуємо! Ми вже перевіряємо оплату')
      await logMessage(orderId, order, 'customer', pressed('✅ Я оплатив(ла)'))
      await ref.update({ paymentClaimed: true, updatedAt: FieldValue.serverTimestamp() })
      await replyFlow(chatId, 'claimed', orderId, order)
      await notifySeller(orderId, order, `💳 Покупець ${order.number} каже, що оплатив ${formatUah(order.total)}. Перевірте надходження й натисніть «Оплату отримано».`, [
        [{ text: '💰 Оплату отримано', callback_data: `s:paid:${orderId}` }],
      ])
      return answer()
    default:
      return answer()
  }
}

/** Кнопки продавця. Повертає коротку підказку, яку Telegram покаже над чатом */
async function onSellerButton(action: string, orderId: string, message?: TgMessage): Promise<string | undefined> {
  if (action === 'list') {
    await showActiveOrders()
    return
  }
  const order = await loadOrder(orderId)
  if (!order) return 'Замовлення не знайдено'
  const ref = orders().doc(orderId)
  const set = (patch: Record<string, unknown>) => ref.update({ ...patch, updatedAt: FieldValue.serverTimestamp() })
  const keyboardHere = (kb: Keyboard) =>
    message && quietly(tg('editMessageReplyMarkup', { chat_id: sellerChat(), message_id: message.message_id, reply_markup: { inline_keyboard: kb } }))
  // Кнопка з повідомлення, яке вже не «головне» (напр. сповіщення), — після дії його кнопки прибираємо, щоб не плутали
  const isMain = message?.message_id === order.telegram?.sellerMsgId

  switch (action) {
    case 'show':
      await clearPending()
      // Старе повідомлення про це замовлення — без кнопок кроків (оновлюється лише нове)
      if (order.telegram?.sellerMsgId) await quietly(tg('editMessageReplyMarkup', { chat_id: sellerChat(), message_id: order.telegram.sellerMsgId, reply_markup: { inline_keyboard: [] } }))
      await postSellerOrder(orderId, order)
      return
    case 'ask':
      if (order.status !== 'new') return 'Замовлення вже підтверджене'
      await startPending(orderId, order, 'photos')
      return
    case 'msg':
      await startPending(orderId, order, 'message')
      return
    case 'ttn':
      await startPending(orderId, order, 'ttn')
      return
    case 'askNow':
      // Попросити підтвердити одразу, без фото: питання з кнопками «Так, підтверджую» / «Маю питання»
      if (order.status !== 'new') return 'Замовлення вже підтверджене'
      await clearPending()
      try {
        await deliverToCustomer(orderId, order, { text: '', askConfirm: true })
      } catch {
        await send(sellerChat(), `Не вдалось надіслати покупцю ${order.number}. Телефон: ${escapeHtml(order.delivery.phone)}`)
        return 'Не вдалось'
      }
      await notifySeller(orderId, order, `✅ Попросили покупця ${order.number} підтвердити замовлення. Щойно підтвердить — сповіщу й надішлю реквізити.`)
      return 'Надіслано'
    case 'send':
      return sendPendingPhotos(orderId, order)
    case 'abort':
      await clearPending()
      return 'Готово'
    case 'review':
      return (await askReview(orderId, order)) ? 'Попросили відгук' : 'Відгук уже є або покупець не в Telegram'
    case 'ok':
      if (order.status !== 'new') return 'Уже підтверджене'
      await set({ status: 'confirmed' })
      return order.telegram?.chatId ? 'Підтверджено — покупцю надіслано реквізити' : 'Підтверджено'
    case 'paid':
      if (order.payment.paid) return 'Уже позначено'
      await set({ 'payment.paid': true, ...(order.status === 'new' ? { status: 'confirmed' } : {}) })
      if (!isMain) await keyboardHere([])
      return 'Оплату позначено'
    case 'req': {
      const r = await sendRequisites(orderId, order)
      return r === 'sent' ? 'Реквізити надіслано' : r === 'no-requisites' ? 'Реквізити не задані — /rekvizyty' : 'Покупець не в Telegram'
    }
    case 'ship':
      if (order.status !== 'confirmed') return 'Спершу підтвердіть замовлення'
      await set({ status: 'shipped' })
      return 'Позначено «Відправлене»'
    case 'done':
      if (order.status !== 'shipped' && order.status !== 'confirmed') return 'Неможливо для цього замовлення'
      await set({ status: 'done' })
      return order.userId && order.bonusEarned > 0 ? 'Виконано — бонуси нараховано' : 'Позначено «Виконане»'
    case 'cancel':
      // Окреме повідомлення з питанням — щоб його було видно, а не міняти кнопки десь угорі
      await send(
        sellerChat(),
        `❌ <b>Скасувати замовлення ${order.number}?</b>
${escapeHtml(order.delivery.fullName)} · ${formatUah(order.total)}

Рослини повернуться на склад${order.bonusUsed > 0 ? ', списані бонуси — покупцю' : ''}${order.telegram?.chatId ? ', покупець отримає повідомлення про скасування' : ''}.`,
        [[{ text: `Так, скасувати ${order.number}`, callback_data: `s:cancelYes:${orderId}` }], [{ text: 'Ні, залишити', callback_data: `s:cancelNo:${orderId}` }]],
      )
      return
    case 'cancelYes':
      if (order.status === 'cancelled') return 'Уже скасоване'
      if (order.status === 'done') return 'Виконане замовлення скасувати не можна'
      await set({ status: 'cancelled' })
      if (message) await quietly(tg('editMessageText', { chat_id: sellerChat(), message_id: message.message_id, text: `❌ Замовлення ${order.number} скасовано.`, reply_markup: { inline_keyboard: [] } }))
      return 'Замовлення скасовано'
    case 'cancelNo':
      if (message) await quietly(tg('editMessageText', { chat_id: sellerChat(), message_id: message.message_id, text: `Замовлення ${order.number} не скасовано 👍`, reply_markup: { inline_keyboard: [] } }))
      return
    default:
      return
  }
}
