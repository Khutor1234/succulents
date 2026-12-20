import { getFirestore } from 'firebase-admin/firestore'
import { onDocumentUpdated } from 'firebase-functions/firestore'
import { runTrigger } from './observability.js'
import {
  configured,
  escapeHtml,
  getRequisites,
  notifySeller,
  refreshSeller,
  sendFlow,
  TELEGRAM_SECRETS,
  type TgOrder,
} from './telegram.js'

/**
 * Будь-яка зміна замовлення (з адмінки чи з бота) → оновлюємо повідомлення продавця в Telegram
 * і пишемо покупцю, якщо він підписаний на бота:
 * - «Підтверджене» → реквізити й кнопка «Я оплатив(ла)»;
 * - оплату позначено → «Оплату отримано»;
 * - «Відправлене» / додано ТТН → номер і посилання на відстеження;
 * - «Виконане» → дякуємо, скільки бонусів нараховано;
 * - «Скасоване» → повідомлення про скасування.
 * Тексти й кнопки — з «Шляху покупця» (botFlow.ts, tgSettings/flow).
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

      if (paidNow && after.status !== 'cancelled') await sendFlow('paid', orderId, after)

      if ((statusChanged && after.status === 'shipped') || (ttnAdded && after.status === 'shipped' && !statusChanged)) {
        await sendFlow(after.ttn ? 'shipped' : 'shippedNoTtn', orderId, after)
      }

      if (statusChanged && after.status === 'done') {
        await sendFlow('done', orderId, after)
        await askReview(orderId, after)
      }

      if (statusChanged && after.status === 'cancelled') await sendFlow('cancelled', orderId, after)
    })
  },
)

/** Реквізити покупцю (з кнопкою «Я оплатив(ла)»). Повертає, чи надіслано */
export async function sendRequisites(orderId: string, order: TgOrder): Promise<'sent' | 'no-requisites' | 'not-subscribed'> {
  const requisites = await getRequisites()
  if (!requisites) {
    await notifySeller(orderId, order, `⚠️ ${order.number} підтверджене, але реквізити для оплати ще не задані — впишіть їх в адмінці («Налаштування») і натисніть «Надіслати реквізити».`)
    return 'no-requisites'
  }
  const ok = await sendFlow('requisites', orderId, order, { реквізити: escapeHtml(requisites) })
  return ok ? 'sent' : 'not-subscribed'
}

/** Перше повідомлення покупцю, коли він підписався: що замовив і що буде далі */
export async function customerWelcome(orderId: string, order: TgOrder) {
  // Підписався пізніше — на якому етапі замовлення зараз
  const stage: Record<Exclude<TgOrder['status'], 'new'>, string> = {
    confirmed: order.payment.paid ? 'Оплату отримано — готуємо до відправки.' : 'Замовлення підтверджене — чекаємо на оплату.',
    shipped: order.ttn ? `Замовлення вже відправлено, ТТН: <code>${order.ttn}</code>` : 'Замовлення вже в дорозі.',
    done: 'Замовлення виконане — дякуємо!',
    cancelled: 'Це замовлення скасоване.',
  }
  if (order.status === 'new') await sendFlow('welcome', orderId, order)
  else await sendFlow('welcomeLater', orderId, order, { етап: stage[order.status] })
  // Підписався вже після підтвердження — реквізити одразу
  if (order.status === 'confirmed' && !order.payment.paid) await sendRequisites(orderId, order)
}

// ───────────────────────── Відгуки (reviews/{orderId}) ─────────────────────────

export const STARS = (n: number) => '⭐'.repeat(n)

/** Попросити відгук: оцінка зірочками (c:r<1-5>:<orderId>), далі — кілька слів чи фото. Повертає, чи надіслано */
export async function askReview(orderId: string, order: TgOrder): Promise<boolean> {
  const done = await getFirestore().collection('reviews').doc(orderId).get()
  if (done.exists && done.data()?.rating) return false
  return sendFlow('review', orderId, order)
}
