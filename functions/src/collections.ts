import { FieldValue, getFirestore, Timestamp, type DocumentReference, type Firestore } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/https'
import { withLogging } from './observability.js'
import type { Order } from './schema.js'

/** Категорія «Рослини» (web/src/lib/plants.ts) — у колекцію йдуть лише вони, без ґрунту й горщиків */
const PLANT_CATEGORY = 'plants'
/** Форми з тегів товару → особливості рослини (web/src/lib/plantTraits.ts) */
const FORMS = ['variegata', 'cristata', 'monstrose']

export const collectionRef = (db: Firestore, uid: string) => db.collection('collections').doc(uid)

/** Порожня колекція: приватна, доки власник сам її не відкриє */
const NEW_COLLECTION = { public: false, blocked: false, name: '', about: '' }

const kyivDay = (d: Date) => d.toLocaleDateString('sv-SE', { timeZone: 'Europe/Kyiv' })

/**
 * Рослини з виконаного замовлення → у колекцію покупця, рівно один раз: позначка `collected` у замовленні ставиться в тій самій
 * транзакції, тож видалена з колекції рослина не повернеться. Номера замовлення й ціни в колекцію не пишемо — її можуть бачити інші.
 * Повертає, скільки карток додано.
 */
export async function collectOrder(db: Firestore, orderRef: DocumentReference): Promise<number> {
  return db.runTransaction(async (tx) => {
    const order = (await tx.get(orderRef)).data() as (Order & { collected?: boolean; createdAt?: Timestamp }) | undefined
    if (!order?.userId || order.status !== 'done' || order.collected) return 0
    const items = order.items.filter((i) => i.qty > 0)
    const collection = collectionRef(db, order.userId)
    const [profile, ...snaps] = await tx.getAll(
      collection,
      ...items.map((i) => db.collection('products').doc(i.productId)),
      ...items.map((i) => db.collection('deletedProducts').doc(i.productId)),
    )
    let added = 0
    items.forEach((item, n) => {
      const product = snaps[n].data() ?? snaps[n + items.length].data()?.product
      // Товар давно видалено — впізнаємо рослину за латинською назвою («Echeveria …»): решта товарів названі українською
      const isPlant = product ? product.category === PLANT_CATEGORY : /^[A-Z][a-z]+ /.test(item.name.uk)
      if (!isPlant) return
      const forms = FORMS.filter((f) => product?.tags?.includes(f))
      tx.create(collection.collection('plants').doc(), {
        source: 'shop',
        productId: item.productId,
        name: item.name.uk.slice(0, 120),
        shopImage: item.image ?? product?.images?.[0] ?? '',
        photo: '',
        note: '',
        qty: item.qty,
        acquired: kyivDay(order.createdAt?.toDate() ?? new Date()),
        traits: forms.length ? { forms } : {},
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })
      added++
    })
    if (!profile.exists) tx.create(collection, { ...NEW_COLLECTION, updatedAt: FieldValue.serverTimestamp() })
    else if (added) tx.update(collection, { updatedAt: FieldValue.serverTimestamp() })
    tx.update(orderRef, { collected: true })
    return added
  })
}

/**
 * Викликається, коли відкривають колекцію: дописує рослини з виконаних замовлень, яких там ще немає, —
 * зокрема куплені до появи колекцій. Покупець — лише свою, продавець — будь-чию (uid).
 */
export const syncCollection = onCall(withLogging('syncCollection', async (request) => {
  if (!request.auth) throw new HttpsError('unauthenticated', 'Sign in first')
  const other = (request.data as { uid?: unknown } | null)?.uid
  if (other !== undefined && (typeof other !== 'string' || !/^[^/]{1,128}$/.test(other))) throw new HttpsError('invalid-argument', 'Bad uid')
  const uid = other ?? request.auth.uid
  if (uid !== request.auth.uid && request.auth.token.role !== 'seller') throw new HttpsError('permission-denied', 'Not yours')

  const db = getFirestore()
  const orders = await db.collection('orders').where('userId', '==', uid).where('status', '==', 'done').get()
  let added = 0
  // По одному: усі замовлення правлять той самий документ колекції
  for (const o of orders.docs) if (!o.data().collected) added += await collectOrder(db, o.ref)
  return { added }
}, (r) => r))
