import { z } from 'zod'

// Ті самі правила, що й у формі на сайті (web/src/features/checkout/schema.ts).
// Сервер перевіряє все ще раз: даним з браузера довіряти не можна.

export const customerSchema = z
  .object({
  fullName: z.string().trim().min(2).max(100),
  phone: z
    .string()
    .transform((v) => v.replace(/[\s()-]/g, ''))
    .pipe(z.string().regex(/^(\+?38)?0\d{9}$/)),
  email: z.email(),
  city: z.string().trim().min(2).max(100),
  warehouse: z.string().trim().min(1).max(200),
  comment: z.string().trim().max(1000).optional(),
  // Нові замовлення — лише передоплата на картку. 'cod' лишається в типі Order для старих замовлень.
  paymentMethod: z.literal('card_transfer'),
  })

export const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(128),
        qty: z.int().min(1).max(99),
        /** Ключ набору «Разом дешевше» — однаковий у трьох рослин */
        bundle: z.string().min(1).max(400).optional(),
      }),
    )
    .min(1)
    .max(50),
  customer: customerSchema,
  lang: z.enum(['uk', 'en']).default('uk'),
  /** Списати бонуси з рахунку (тільки для залогінених). */
  useBonuses: z.boolean().default(false),
  /**
   * Мітка спроби оформлення від сайту: та сама мітка — те саме замовлення. Якщо відповідь сервера загубилась
   * (зник інтернет) і покупець натиснув ще раз, повертаємо вже створене замовлення, а не робимо друге.
   */
  requestId: z.string().regex(/^[A-Za-z0-9-]{8,64}$/).optional(),
})

export type CreateOrderInput = z.output<typeof createOrderSchema>

export interface Localized {
  uk: string
  en: string
}

export interface OrderItem {
  productId: string
  name: Localized
  price: number
  /** Скільки штук буде відправлено (після змін продавця може бути менше за замовлене, навіть 0). */
  qty: number
  /** Скільки покупець замовив спочатку. З'являється, коли продавець змінює склад замовлення. */
  originalQty?: number
  /** Фото товару на момент замовлення (у живця / дітки — його фото, itemPhoto). */
  image?: string
  /** Живець і/або дітка (теги товару на момент замовлення) — «(живець)» до назви в адмінці, кабінеті й боті */
  kinds?: ('cutting' | 'baby')[]
  /** Ціна на момент замовлення — є, якщо продавець потім змінив ціну позиції. */
  originalPrice?: number
  /** Звичайна ціна, якщо позиція зі знижкою: 'level' — рівень покупця, 'bundle' — набір (promo.ts); 'upsell' — лише старі замовлення */
  basePrice?: number
  promo?: 'upsell' | 'bundle' | 'level'
  /** Куплена набором, але знижка набору зараз не діє (продавець прибрав одну з трьох) */
  bundle?: boolean
  /** Позицію додав продавець після оформлення (покупець її не замовляв). */
  added?: boolean
}

export const adjustOrderSchema = z.object({
  orderId: z.string().min(1).max(128),
  items: z
    .array(
      z.object({
        productId: z.string().min(1).max(128),
        qty: z.int().min(0).max(99),
        /** Нова ціна за штуку, копійки. Не передали — лишається як була (або з каталогу для нової позиції). */
        price: z.int().min(0).max(100_000_000).optional(),
      }),
    )
    .min(1)
    .max(50),
  /** Знижка (−) чи доплата (+) до суми, копійки: напр. −5000 «знижка за пошкоджений листок». */
  adjustment: z.int().min(-100_000_000).max(100_000_000).optional(),
  adjustmentNote: z.string().trim().max(200).optional(),
})

export interface Order {
  number: string
  userId: string | null
  email: string
  accessToken: string
  items: OrderItem[]
  /** Сума товарів до знижки, копійки. */
  subtotal: number
  /** Скільки бонусів списано. Бонуси, як і ціни, у копійках: 1 бонусна гривня = 1 грн знижки. */
  bonusUsed: number
  /** Знижка (−) чи доплата (+) від продавця, копійки. */
  adjustment?: number
  adjustmentNote?: string
  /** Сума досягла порога безкоштовної доставки — Нову Пошту оплачує магазин */
  freeShipping?: boolean
  /** До сплати: subtotal + adjustment − bonusUsed. */
  total: number
  /** Скільки бонусів нарахується, коли замовлення стане «Виконане». 0 для гостей. */
  bonusEarned: number
  /** Відсоток бонусів на момент замовлення (у старих замовленнях немає — було 10) */
  bonusPercent?: number
  /** Спільна межа знижок і бонусів, % на момент замовлення (немає — межі не було) */
  maxBenefit?: number
  /** Скільки % замовлення можна було оплатити бонусами (0 — без межі; старі замовлення — немає) */
  maxBonusPay?: number
  /** Рівень покупця на момент замовлення (promo.ts) */
  level?: { name: string; percent: number }
  // Службові позначки тригера onOrderStatusChanged — щоб кожна дія виконалась рівно один раз.
  bonusCredited?: boolean
  bonusRefunded?: boolean
  stockRestored?: boolean
  /** Рослини вже додано в колекцію покупця (collections.ts) */
  collected?: boolean
  status: 'new' | 'confirmed' | 'shipped' | 'done' | 'cancelled'
  delivery: { fullName: string; phone: string; city: string; warehouse: string; comment: string }
  payment: { method: 'cod' | 'card_transfer'; paid: boolean }
  lang: 'uk' | 'en'
}

/** Фото позиції замовлення: у живця / дітки з окремим фото — саме воно (як cartPhoto у web/src/shared/kinds.tsx), інакше головне */
/** Живець / дітка з тегів товару (для знімка позиції замовлення) */
export const itemKinds = (tags?: string[]) => (['cutting', 'baby'] as const).filter((k) => tags?.includes(k))

/** Назва позиції з позначками: «Echeveria Lola (живець)» */
export function itemLabel(i: { name: Localized; kinds?: string[] }): string {
  const marks = (i.kinds ?? []).map((k) => (k === 'cutting' ? 'живець' : 'дітка'))
  return marks.length ? `${i.name.uk} (${marks.join(', ')})` : i.name.uk
}

export function itemPhoto(p: { tags?: string[]; images?: string[]; cuttingPhoto?: string; babyPhoto?: string }): string | undefined {
  if (p.tags?.includes('cutting') && p.cuttingPhoto) return p.cuttingPhoto
  if (p.tags?.includes('baby') && p.babyPhoto) return p.babyPhoto
  return p.images?.[0]
}
