import { logger } from 'firebase-functions'
import { onDocumentCreated } from 'firebase-functions/firestore'
import { runTrigger } from './observability.js'
import { customerWelcome } from './onOrderTelegram.js'
import { configured, formatOrderMessage, postSellerOrder, TELEGRAM_SECRETS, type TgOrder } from './telegram.js'

export { formatOrderMessage } from './telegram.js'

/**
 * Нове замовлення → повідомлення продавцю в Telegram з усією інформацією і кнопками наступного кроку.
 * Якщо покупець уже підписаний на бота (його акаунт підписувався раніше) — і йому «замовлення прийнято».
 * Секрети задаються командою: firebase functions:secrets:set TELEGRAM_BOT_TOKEN (локально — functions/.secret.local).
 */
export const onOrderCreated = onDocumentCreated(
  { document: 'orders/{orderId}', secrets: TELEGRAM_SECRETS },
  async (event) => {
    const order = event.data?.data() as TgOrder | undefined
    if (!order) return
    const orderId = event.params.orderId
    await runTrigger('onOrderCreated', { orderId, number: order.number, uid: order.userId }, async () => {
      const text = formatOrderMessage(order)
      if (!configured()) {
        logger.warn('Telegram is not configured, skipping notification. Message:\n' + text)
        return
      }
      // Помилка тут кидається далі — Functions повторять спробу, якщо Telegram тимчасово недоступний
      await postSellerOrder(orderId, order)
      if (order.telegram?.chatId) await customerWelcome(orderId, order)
    })
    // Email продавцю й покупцю — додамо, коли з'явиться домен (Resend + SPF/DKIM).
  },
)
