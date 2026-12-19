/**
 * Допродажі (прохання власниці 19.12.2026): −5% на рослини з блоку «Додайте до замовлення» в кошику, набір
 * «Разом дешевше» (3 рослини одного роду) і безкоштовна доставка від суми. Числа — settings/shop, міняє продавець в адмінці.
 * Розрахунок тут і в functions/src/promo.ts має збігатися: сайт показує, а остаточно рахує сервер.
 */
export interface PromoSettings {
  /** Знижка на додане з блоку в кошику, %. 0 — вимкнено */
  upsellPercent: number
  /** Знижка на набір із 3 рослин, %. 0 — вимкнено */
  bundlePercent: number
  /** Від якої суми за товари доставка безкоштовна, копійки. 0 — вимкнено */
  freeShipFrom: number
}

export const PROMO_DEFAULTS: PromoSettings = { upsellPercent: 5, bundlePercent: 10, freeShipFrom: 0 }
/** Скільки різних рослин із блоку в кошику можуть бути зі знижкою в одному замовленні */
export const MAX_UPSELL = 3
export const BUNDLE_SIZE = 3
const MAX_PERCENT = 50

export function parsePromo(data: Record<string, unknown> | undefined): PromoSettings {
  const num = (key: keyof PromoSettings, max: number) => {
    const v = data?.[key]
    return typeof v === 'number' && Number.isFinite(v) ? Math.round(Math.min(max, Math.max(0, v))) : PROMO_DEFAULTS[key]
  }
  return {
    upsellPercent: num('upsellPercent', MAX_PERCENT),
    bundlePercent: num('bundlePercent', MAX_PERCENT),
    freeShipFrom: num('freeShipFrom', 100_000_000),
  }
}

/** Ціна зі знижкою — до цілої гривні вниз */
export const discounted = (price: number, percent: number) => (percent > 0 ? Math.floor((price * (100 - percent)) / 10_000) * 100 : price)

export interface PromoLine {
  productId: string
  price: number
  upsell?: boolean
  /** Ключ набору: однаковий у трьох рослин */
  bundle?: string
}

/**
 * Які позиції зі знижкою. Набір діє, лише поки в замовленні всі його 3 рослини. Знижка з блоку — щонайбільше на MAX_UPSELL
 * позицій і лише коли є хоч одна звичайна (сама знижка без замовлення не діє).
 */
export function promoPrices(lines: PromoLine[], s: PromoSettings): Map<string, { price: number; promo?: 'upsell' | 'bundle' }> {
  const sizes = new Map<string, number>()
  for (const l of lines) if (l.bundle) sizes.set(l.bundle, (sizes.get(l.bundle) ?? 0) + 1)
  const inBundle = (l: PromoLine) => s.bundlePercent > 0 && !!l.bundle && sizes.get(l.bundle) === BUNDLE_SIZE
  const offered = lines.filter((l) => l.upsell && !inBundle(l))
  const allowed = new Set(s.upsellPercent > 0 && offered.length < lines.length ? offered.slice(0, MAX_UPSELL).map((l) => l.productId) : [])
  return new Map(
    lines.map((l) => {
      const promo = inBundle(l) ? 'bundle' : allowed.has(l.productId) ? 'upsell' : undefined
      const price = promo ? discounted(l.price, promo === 'bundle' ? s.bundlePercent : s.upsellPercent) : l.price
      return [l.productId, price < l.price ? { price, promo } : { price: l.price }]
    }),
  )
}
