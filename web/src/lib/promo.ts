/**
 * Знижки магазину (прохання власниці 19.12.2026): рівні покупців (за сумою виконаних замовлень), набір
 * «Разом дешевше» (3 рослини одного роду) і безкоштовна доставка від суми. Тут само — мінімальне замовлення й бонуси. Числа — settings/shop, міняє продавець в адмінці.
 * Розрахунок тут і в functions/src/promo.ts має збігатися: сайт показує, а остаточно рахує сервер.
 */
/** Рівень покупця: куплено (виконані замовлення за весь час) від from копійок — знижка percent % на кожне замовлення */
export interface Level {
  name: string
  from: number
  percent: number
}

export interface PromoSettings {
  /** Знижка на набір із 3 рослин, %. 0 — вимкнено */
  bundlePercent: number
  /** На скількох % рослин у наявності показувати набір (прохання власниці 20.12.2026). 100 — де лише можна зібрати */
  bundleShare: number
  /** Від якої суми за товари доставка безкоштовна, копійки. 0 — вимкнено */
  freeShipFrom: number
  /** Мінімальна сума замовлення за товари (до знижки бонусами), копійки. 0 — без мінімуму */
  minOrder: number
  /** Скільки % від сплаченого повертається бонусами. 0 — не нараховуються */
  bonusPercent: number
  /** Вітальні бонуси за реєстрацію, копійки. 0 — немає */
  welcomeBonus: number
  /** Знижки й бонуси з одного замовлення разом — не більше цього % від його повної ціни (без бонусів за реєстрацію). 0 — без межі */
  maxBenefit: number
  /** Скільки % замовлення (товарів зі знижками) можна оплатити бонусами. 0 — без межі */
  maxBonusPay: number
  /** Назва початкового рівня: у кожного покупця, поки не дійшов до першого; без знижки */
  startName: string
  /** Рівні покупців, завжди три. Сума або знижка 0 — рівень вимкнено */
  levels: Level[]
}
type NumberKey = Exclude<keyof PromoSettings, 'levels' | 'startName'>

export const PROMO_DEFAULTS: PromoSettings = {
  bundlePercent: 10,
  bundleShare: 50,
  freeShipFrom: 0,
  minOrder: 500_00,
  bonusPercent: 10,
  welcomeBonus: 100_00,
  maxBenefit: 15,
  maxBonusPay: 30,
  startName: 'Сукулятко',
  levels: [
    { name: 'Сукулюбчик', from: 10_000_00, percent: 5 },
    { name: 'Сукулентоман', from: 20_000_00, percent: 10 },
    { name: 'Сукулентозавр', from: 30_000_00, percent: 15 },
  ],
}
export const BUNDLE_SIZE = 3
const MAX_PERCENT = 50

export function parsePromo(data: Record<string, unknown> | undefined): PromoSettings {
  const clamp = (v: unknown, max: number, fallback: number) =>
    typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(max, Math.max(0, v))) : Math.min(max, fallback)
  const num = (key: NumberKey, max: number) => clamp(data?.[key], max, PROMO_DEFAULTS[key])
  const levels = Array.isArray(data?.levels) ? (data.levels as Partial<Level>[]) : []
  const text = (v: unknown, fallback: string) => (typeof v === 'string' && v.trim().slice(0, 24)) || fallback
  const maxBenefit = num('maxBenefit', MAX_PERCENT)
  // Сама знижка чи самі бонуси теж не можуть бути більші за спільну межу
  const most = maxBenefit || MAX_PERCENT
  return {
    maxBenefit,
    maxBonusPay: num('maxBonusPay', 100),
    bundlePercent: num('bundlePercent', most),
    bundleShare: num('bundleShare', 100),
    freeShipFrom: num('freeShipFrom', 100_000_000),
    // Запобіжники від зайвого нуля: мінімум — до 10 000 грн, вітальні бонуси — до 1000 грн
    minOrder: num('minOrder', 10_000_00),
    bonusPercent: num('bonusPercent', most),
    welcomeBonus: num('welcomeBonus', 1000_00),
    startName: text(data?.startName, PROMO_DEFAULTS.startName),
    levels: PROMO_DEFAULTS.levels.map((d, i) => ({
      name: text(levels[i]?.name, d.name),
      from: clamp(levels[i]?.from, 10_000_000_00, d.from),
      percent: clamp(levels[i]?.percent, most, d.percent),
    })),
  }
}

/**
 * Бонуси за замовлення, копійки: відсоток від сплаченого, але разом зі знижками — не більше maxBenefit % від повної ціни.
 * Спершу діє знижка, бонусами — те, що лишилось до межі (прохання власниці 19.12.2026).
 * full — товари без знижок, goods — зі знижками, paid — до сплати.
 */
export function orderBonus({ full, goods, paid }: { full: number; goods: number; paid: number }, s: Pick<PromoSettings, 'bonusPercent' | 'maxBenefit'>): number {
  const earned = Math.floor((paid * s.bonusPercent) / 100)
  if (!s.maxBenefit) return earned
  return Math.max(0, Math.min(earned, Math.floor((full * s.maxBenefit) / 100) - Math.max(0, full - goods)))
}

