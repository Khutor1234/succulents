import type { Order } from '../../lib/types'

export interface Given {
  /** Знижки рівнів */
  level: number
  /** Набори «Разом дешевше» (і колишній блок −5% у кошику) */
  bundle: number
  /** Списані бонуси */
  bonus: number
  /** Те, що продавець знизив сам: ціна позиції або знижка на замовлення */
  manual: number
}

/** Скільки на замовленні віддано знижками, копійки. Рахуємо за тим, що справді відправлено (qty після змін) */
export function givenIn(order: Order): Given {
  const given: Given = { level: 0, bundle: 0, bonus: order.bonusUsed ?? 0, manual: Math.max(0, -(order.adjustment ?? 0)) }
  for (const i of order.items) {
    // Ціна, за якою замовили; далі продавець міг її змінити
    const ordered = i.originalPrice ?? i.price
    if (i.promo && i.basePrice) given[i.promo === 'level' ? 'level' : 'bundle'] += Math.max(0, i.basePrice - ordered) * i.qty
    given.manual += Math.max(0, ordered - i.price) * i.qty
  }
  return given
}

export const sumGiven = (g: Given) => g.level + g.bundle + g.bonus + g.manual
