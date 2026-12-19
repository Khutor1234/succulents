import type { Firestore, Transaction } from 'firebase-admin/firestore'

/**
 * На скільки покупець уже купив — сплачене (без списаних бонусів) у всіх «Виконаних» замовленнях, копійки.
 * Рахуємо щоразу з замовлень, а не зберігаємо окремо: змінили статус чи суму — рівень одразу правильний.
 * Так само рахує сайт (web/src/features/account/level.ts).
 */
export async function spentByUser(tx: Transaction, db: Firestore, uid: string): Promise<number> {
  const done = await tx.get(db.collection('orders').where('userId', '==', uid).where('status', '==', 'done').select('total'))
  return done.docs.reduce((sum, d) => sum + ((d.data().total as number | undefined) ?? 0), 0)
}
