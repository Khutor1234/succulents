import { getFirestore } from 'firebase-admin/firestore'
import { onDocumentUpdated } from 'firebase-functions/firestore'
import { runTrigger } from './observability.js'
import {
  configured,
  escapeHtml,
  formatUah,
  getRequisites,
  notifySeller,
  refreshSeller,
  TELEGRAM_SECRETS,
  toCustomer,
  trackingUrl,
  type Keyboard,
  type TgOrder,
} from './telegram.js'
import { itemLabel } from './schema.js'

/**
 * Будь-яка зміна замовлення (з адмінки чи з бота) → оновлюємо повідомлення продавця в Telegram
 * і пишемо покупцю, якщо він підписаний на бота:
 * - «Підтверджене» → реквізити й кнопка «Я оплатив(ла)»;
 * - оплату позначено → «Оплату отримано»;
 * - «Відправлене» / додано ТТН → номер і посилання на відстеження;
 * - «Виконане» → дякуємо, скільки бонусів нараховано;
 * - «Скасоване» → повідомлення про скасування.
 * Усе, що надіслано покупцю, записується в листування (orders/{id}/messages) — його видно в адмінці.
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
      before.paymentClaimed !== after.paymentClaimed ||
      ttnAdded ||
      before.total !== after.total ||
      before.bonusCredited !== after.bonusCredited ||
      before.items.length !== after.items.length
    if (!visible) return

    await runTrigger('onOrderTelegram', { orderId, number: after.number, from: before.status, to: after.status }, async () => {
      await refreshSeller(orderId, after)
      const n = after.number

      if (linked) await notifySeller(orderId, after, `📲 Покупець ${n} підписався на бота — тепер йому можна писати й надсилати фото з адмінки.`)

      if (statusChanged && after.status === 'confirmed' && !after.payment.paid) await sendRequisites(orderId, after)

      if (paidNow && after.status !== 'cancelled') {
        await toCustomer(orderId, after, `💚 Оплату за замовлення ${n} отримано, дякуємо! Готуємо рослини до відправки — щойно відправимо, надішлю номер накладної.`)
      }

      if ((statusChanged && after.status === 'shipped') || (ttnAdded && after.status === 'shipped' && !statusChanged)) {
        const text = after.ttn
          ? `🚚 Замовлення ${n} відправлено Новою Поштою!\nНомер накладної (ТТН): <code>${after.ttn}</code>\n\nНатисніть «Скопіювати ТТН» і вставте номер у застосунку «Нова пошта» — або відстежте на сайті.`
          : `🚚 Замовлення ${n} відправлено! Номер накладної надішлю окремо.`
        // Посиланням з Telegram застосунок Нової Пошти не відкривається (вбудований браузер) — тож номер копіюється кнопкою
        const kb: Keyboard | undefined = after.ttn
          ? [[{ text: '📋 Скопіювати ТТН', copy_text: { text: after.ttn } }], [{ text: '📦 Відстежити на сайті', url: trackingUrl(after.ttn) }]]
          : undefined
        await toCustomer(orderId, after, text, kb)
      }

      if (statusChanged && after.status === 'done') {
        const bonus = after.userId && after.bonusEarned > 0 ? `\n🎁 На ваш бонусний рахунок нараховано ${formatUah(after.bonusEarned)} — ними можна оплатити частину наступного замовлення.` : ''
        await toCustomer(orderId, after, `🎉 Замовлення ${n} виконане. Дякуємо, що обрали нас! Нехай рослини швидко приживуться 🌵${bonus}`)
        await askReview(orderId, after)
      }

      if (statusChanged && after.status === 'cancelled') {
        await toCustomer(orderId, after, `Замовлення ${n} скасовано. Якщо це помилка чи є питання — просто напишіть сюди.`)
      }
    })
  },
)

/** Текст реквізитів для замовлення (HTML); реквізитів немає — порожній рядок */
export async function requisitesText(order: TgOrder): Promise<string> {
  const requisites = await getRequisites()
  if (!requisites) return ''
  return `💳 Замовлення ${order.number} підтверджене!\nДо сплати: <b>${formatUah(order.total)}</b>\n\n${escapeHtml(requisites)}`
}

/** Реквізити покупцю (з кнопкою «Я оплатив(ла)»). Повертає, чи надіслано */
export async function sendRequisites(orderId: string, order: TgOrder): Promise<'sent' | 'no-requisites' | 'not-subscribed'> {
  const text = await requisitesText(order)
  if (!text) {
    await notifySeller(orderId, order, `⚠️ ${order.number} підтверджене, але реквізити для оплати ще не задані — впишіть їх в адмінці («Інструменти» → «Налаштування») і натисніть «Надіслати реквізити».`)
    return 'no-requisites'
  }
  const ok = await toCustomer(orderId, order, text, [[{ text: '✅ Я оплатив(ла)', callback_data: `c:paid:${orderId}` }]])
  return ok ? 'sent' : 'not-subscribed'
}

/** Перше повідомлення покупцю, коли він підписався: що замовив і що буде далі */
export async function customerWelcome(orderId: string, order: TgOrder) {
  const items = order.items
    .filter((i) => i.qty > 0)
    .map((i) => `• ${escapeHtml(itemLabel(i))} × ${i.qty}`)
    .join('\n')
  const next: Record<TgOrder['status'], string> = {
    new: 'Найближчим часом надішлю сюди фото ваших рослин — ви підтвердите замовлення, і я надішлю реквізити для оплати.',
    confirmed: order.payment.paid ? 'Оплату отримано — готуємо до відправки.' : 'Замовлення підтверджене — чекаємо на оплату.',
    shipped: order.ttn ? `Замовлення вже відправлено, ТТН: <code>${order.ttn}</code>` : 'Замовлення вже в дорозі.',
    done: 'Замовлення виконане — дякуємо!',
    cancelled: 'Це замовлення скасоване.',
  }
  await toCustomer(
    orderId,
    order,
    `🌵 Вітаю! Ви стежите за замовленням <b>${order.number}</b>:\n${items}\n\nДо сплати: <b>${formatUah(order.total)}</b>${order.freeShipping ? '\nДоставка безкоштовна 🚚' : ''}\n\n${next[order.status]}\n\nЯкщо є питання — просто напишіть сюди, я відповім.`,
  )
  // Підписався вже після підтвердження — реквізити одразу
  if (order.status === 'confirmed' && !order.payment.paid) await sendRequisites(orderId, order)
}

// ───────────────────────── Відгуки (reviews/{orderId}) ─────────────────────────

export const STARS = (n: number) => '⭐'.repeat(n)

/** Попросити відгук: оцінка зірочками (c:r<1-5>:<orderId>), далі — кілька слів чи фото. Повертає, чи надіслано */
export async function askReview(orderId: string, order: TgOrder): Promise<boolean> {
  const done = await getFirestore().collection('reviews').doc(orderId).get()
  if (done.exists && done.data()?.rating) return false
  return toCustomer(
    orderId,
    order,
    `💚 Будемо дуже вдячні за ваш відгук! Як вам рослинки й замовлення ${order.number}? Оцініть, будь ласка:`,
    [
      [1, 2, 3, 4, 5].map((r) => ({ text: `${r}⭐`, callback_data: `c:r${r}:${orderId}` })),
    ],
  )
}
