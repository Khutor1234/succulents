import { getFirestore } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/https'
import { z } from 'zod'
import { withLogging } from './observability.js'
import { sendRequisites } from './onOrderTelegram.js'
import { confirmButtons, configured, escapeHtml, logMessage, sendPhotos, send, TELEGRAM_SECRETS, type TgOrder } from './telegram.js'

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
 * Усе надіслане записується в orders/{id}/messages.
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

  const text = data.text
  const confirm = data.askConfirm ? `Усе підходить — підтверджуєте замовлення ${order.number}?` : ''
  if (!text && !data.photos.length && !confirm) throw new HttpsError('invalid-argument', 'Empty message')
  try {
    if (data.photos.length) {
      // Підпис під фото (до 1024 символів); довший текст — окремим повідомленням
      const caption = text.length <= 1000 ? text : ''
      await sendPhotos(chatId, data.photos, escapeHtml(caption))
      if (!caption && text) await send(chatId, escapeHtml(text))
    } else if (text && !confirm) {
      await send(chatId, escapeHtml(text))
    }
    if (confirm) {
      // Без фото текст іде разом із питанням — одним повідомленням
      const body = !data.photos.length && text ? `${escapeHtml(text)}\n\n${confirm}` : confirm
      await send(chatId, body, confirmButtons(data.orderId))
    }
  } catch (e) {
    throw new HttpsError('unavailable', `Telegram: ${e instanceof Error ? e.message : String(e)}`)
  }
  await logMessage(data.orderId, 'seller', text, data.photos)
  if (confirm) await logMessage(data.orderId, 'bot', `${confirm} [Так, підтверджую] [Маю питання]`)
  return { result: 'sent' as const }
}))
