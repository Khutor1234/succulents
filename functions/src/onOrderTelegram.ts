import { logger } from 'firebase-functions'
import { onDocumentUpdated } from 'firebase-functions/firestore'
import { runTrigger } from './observability.js'
import {
  configured,
  escapeHtml,
  formatUah,
  getRequisites,
  quietly,
  refreshSeller,
  send,
  sendSeller,
  TELEGRAM_SECRETS,
  trackingUrl,
  type Keyboard,
  type TgOrder,
} from './telegram.js'

/**
 * Будь-яка зміна замовлення (з бота чи з адмінки) → оновлюємо повідомлення продавця (статус, оплата, ТТН, кнопки)
 * і пишемо покупцю, якщо він підписаний на бота:
 * - «Підтверджене» → реквізити й кнопка «Я оплатив(ла)»;
 * - оплату позначено → «Оплату отримано»;
 * - «Відправлене» / додано ТТН → номер і посилання на відстеження;
 * - «Виконане» → дякуємо, скільки бонусів нараховано;
 * - «Скасоване» → повідомлення про скасування.
 * Покупець не підписаний — підказуємо продавцю, що написати йому треба самій (з реквізитами, щоб скопіювати).
 */
export const onOrderTelegram = onDocumentUpdated(
  { document: 'orders/{orderId}', secrets: TELEGRAM_SECRETS },
  async (event) => {
    const before = event.data?.before.data() as TgOrder | undefined
    const after = event.data?.after.data() as TgOrder | undefined
    if (!before || !after || !configured()) return
    const orderId = event.params.orderId

    const linked = !before.telegram?.chatId && !!after.telegram?.chatId
    const statusChanged = before.status !== after.status
    const paidNow = !before.payment.paid && after.payment.paid
    const ttnAdded = !!after.ttn && after.ttn !== before.ttn
    const visible =
      linked ||
      statusChanged ||
      before.payment.paid !== after.payment.paid ||
      ttnAdded ||
      before.total !== after.total ||
      before.bonusCredited !== after.bonusCredited ||
      before.items.length !== after.items.length
    if (!visible) return

    await runTrigger('onOrderTelegram', { orderId, number: after.number, from: before.status, to: after.status }, async () => {
      await refreshSeller(orderId, after)
      const sellerMsg = after.telegram?.sellerMsgId

      if (linked) await quietly(sendSeller(orderId, `📲 Покупець ${after.number} підписався на бота — тепер можна писати йому відповіддю (Reply) на замовлення.`, undefined, sellerMsg))

      const chatId = after.telegram?.chatId
      const toCustomer = async (text: string, keyboard?: Keyboard) => {
        if (!chatId) return false
        try {
          await send(chatId, text, keyboard)
          return true
        } catch (e) {
          // Покупець міг заблокувати бота — це не помилка магазину
          logger.warn('Telegram: customer message failed', { orderId, error: e instanceof Error ? e.message : String(e) })
          return false
        }
      }
      const n = after.number

      if (statusChanged && after.status === 'confirmed' && !after.payment.paid) await sendRequisites(orderId, after)

      if (paidNow && after.status !== 'cancelled') {
        await toCustomer(`💚 Оплату за замовлення ${n} отримано, дякуємо! Готуємо рослини до відправки — щойно відправимо, надішлю номер накладної.`)
      }

      if ((statusChanged && after.status === 'shipped') || (ttnAdded && after.status === 'shipped' && !statusChanged)) {
        const text = after.ttn
          ? `🚚 Замовлення ${n} відправлено Новою Поштою!\nНомер накладної (ТТН): <code>${after.ttn}</code>\n<a href="${trackingUrl(after.ttn)}">Відстежити посилку</a>`
          : after.delivery.taxi
            ? `🚕 Замовлення ${n} вже їде до вас таксі!`
            : `🚚 Замовлення ${n} відправлено! Номер накладної надішлю окремо.`
        const ok = await toCustomer(text)
        if (!ok && after.ttn) await quietly(sendSeller(orderId, `📵 Покупець ${n} не в боті — надішліть ТТН <code>${after.ttn}</code> на ${escapeHtml(after.delivery.phone)}`, undefined, sellerMsg))
      }

      if (statusChanged && after.status === 'done') {
        const bonus = after.userId && after.bonusEarned > 0 ? `\n🎁 На ваш бонусний рахунок нараховано ${formatUah(after.bonusEarned)} — ними можна оплатити частину наступного замовлення.` : ''
        await toCustomer(`🎉 Замовлення ${n} виконане. Дякуємо, що обрали нас! Нехай рослини швидко приживуться 🌵${bonus}`)
      }

      if (statusChanged && after.status === 'cancelled') {
        await toCustomer(`Замовлення ${n} скасовано. Якщо це помилка чи є питання — просто напишіть сюди.`)
      }
    })
  },
)

