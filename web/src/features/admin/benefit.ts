import { activeLevels, bonusLimit, levelOf, orderBonus, type PromoSettings } from '../../lib/promo'

/**
 * Прогноз вигоди покупця за поточними «Налаштуваннями» (прохання власниці 20.12.2026): скільки він заощадить з одного замовлення
 * і дорогою до кожного рівня. Ті самі правила, що в promoPrices і orderBonus, лише без округлення ціни кожної рослини до гривні.
 */
export interface Benefit {
  /** Знижка рівня чи набору (діє більша) */
  discount: number
  /** Списані бонуси */
  used: number
  /** Бонуси, що повернуться за це замовлення */
  back: number
  total: number
  /** Відсоток від повної ціни */
  percent: number
}

/** full — повна ціна, percent — знижка, used — списані бонуси; копійки */
export function benefitOf(full: number, percent: number, used: number, promo: PromoSettings): Benefit {
  const discount = Math.round((full * percent) / 100)
  const goods = full - discount
  const spent = Math.min(used, bonusLimit(goods, promo))
  const back = orderBonus({ full, goods, paid: goods - spent }, promo)
  const total = discount + spent + back
  return { discount, used: spent, back, total, percent: full ? (total / full) * 100 : 0 }
}

/** Найвигідніше перше замовлення: найменше дозволене, увесь кошик — набори, бонуси за реєстрацію списано */
export function bestFirstOrder(promo: PromoSettings): Benefit {
  const min = promo.minOrder || promo.welcomeBonus
  return benefitOf(Math.ceil(min / (1 - promo.bundlePercent / 100)), promo.bundlePercent, promo.welcomeBonus, promo)
}

/** Рядок на кожен рівень (перший — початковий, без знижки): звичайне замовлення на check і таке саме, але все наборами */
export function benefitByLevel(check: number, promo: PromoSettings) {
  return [0, ...activeLevels(promo).map((l) => l.percent)].map((percent) => ({
    usual: benefitOf(check, percent, 0, promo),
    best: benefitOf(check, Math.max(percent, promo.bundlePercent), 0, promo),
  }))
}

/**
 * Шлях до кожного рівня: покупець щоразу замовляє на check і одразу списує всі бонуси. Скільки замовлень, скільки сплатив
 * і заощадив (разом із замовленням, яким рівня досягнуто). Запобіжник — 1000 замовлень на рівень.
 */
export function pathToLevels(check: number, promo: PromoSettings) {
  let full = 0
  let paid = 0
  let byLevel = 0
  let byBonus = 0
  let balance = promo.welcomeBonus
  let orders = 0
  return activeLevels(promo).map((target) => {
    for (let i = 0; check > 0 && full < target.from && i < 1000; i++) {
      full += check
      orders++
      const b = benefitOf(check, levelOf(full, promo)?.percent ?? 0, balance, promo)
      balance += b.back - b.used
      byLevel += b.discount
      byBonus += b.used
      paid += check - b.discount - b.used
    }
    return { orders, paid, byLevel, byBonus, percent: full ? ((byLevel + byBonus) / full) * 100 : 0 }
  })
}
