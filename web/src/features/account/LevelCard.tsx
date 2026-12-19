import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useLang } from '../../i18n'
import { formatPrice } from '../../lib/format'
import { usePromo } from '../cart/promo'
import { useMyLevel } from './level'
import { LevelBadge } from './LevelBadge'
import { LEVEL_PLANTS } from './levelPlants'

/**
 * Рівень покупця в кабінеті, невисокою карткою: зліва рівень і знижка, праворуч — скільки вже назбирано, нижче шкала від початкового
 * рівня до третього (на телефоні — без назв, щоб вміщалось) і скільки лишилось. Назви, суми й знижки — з налаштувань; усі рівні вимкнено — картки немає.
 */
export function LevelCard() {
  const { t } = useTranslation()
  const lang = useLang()
  const { spent, known, levels, level, at, name, next } = useMyLevel()
  const promo = usePromo()
  const { maxBenefit } = promo
  const [how, setHow] = useState(false)
  if (!levels.length) return null
  // Стримано й «дорого» (прохання власниці 20.12.2026): світле тло, тонкі лінії, темний текст; блищать лише монети рівнів і знижка
  const { metal } = LEVEL_PLANTS[at]
  return (
    <section className="flex flex-col rounded-[28px] border border-sand-300 bg-linear-to-br from-sand-50 to-sand-100 p-5 dark:to-sand-200 sm:px-6" aria-labelledby="level-title">
      <div className="flex items-center justify-between gap-2.5 sm:gap-3">
        <LevelBadge i={at} className="h-11 w-11 sm:h-14 sm:w-14" />
        <div className="mr-auto min-w-0">
          <p className="text-sm text-sand-700">{t('level.yours')}</p>
          <h2 id="level-title" className="flex flex-wrap items-center gap-x-2 font-display text-lg leading-tight font-extrabold sm:text-2xl">
            {name}
            {level && <span className={`rounded-full ${metal} px-2.5 py-0.5 font-sans text-sm font-bold`}>−{level.percent}%</span>}
          </h2>
        </div>
        <p className="shrink-0 text-right">
          <span className="block text-sm text-sand-700">{t('level.collected')}</span>
          <span className="block font-display text-lg leading-tight font-extrabold whitespace-nowrap sm:text-2xl">{known ? formatPrice(spent, lang) : '…'}</span>
        </p>
      </div>

      <ol className="mt-4 grid" style={{ gridTemplateColumns: `auto repeat(${levels.length}, minmax(0, 1fr))` }}>
        {/* Початковий рівень — з нього всі починають */}
        <li aria-current={at === 0 ? 'step' : undefined}>
          <span className="flex items-center">
            <LevelBadge i={0} className="h-9 w-9" />
            <span className={`h-0.5 flex-1 ${spent > 0 ? `${LEVEL_PLANTS[0].metal} !bg-none !shadow-none !bg-(--metal-line)` : 'bg-sand-300'}`} aria-hidden />
          </span>
          <span className="mt-1.5 block text-sm leading-tight font-bold max-sm:sr-only">{promo.startName}</span>
          <span className="block text-xs text-sand-700 max-sm:mt-1.5 sm:text-sm">{t('level.start')}</span>
        </li>
        {levels.map((l, i) => {
          const from = levels[i - 1]?.from ?? 0
          const part = Math.min(1, Math.max(0, (spent - from) / (l.from - from || 1)))
          return (
            <li key={i} aria-current={l === level ? 'step' : undefined} className="text-right">
              <span className="flex items-center">
                <span className="block h-0.5 flex-1 bg-sand-300" aria-hidden>
                  <span className={`block h-full ${LEVEL_PLANTS[i].metal} !bg-none !shadow-none !bg-(--metal-line)`} style={{ width: `${part * 100}%` }} />
                </span>
                <LevelBadge i={i + 1} className="h-9 w-9" />
              </span>
              <span className="mt-1.5 block text-sm leading-snug">
                <span className="block leading-tight font-bold max-sm:sr-only">{l.name}</span>
                <span className="block text-xs text-sand-700 sm:text-sm">
                  <span className="max-sm:hidden">{t('level.from', { amount: '' })}</span>
                  <span className="max-sm:block">{formatPrice(l.from, lang)}</span>{' '}
                  <strong className="text-ink">−{l.percent}%</strong>
                </span>
              </span>
            </li>
          )
        })}
      </ol>

      <div className="mt-auto flex flex-wrap items-center justify-between gap-x-4 pt-2">
        <p className="text-[15px]">{!known ? '\u00a0' : next ? t('level.leftShort', { amount: formatPrice(next.from - spent, lang), name: next.name }) : t('level.top')}</p>
        <button type="button" onClick={() => setHow(!how)} aria-expanded={how} className="inline-flex min-h-11 items-center gap-1 text-[15px] font-bold text-brand-600 hover:underline">
          {t('level.how')}
          <ChevronDown size={18} strokeWidth={2.5} className={`transition-transform ${how ? 'rotate-180' : ''}`} aria-hidden />
        </button>
      </div>
      {how && (
        <ul className="list-disc space-y-1 pl-5 text-[15px]">
          <li>{t('level.howSum')}</li>
          <li>{t('level.howDiscount')}</li>
          <li>{t('level.howBundle')}</li>
          {maxBenefit > 0 && <li>{t('level.howBonus', { percent: maxBenefit })}</li>}
        </ul>
      )}
    </section>
  )
}
