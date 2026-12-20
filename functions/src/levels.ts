import type { Firestore, Transaction } from 'firebase-admin/firestore'
import { orderValue } from './promo.js'

/**
 * На скільки покупець уже купив — усі «Виконані» замовлення за повною ціною (orderValue), копійки.
 * Рахуємо щоразу з замовлень, а не зберігаємо окремо: змінили статус чи суму — рівень одразу правильний.
 * Так само рахує сайт (web/src/features/account/level.ts).
 */
export async function spentByUser(tx: Transaction, db: Firestore, uid: string): Promise<number> {
  const done = await tx.get(db.collection('orders').where('userId', '==', uid).where('status', '==', 'done').select('total', 'items', 'adjustment'))
  return done.docs.reduce((sum, d) => sum + orderValue(d.data() as Parameters<typeof orderValue>[0]), 0)
}
