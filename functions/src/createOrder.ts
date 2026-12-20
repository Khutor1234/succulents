import { randomBytes } from 'node:crypto'
import { FieldValue, getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { HttpsError, onCall } from 'firebase-functions/https'
import { applyBonus, bonusAccountRef, welcomeToRevoke } from './bonuses.js'
import { withLogging } from './observability.js'
import { bonusLimit, levelOf, orderBonus, orderValue, parsePromo, promoPrices } from './promo.js'
import { spentByUser } from './levels.js'
import { createOrderSchema, itemKinds, itemPhoto, type Localized, type Order, type OrderItem } from './schema.js'



interface OrderResult {
  number: string
  total: number
  bonusUsed: number
  bonusEarned: number
  /** Ключ для посилання t.me/бот?start=<ключ> — кнопка «Стежити за замовленням у Telegram» */
  telegramKey?: string
  /** Акаунт уже підписаний на бота (з минулого замовлення) — оновлення прийдуть самі */
  telegramLinked?: boolean
}

interface ProductDoc {
  category: string
  genus?: string
  name: Localized
  price: number
  stock: number
  isActive: boolean
  /** false — рослина не на продаж (покупці бачать «немає в наявності»). Не вказано — продається. */
  forSale?: boolean
  images?: string[]
  tags?: string[]
  cuttingPhoto?: string
  babyPhoto?: string
}

/**
 * Створює замовлення. Працює і для гостей, і для залогінених.
 * Ціни й залишки беруться тільки з бази, а не з браузера.
 */
export const createOrder = onCall(withLogging('createOrder', async (request) => {
  const parsed = createOrderSchema.safeParse(request.data)
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid order data', parsed.error.issues)
  }
  const { customer, lang } = parsed.data
  const uid = request.auth?.uid ?? null
  // Гість бонусів не має, навіть якщо браузер надіслав useBonuses: true.
  const useBonuses = parsed.data.useBonuses && uid !== null

  // Якщо той самий товар прийшов кількома рядками — об'єднуємо.
  const qtyById = new Map<string, number>()
  // Набір «Разом дешевше». Чи діє знижка — вирішуємо нижче, за даними з бази
  const bundleById = new Map<string, string | undefined>()
  for (const { productId, qty, bundle } of parsed.data.items) {
    qtyById.set(productId, (qtyById.get(productId) ?? 0) + qty)
    bundleById.set(productId, bundle)
  }

  const db = getFirestore()
  const orderRef = db.collection('orders').doc()
  const counterRef = db.collection('counters').doc('orders')
  // Захист від подвійного замовлення (див. requestId у schema.ts). Ці документи читає й пише лише сервер
  const requestRef = parsed.data.requestId ? db.collection('orderRequests').doc(parsed.data.requestId) : null

  const outcome = await db.runTransaction(async (tx) => {
    const productRefs = [...qtyById.keys()].map((id) => db.collection('products').doc(id))
    const settingsRef = db.collection('settings').doc('categories')
    const shopRef = db.collection('settings').doc('shop')
    if (requestRef) {
      const previous = await tx.get(requestRef)
      if (previous.exists) {
        const saved = previous.data() as { uid: string | null; orderId: string; result: OrderResult }
        // Чужа мітка (вгадати її неможливо, але про всяк випадок) — не показуємо чуже замовлення
        if (saved.uid !== uid) throw new HttpsError('already-exists', 'Duplicate request')
        return { orderId: saved.orderId, ...saved.result, repeated: true }
      }
    }
    const [counterSnap, settingsSnap, shopSnap, ...productSnaps] = await tx.getAll(counterRef, settingsRef, shopRef, ...productRefs)
    const promo = parsePromo(shopSnap.data())
    // Баланс читаємо в тій самій транзакції — тоді два одночасні замовлення не спишуть ті самі бонуси двічі.
    const bonusSnap = useBonuses && uid ? await tx.get(bonusAccountRef(db, uid)) : null
    // Акаунт уже підписаний на Telegram-бота — нове замовлення прив'язується саме
    const linkSnap = uid ? await tx.get(db.collection('telegramLinks').doc(uid)) : null
    const spent = uid ? await spentByUser(tx, db, uid) : 0
    // За цим номером вітальні бонуси вже отримував інший акаунт — знімаємо. Хотів ними платити — спершу кажемо: сума інша, ніж він бачив
    const revoke = uid ? await welcomeToRevoke(tx, db, uid, customer.phone) : 0
    if (uid && revoke > 0 && useBonuses) {
      applyBonus(tx, db, uid, -revoke, { type: 'welcomeRevoke', orderId: '', orderNumber: '' }, { welcomeRevoked: true })
      return null
    }
    const linkedChat = linkSnap?.data()?.chatId as number | undefined

    // Товари зі схованих в адмінці категорій замовити не можна.
    const hiddenCategories = new Set(
      ((settingsSnap.data()?.items ?? []) as { id: string; visible: boolean }[]).filter((c) => !c.visible).map((c) => c.id),
    )

    const items: OrderItem[] = productSnaps.map((snap) => {
      const product = snap.data() as ProductDoc | undefined
      const qty = qtyById.get(snap.id)!
      if (!product || !product.isActive || hiddenCategories.has(product.category)) {
        throw new HttpsError('not-found', `Product ${snap.id} is not available`, { productId: snap.id })
      }
      // Не на продаж — для покупця так само «недоступний», але в журналі видно окрему причину
      if (product.forSale === false) {
        throw new HttpsError('not-found', `Product ${snap.id} is not for sale`, { productId: snap.id })
      }
      // Чи продавати — вирішує лише «У продажу» (forSale, вище); у продажу — увесь залишок
      const available = product.stock
      if (available < qty) {
        throw new HttpsError('failed-precondition', `Not enough stock for ${snap.id}`, {
          productId: snap.id,
          available,
        })
      }
      const image = itemPhoto(product)
      const kinds = itemKinds(product.tags)
      return { productId: snap.id, name: product.name, price: product.price, qty, ...(image ? { image } : {}), ...(kinds.length ? { kinds } : {}) }
    })

    // Рівень — виконані замовлення разом із цим (за повною ціною): досягли суми — знижка вже тут. Гість рівня не має
    const level = uid ? levelOf(spent + orderValue({ items }), promo) : undefined

    // Знижки: набір — лише 3 рослини справді одного роду
    const genusByBundle = new Map<string, Set<string>>()
    for (const snap of productSnaps) {
      const key = bundleById.get(snap.id)
      if (!key) continue
      const p = snap.data() as ProductDoc
      const genus = p.category === 'plants' ? p.genus || p.name.uk.split(/\s+/)[0] : `${snap.id}:not-a-plant`
      genusByBundle.set(key, (genusByBundle.get(key) ?? new Set<string>()).add(genus))
    }
    const prices = promoPrices(
      items.map((i) => {
        const bundle = bundleById.get(i.productId)
        return { productId: i.productId, price: i.price, bundle: bundle && genusByBundle.get(bundle)?.size === 1 ? bundle : undefined }
      }),
      promo,
      level?.percent,
    )
    for (const item of items) {
      const p = prices.get(item.productId)
      if (p?.promo) Object.assign(item, { basePrice: item.price, price: p.price, promo: p.promo })
    }

    if (uid && revoke > 0) applyBonus(tx, db, uid, -revoke, { type: 'welcomeRevoke', orderId: '', orderNumber: '' }, { welcomeRevoked: true })
    for (const item of items) {
      tx.update(db.collection('products').doc(item.productId), { stock: FieldValue.increment(-item.qty) })
    }

    const next = ((counterSnap.data()?.last as number | undefined) ?? 1000) + 1
    tx.set(counterRef, { last: next })
    const number = `SC-${next}`

    const subtotal = items.reduce((sum, i) => sum + i.price * i.qty, 0)
    // Мінімальне замовлення — за товари, до знижки бонусами (сайт теж не пускає далі кошика).
    if (subtotal < promo.minOrder) {
      throw new HttpsError('failed-precondition', 'Order is below the minimum amount', { reason: 'min-order', minOrder: promo.minOrder, subtotal })
    }
    const freeShipping = promo.freeShipFrom > 0 && subtotal >= promo.freeShipFrom
    const balance = Math.max(0, (bonusSnap?.data()?.balance as number | undefined) ?? 0)
    const bonusUsed = Math.min(balance, bonusLimit(subtotal, promo))
    const total = subtotal - bonusUsed
    if (uid && bonusUsed > 0) {
      applyBonus(tx, db, uid, -bonusUsed, { type: 'spend', orderId: orderRef.id, orderNumber: number })
    }

    const telegramKey = randomBytes(12).toString('base64url')
    const order: Order & { telegram: { key: string; chatId?: number } } = {
      number,
      userId: uid,
      // Залогіненому — завжди email акаунта (на сайті поле заблоковане); гість вводить свій.
      email: request.auth?.token.email ?? customer.email,
      accessToken: randomBytes(16).toString('hex'),
      items,
      subtotal,
      bonusUsed,
      ...(freeShipping ? { freeShipping } : {}),
      total,
      // Нараховуємо з фактично сплаченої суми; самі бонуси зарахуються, коли замовлення стане «Виконане».
      bonusEarned: uid ? orderBonus({ full: items.reduce((sum, i) => sum + (i.basePrice ?? i.price) * i.qty, 0), goods: subtotal, paid: total }, promo) : 0,
      // Відсоток на момент замовлення — якщо його змінять пізніше, виправлення замовлення рахує за обіцяним покупцю
      bonusPercent: promo.bonusPercent,
      maxBenefit: promo.maxBenefit,
      maxBonusPay: promo.maxBonusPay,
      ...(level ? { level: { name: level.name, percent: level.percent } } : {}),
      status: 'new',
      delivery: {
        fullName: customer.fullName,
        phone: customer.phone,
        city: customer.city,
        warehouse: customer.warehouse,
        comment: customer.comment ?? '',
      },
      payment: { method: customer.paymentMethod, paid: false },
      lang,
      telegram: { key: telegramKey, ...(linkedChat ? { chatId: linkedChat } : {}) },
    }
    // Питання покупця в боті тепер ідуть до цього (найновішого) замовлення
    if (linkedChat) tx.set(db.collection('telegramChats').doc(String(linkedChat)), { orderId: orderRef.id, at: FieldValue.serverTimestamp() }, { merge: true })
    tx.create(orderRef, { ...order, createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp() })
    const result: OrderResult = { number, total, bonusUsed, bonusEarned: order.bonusEarned, telegramKey, telegramLinked: !!linkedChat }
    if (requestRef) tx.create(requestRef, { uid, orderId: orderRef.id, result, createdAt: FieldValue.serverTimestamp() })
    return { orderId: orderRef.id, ...result, repeated: false }
  })

  if (!outcome) {
    logger.info('Welcome bonus revoked: phone already used', { uid })
    throw new HttpsError('failed-precondition', 'Welcome bonus already used with this phone', { reason: 'welcome-used' })
  }
  const { repeated, ...response } = outcome
  if (repeated) logger.info('Order request repeated', { orderId: response.orderId, uid })
  else logger.info('Order created', { uid, items: qtyById.size, ...response })
  return response
}))
