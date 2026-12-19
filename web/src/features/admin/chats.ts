import { collection, doc, getDocs, onSnapshot, orderBy, query, serverTimestamp, updateDoc, where, type Timestamp } from 'firebase/firestore'
import { httpsCallable } from 'firebase/functions'
import { useEffect, useState } from 'react'
import { db, functions } from '../../firebase/config'
import type { Order } from '../../lib/types'

/**
 * Чати з покупцями в Telegram (адмінка → Замовлення → Чати). Одна розмова на покупця — через усі його замовлення.
 * Пишуть їх функції (functions/src/telegram.ts, logMessage): chats/{chatId} і chats/{chatId}/messages.
 */

export interface ChatSummary {
  id: string
  name: string
  phone: string
  lastText: string
  lastFrom: 'customer' | 'seller' | 'bot'
  lastAt?: Timestamp
  lastOrderId: string
  lastOrderNumber: string
  unread?: number
}

export interface ChatMessage {
  id: string
  from: 'customer' | 'seller' | 'bot'
  text: string
  photos: string[]
  /** Підписи кнопок під повідомленням — як їх бачить покупець */
  buttons?: string[]
  /** Голосові, відео, «кружечки», аудіо, файли з Telegram (functions/src/telegram.ts, saveTelegramFile) */
  attachments?: { kind: 'voice' | 'audio' | 'video' | 'video_note' | 'document'; url: string; name?: string }[]
  orderId?: string
  orderNumber?: string
  at?: Timestamp
}

/** Список чатів — новіші вгорі, живий */
// Останній відомий список — щоб, повернувшись на огляд чи в «Чати», не чекати знову
let lastChats: ChatSummary[] | null = null

export function useChats() {
  const [chats, setChats] = useState(lastChats)
  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'chats'), orderBy('lastAt', 'desc')),
        (snap) => setChats((lastChats = snap.docs.map((d) => ({ id: d.id, ...d.data() }) as ChatSummary))),
        () => setChats([]),
      ),
    [],
  )
  return chats
}

/** Один чат (для кнопки «Чат з покупцем» у картці замовлення — число непрочитаних) */
export function useChat(chatId: string | undefined) {
  const [chat, setChat] = useState<ChatSummary | null>(null)
  useEffect(() => {
    if (!chatId) return
    return onSnapshot(
      doc(db, 'chats', chatId),
      (s) => setChat(s.exists() ? ({ id: s.id, ...s.data() } as ChatSummary) : null),
      () => setChat(null),
    )
  }, [chatId])
  return chatId ? chat : null
}

/** Замовлення покупця з цим чатом — живі (статус, оплата), новіші першими */
export function useChatOrders(chatId: string) {
  const [orders, setOrders] = useState<Order[]>([])
  useEffect(
    () =>
      onSnapshot(query(collection(db, 'orders'), where('telegram.chatId', '==', Number(chatId))), (snap) =>
        setOrders(
          snap.docs
            .map((d) => ({ id: d.id, ...d.data() }) as Order)
            .sort((a, b) => (b.createdAt?.toMillis() ?? 0) - (a.createdAt?.toMillis() ?? 0)),
        ),
      ),
    [chatId],
  )
  return orders
}

/** Усі повідомлення чату за весь час: нові (chats/{id}/messages, живі) + старі з замовлень (orders/{id}/messages, до 08.12.2026) */
export function useChatMessages(chatId: string, orders: Order[]) {
  const [live, setLive] = useState<ChatMessage[] | null>(null)
  const [legacy, setLegacy] = useState<ChatMessage[]>([])
  const orderIds = orders.map((o) => o.id).join(',')

  useEffect(
    () =>
      onSnapshot(
        query(collection(db, 'chats', chatId, 'messages'), orderBy('at')),
        (snap) => setLive(snap.docs.map((d) => ({ id: d.id, photos: [], text: '', ...d.data() }) as unknown as ChatMessage)),
        () => setLive([]),
      ),
    [chatId],
  )

  useEffect(() => {
    let cancelled = false
    const list = orderIds ? orderIds.split(',') : []
    Promise.all(
      list.map(async (id) => {
        const snap = await getDocs(collection(db, 'orders', id, 'messages'))
        const number = orders.find((o) => o.id === id)?.number
        return snap.docs.map((d) => ({ id: `old-${d.id}`, photos: [], text: '', ...d.data(), orderId: id, orderNumber: number }) as unknown as ChatMessage)
      }),
    )
      .then((all) => !cancelled && setLegacy(all.flat()))
      .catch(() => {})
    return () => {
      cancelled = true
    }
    // orders потрібні лише для номерів; перечитуємо, коли змінився склад замовлень
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orderIds])

  if (live === null) return null
  return [...legacy, ...live].sort((a, b) => (a.at?.toMillis() ?? Date.now()) - (b.at?.toMillis() ?? Date.now()))
}

export function markChatRead(chatId: string) {
  return updateDoc(doc(db, 'chats', chatId), { unread: 0, readAt: serverTimestamp() })
}

type ChatRequest =
  | { action: 'send'; orderId: string; text: string; photos: string[]; askConfirm: boolean }
  | { action: 'requisites'; orderId: string }
export const orderChat = httpsCallable<ChatRequest, { result: 'sent' | 'not-subscribed' | 'no-requisites' }>(functions, 'orderChat')

/** Адреса чату з покупцем в адмінці; about — замовлення, про яке писати */
export const chatHref = (chatId: string | number, about?: string) =>
  `/admin/orders?tab=chats&chat=${chatId}${about ? `&about=${about}` : ''}`
