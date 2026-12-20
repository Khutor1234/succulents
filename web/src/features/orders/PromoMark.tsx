import { useTranslation } from 'react-i18next'
import { activeLevels } from '../../lib/promo'
import { LEVEL_PLANTS } from '../account/levelPlants'
import { usePromo } from '../cart/promo'

/**
 * Позначка знижки біля ціни: набір — оранжевим, рівень — плашкою з металу рівня (прохання власниці 20.12.2026).
 * level — номер рівня; у старих замовленнях його шукаємо за відсотком знижки.
 */
export function PromoMark({ promo, percent, level }: { promo: 'upsell' | 'bundle' | 'level'; percent: number; level?: number }) {
  const { t } = useTranslation()
  const settings = usePromo()
  const at = level ?? activeLevels(settings).findIndex((l) => l.percent === percent) + 1
  const text = t(`promo.mark.${promo}`, { percent })
  if (promo !== 'level') return <span className="ml-1.5 font-bold text-sunset-600">{text}</span>
  return <span className={`ml-1.5 inline-block rounded-full px-2 text-xs leading-5 font-bold whitespace-nowrap ${LEVEL_PLANTS[at].metal}`}>{text}</span>
}
