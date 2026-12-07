import { getFirestore } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/https'
import { z } from 'zod'
import { withLogging } from './observability.js'
import { sendRequisites } from './onOrderTelegram.js'
import { configured, deliverToCustomer, TELEGRAM_SECRETS, type TgOrder } from './telegram.js'

/** Фото лише з нашого сховища (адмінка завантажує їх у orders/<id>/) */
const STORAGE_HOST = process.env.FUNCTIONS_EMULATOR === 'true' ? String.raw`http://(?:127\.0\.0\.1|localhost):9199` : String.raw`https://firebasestorage\.googleapis\.com`
const photoUrl = z.string().regex(new RegExp(String.raw`^${STORAGE_HOST}/v0/b/[^/]+/o/orders%2F`))

const schema = z.discriminatedUnion('action', [
  // Повідомлення покупцю (текст і, можливо, фото); askConfirm — під ним кнопки «Так, підтверджую» / «Маю питання»
  z.object({
    action: z.literal('send'),
    orderId: z.string().min(1).max(128),
    text: z.string().trim().max(3000).default(''),
    photos: z.array(photoUrl).max(20).default([]),
    askConfirm: z.boolean().default(false),
  }),
  // Реквізити ще раз
  z.object({ action: z.literal('requisites'), orderId: z.string().min(1).max(128) }),
])

/**
 * Адмінка → покупцю в Telegram: листування й фото на підтвердження (картка замовлення, блок «Telegram»).
 * Усе надіслане записується в листування (chats/{chatId}/messages). Те саме з Telegram — telegramBot.ts.
 */
export const orderChat = onCall({ secrets: TELEGRAM_SECRETS }, withLogging('orderChat', async (request) => {
  if (request.auth?.token.role !== 'seller') throw new HttpsError('permission-denied', 'Sellers only')
  const parsed = schema.safeParse(request.data)
  if (!parsed.success) throw new HttpsError('invalid-argument', 'Invalid data', parsed.error.issues)
  if (!configured()) throw new HttpsError('failed-precondition', 'Telegram is not configured')
  const data = parsed.data

  const snap = await getFirestore().collection('orders').doc(data.orderId).get()
  const order = snap.data() as TgOrder | undefined
  if (!order) throw new HttpsError('not-found', 'Order not found')
  const chatId = order.telegram?.chatId
  if (!chatId) return { result: 'not-subscribed' as const }

  if (data.action === 'requisites') return { result: await sendRequisites(data.orderId, order) }

  if (!data.text && !data.photos.length && !data.askConfirm) throw new HttpsError('invalid-argument', 'Empty message')
  try {
    await deliverToCustomer(data.orderId, order, { text: data.text, photos: data.photos, askConfirm: data.askConfirm })
  } catch (e) {
    throw new HttpsError('unavailable', `Telegram: ${e instanceof Error ? e.message : String(e)}`)
  }
  return { result: 'sent' as const }
}))
