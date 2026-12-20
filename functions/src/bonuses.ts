import { FieldValue, type DocumentReference, type Firestore, type Transaction } from 'firebase-admin/firestore'

// Скільки нараховувати (відсоток, вітальні бонуси) — налаштування магазину, див. promo.ts

export type BonusEntryType = 'spend' | 'earn' | 'refund' | 'revoke' | 'welcome' | 'welcomeRevoke'

export const bonusAccountRef = (db: Firestore, uid: string) => db.collection('bonuses').doc(uid)

/**
 * Змінює баланс і пише рядок в історію в межах транзакції.
 * `delta` у копійках: додатне — нарахування, від'ємне — списання.
 */
export function applyBonus(
  tx: Transaction,
  db: Firestore,
  uid: string,
  delta: number,
  entry: { type: BonusEntryType; orderId: string; orderNumber: string },
  /** Додаткові поля рахунку, що записуються тим самим set (напр. welcomeGranted). */
  accountFields: Record<string, unknown> = {},
) {
  const account: DocumentReference = bonusAccountRef(db, uid)
  tx.set(
    account,
    { ...accountFields, balance: FieldValue.increment(delta), updatedAt: FieldValue.serverTimestamp() },
    { merge: true },
  )
  tx.create(account.collection('history').doc(), {
    ...entry,
    amount: delta,
    createdAt: FieldValue.serverTimestamp(),
  })
}

/**
 * Вітальні бонуси — один раз на номер телефону, а не лише на акаунт (прохання власниці 20.12.2026): інакше нова пошта щоразу дає їх знову.
 * Перевіряємо на першому замовленні акаунта: за цим номером уже замовляв інший акаунт — повертає, скільки треба зняти (копійки).
 * Гостьові й скасовані замовлення не рахуються. Лише читає — викликати до записів у транзакції.
 */
export async function welcomeToRevoke(tx: Transaction, db: Firestore, uid: string, phone: string): Promise<number> {
  const account = (await tx.get(bonusAccountRef(db, uid))).data()
  const balance = (account?.balance as number | undefined) ?? 0
  if (balance <= 0 || account?.welcomeRevoked) return 0
  const orders = db.collection('orders')
  const live = (d: { data(): Record<string, unknown> }) => d.data().status !== 'cancelled'
  if ((await tx.get(orders.where('userId', '==', uid).select('status'))).docs.some(live)) return 0
  const digits = phone.replace(/\D/g, '').slice(-10)
  const same = await tx.get(orders.where('delivery.phone', 'in', [digits, `38${digits}`, `+38${digits}`]).select('status', 'userId'))
  if (!same.docs.some((d) => live(d) && d.data().userId && d.data().userId !== uid)) return 0
  const welcome = await tx.get(bonusAccountRef(db, uid).collection('history').where('type', '==', 'welcome').limit(1))
  return Math.min(balance, (welcome.docs[0]?.data().amount as number | undefined) ?? 0)
}