/** Скільки бонусів найбільше можна списати із замовлення на goods копійок (прохання власниці 20.12.2026: до 30%) */
export const bonusLimit = (goods: number, s: Pick<PromoSettings, 'maxBonusPay'>): number =>
  Math.max(0, s.maxBonusPay ? Math.floor((goods * s.maxBonusPay) / 100) : goods)

/** Увімкнені рівні, від найменшої суми */
export const activeLevels = (s: PromoSettings) => s.levels.filter((l) => l.from > 0 && l.percent > 0).sort((a, b) => a.from - b.from)

/** Рівень покупця, що вже купив на spent копійок (undefined — ще немає) */
export const levelOf = (spent: number, s: PromoSettings): Level | undefined => activeLevels(s).findLast((l) => spent >= l.from)

/**
 * Скільки замовлення додає до рівня, копійки: товари за повною ціною, без знижок магазину й списаних бонусів, плюс знижка чи доплата продавця.
 * Саме повна ціна: рівень діє вже на замовлення, яким його досягли (прохання власниці 20.12.2026), — якби рахували сплачене,
 * кошик на 10 000 зі знижкою 5% дав би 9 500, і після «Виконане» рівень зник би.
 */
export const orderValue = (o: { items?: { price: number; basePrice?: number; qty: number }[]; adjustment?: number; total?: number }): number =>
  Math.max(o.total ?? 0, (o.items ?? []).reduce((sum, i) => sum + Math.max(i.price, i.basePrice ?? 0) * i.qty, 0) + (o.adjustment ?? 0))

/** Ціна зі знижкою — до цілої гривні вниз */
export const discounted = (price: number, percent: number) => (percent > 0 ? Math.floor((price * (100 - percent)) / 10_000) * 100 : price)

export interface PromoLine {
  productId: string
  price: number
  /** Ключ набору: однаковий у трьох рослин */
  bundle?: string
}

/**
 * Які позиції зі знижкою. Набір діє, лише поки в замовленні всі його 3 рослини; знижка рівня — на все.
 * Знижки не додаються: на кожну позицію діє більша.
 */
export function promoPrices(lines: PromoLine[], s: PromoSettings, levelPercent = 0): Map<string, { price: number; promo?: 'level' | 'bundle' }> {
  const sizes = new Map<string, number>()
  for (const l of lines) if (l.bundle) sizes.set(l.bundle, (sizes.get(l.bundle) ?? 0) + 1)
  const inBundle = (l: PromoLine) => s.bundlePercent > 0 && !!l.bundle && sizes.get(l.bundle) === BUNDLE_SIZE
  return new Map(
    lines.map((l) => {
      const promo = inBundle(l) && s.bundlePercent > levelPercent ? 'bundle' : levelPercent > 0 ? 'level' : undefined
      const price = promo ? discounted(l.price, promo === 'bundle' ? s.bundlePercent : levelPercent) : l.price
      return [l.productId, price < l.price ? { price, promo } : { price: l.price }]
    }),
  )
}

/** Позиція замовлення для перерахунку; genus — рід (набір — 3 рослини одного роду), custom — ціну вписав продавець, її не чіпаємо */
export interface RepriceItem {
  productId: string
  price: number
  basePrice?: number
  qty: number
  promo?: string
  /** Куплена набором — навіть якщо знижка набору зараз не діє */
  bundle?: boolean
  genus: string
  custom: boolean
}

/**
 * Продавець прибрав чи додав рослини в замовленні — знижки перераховуються, ніби покупець замовив саме стільки
 * (прохання власниці 20.12.2026): рівень — за новою сумою разом із попередніми покупками spent, набір — лише поки в ньому три рослини.
 * spent: null — гість, рівня немає. was — відсоток рівня, що діяв досі. Змінилось лише те, для чого інша знижка.
 */
export function repriceOrder(items: RepriceItem[], spent: number | null, was: number, s: PromoSettings) {
  const level = spent === null ? undefined : levelOf(spent + orderValue({ items }), s)
  const percent = level?.percent ?? 0
  // Набори, що лишились цілими: по три рослини одного роду
  const keys = new Map<string, string>()
  const bought = items.filter((i) => i.qty > 0 && (i.bundle || i.promo === 'bundle'))
  for (const genus of new Set(bought.map((i) => i.genus))) {
    const same = bought.filter((i) => i.genus === genus)
    same.slice(0, Math.floor(same.length / BUNDLE_SIZE) * BUNDLE_SIZE).forEach((i, n) => keys.set(i.productId, `${genus}:${Math.floor(n / BUNDLE_SIZE)}`))
  }
  const auto = promoPrices(items.map((i) => ({ productId: i.productId, price: i.basePrice ?? i.price, bundle: keys.get(i.productId) })), s, percent)
  const prices = new Map<string, { price: number; basePrice?: number; promo?: 'level' | 'bundle' | 'upsell' }>()
  for (const i of items) {
    const next = auto.get(i.productId)!
    if (i.custom || i.promo === 'upsell') continue
    // Та сама знижка — ціна лишається, як обіцяли (навіть якщо відсотки в «Налаштуваннях» відтоді змінились)
    if (next.promo === i.promo && (next.promo !== 'level' || percent === was)) continue
    prices.set(i.productId, next.promo ? { ...next, basePrice: i.basePrice ?? i.price } : next)
  }
  return { level, prices }
}
