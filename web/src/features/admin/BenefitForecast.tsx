import { Calculator, Route } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useLang } from '../../i18n'
import { formatPrice } from '../../lib/format'
import { activeLevels, orderValue } from '../../lib/promo'
import type { Order } from '../../lib/types'
import { LevelBadge } from '../account/LevelBadge'
import { usePromo } from '../cart/promo'
import { Card } from './analyticsUi'
import { benefitByLevel, bestFirstOrder, pathToLevels } from './benefit'

/** Рядок таблички: монета й назва рівня, далі чотири числа (на телефоні — по два) */
function Row({ i, name, note, cells }: { i: number; name: string; note?: string; cells: [label: string, value: string, strong?: boolean][] }) {
  return (
    <li className="grid grid-cols-1 gap-x-6 gap-y-2 py-3 first:pt-0 last:pb-0 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] lg:items-center">
      <div className="flex items-center gap-3">
        <LevelBadge i={i} className="h-10 w-10" />
        <p className="min-w-0 leading-snug font-bold">
          {name}
          {note && <span className="block text-sm font-normal text-sand-700">{note}</span>}
        </p>
      </div>
      <dl className="grid grid-cols-2 gap-x-2 gap-y-1.5 text-sm sm:grid-cols-4">
        {cells.map(([label, value, strong]) => (
          <div key={label}>
            <dt className="text-xs text-sand-700">{label}</dt>
            <dd className={`font-bold tabular-nums ${strong ? 'text-sunset-600' : ''}`}>{value}</dd>
          </div>
        ))}
      </dl>
    </li>
  )
}

const List = ({ children }: { children: ReactNode }) => <ul className="divide-y divide-sand-200">{children}</ul>

/**
 * Прогноз за поточними «Налаштуваннями» (прохання власниці 20.12.2026): вигода з одного замовлення на кожному рівні й шлях до рівнів.
 * Середній чек — із замовлень за вибраний період (orders — уже без скасованих); їх немає — найменше замовлення.
 */
export function BenefitForecast({ orders }: { orders: Order[] }) {
  const { t } = useTranslation()
  const lang = useLang()
  const promo = usePromo()
  const money = (n: number) => formatPrice(Math.round(n / 100) * 100, lang)
  const percent = (n: number) => `${String(Math.round(n * 10) / 10).replace('.', ',')}%`
  const both = (n: number, p: number) => `${money(n)} · ${percent(p)}`

  const levels = activeLevels(promo)
  const real = orders.length ? orders.reduce((sum, o) => sum + orderValue(o), 0) / orders.length : 0
  const check = Math.round(Math.max(real || promo.minOrder || 500_00, 100))
  const rows = benefitByLevel(check, promo)
  const first = bestFirstOrder(promo)
  const path = pathToLevels(check, promo)
  const f = 'analytics.forecast.'
  return (
    <>
      <Card title={t(`${f}order`)} icon={Calculator}>
        <p className="-mt-2 mb-4 text-sm text-sand-700">
          {t(real ? `${f}check` : `${f}checkNone`, { amount: money(check), count: orders.length })}{' '}
          <Link to="/admin/settings" className="font-bold text-brand-600 hover:underline">
            {t(`${f}settings`)}
          </Link>
        </p>
        <List>
          {rows.map((r, i) => (
            <Row
              key={i}
              i={i}
              name={i ? levels[i - 1].name : promo.startName}
              cells={[
                [t(`${f}byLevel`), money(r.usual.discount)],
                [t(`${f}back`), money(r.usual.back)],
                [t(`${f}usual`), both(r.usual.total, r.usual.percent)],
                [t(`${f}best`), both(r.best.total, r.best.percent), true],
              ]}
            />
          ))}
          <Row
            i={0}
            name={t(`${f}first`)}
            note={t(`${f}firstNote`)}
            cells={[
              [t(`${f}bundle`), money(first.discount)],
              [t(`${f}welcome`), money(first.used)],
              [t(`${f}back`), money(first.back)],
              [t(`${f}best`), both(first.total, first.percent), true],
            ]}
          />
        </List>
        <p className="mt-4 text-sm text-sand-700">{t(`${f}spendNote`)} {promo.maxBonusPay > 0 ? `${t('bonus.payLimit', { percent: promo.maxBonusPay })}.` : t(`${f}spendAll`)}</p>
      </Card>

      {levels.length > 0 && (
        <Card title={t(`${f}path`)} icon={Route}>
          <List>
            {path.map((p, i) => (
              <Row
                key={i}
                i={i + 1}
                name={levels[i].name}
                note={t(`${f}orders`, { count: p.orders })}
                cells={[
                  [t(`${f}paid`), money(p.paid)],
                  [t(`${f}savedLevel`), money(p.byLevel)],
                  [t(`${f}savedBonus`), money(p.byBonus)],
                  [t(`${f}share`), percent(p.percent), true],
                ]}
              />
            ))}
          </List>
          <p className="mt-4 text-sm text-sand-700">{t(`${f}pathNote`)}</p>
        </Card>
      )}
    </>
  )
}