/** Реквізити покупцю (з кнопкою «Я оплатив(ла)»); не підписаний — продавцю, щоб надіслала сама */
export async function sendRequisites(orderId: string, order: TgOrder) {
  const requisites = await getRequisites()
  const sellerMsg = order.telegram?.sellerMsgId
  if (!requisites) {
    await quietly(sendSeller(orderId, '⚠️ Реквізити для оплати ще не задані. Надішліть боту: <code>/rekvizyty</code> і з нового рядка — текст реквізитів (номер картки чи IBAN, отримувач).', undefined, sellerMsg))
    return
  }
  const text = `💳 Замовлення ${order.number} підтверджене!\nДо сплати: <b>${formatUah(order.total)}</b>\n\n${escapeHtml(requisites)}\n\nУ призначенні платежу вкажіть номер замовлення ${order.number}. Після оплати натисніть кнопку нижче.`
  const chatId = order.telegram?.chatId
  if (chatId) {
    try {
      await send(chatId, text, [[{ text: '✅ Я оплатив(ла)', callback_data: `c:paid:${orderId}` }]])
      return
    } catch (e) {
      logger.warn('Telegram: requisites to customer failed', { orderId, error: e instanceof Error ? e.message : String(e) })
    }
  }
  await quietly(
    sendSeller(orderId, `📵 Покупець ${order.number} не в боті — надішліть реквізити самі на ${escapeHtml(order.delivery.phone)}:\n\n${escapeHtml(text.replace(/<[^>]+>/g, ''))}`, undefined, sellerMsg),
  )
}

/** Перше повідомлення покупцю, коли він підписався: що замовив і що буде далі */
export async function customerWelcome(_orderId: string, order: TgOrder) {
  const chatId = order.telegram?.chatId
  if (!chatId) return
  const items = order.items
    .filter((i) => i.qty > 0)
    .map((i) => `• ${escapeHtml(i.name.uk)} × ${i.qty}`)
    .join('\n')
  const next: Record<TgOrder['status'], string> = {
    new: 'Найближчим часом напишу вам тут: надішлю фото ваших рослин, ви підтвердите замовлення, і я надішлю реквізити для оплати.',
    confirmed: order.payment.paid ? 'Оплату отримано — готуємо до відправки.' : 'Замовлення підтверджене — чекаємо на оплату.',
    shipped: order.ttn ? `Замовлення вже відправлено, ТТН: <code>${order.ttn}</code>` : 'Замовлення вже в дорозі.',
    done: 'Замовлення виконане — дякуємо!',
    cancelled: 'Це замовлення скасоване.',
  }
  await quietly(
    send(chatId, `🌵 Вітаю! Ви стежите за замовленням <b>${order.number}</b>:\n${items}\n\nДо сплати: <b>${formatUah(order.total)}</b>\n\n${next[order.status]}\n\nЯкщо є питання — просто напишіть сюди, я відповім.`),
  )
}
