import { useQuery } from '@tanstack/react-query'
import { Coins, Gift, HandCoins, Layers, Medal, Percent } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useRemembered } from '../../app/remember'
import { useLang } from '../../i18n'
import { formatPrice } from '../../lib/format'
import type { Order } from '../../lib/types'
import { LevelAnalyticsSkeleton } from '../../shared/Skeleton'
import { LevelBadge } from '../account/LevelBadge'
import { BenefitForecast } from './BenefitForecast'
import { Bar, Card, PeriodSwitch, type Period, Tile } from './analyticsUi'
import { useOrders } from './api'
import { listCustomers } from './customersApi'
import { useCustomerLevels } from './customerLevels'
import { givenIn, sumGiven, type Given } from './discounts'

const DAY = 86_400_000

/**
 * «Аналітика» → «Рівні» (прохання власниці 20.12.2026): скільки віддано знижками (рівні, набори, бонуси, свої) за період
 * і скільки покупців на кожному рівні, що вони купили й скільки заощадили; нижче — прогноз вигоди за «Налаштуваннями» (BenefitForecast). Скасовані замовлення не рахуємо.
 */
export function LevelAnalytics() {
  const { t } = useTranslation()
  const lang = useLang()
  const [period, setPeriod] = useState<Period>(30)
  const [now] = useState(() => Date.now())
  const { data: orders, isError } = useOrders()
  const { levels, startName, of, ready } = useCustomerLevels()
  // Той самий запит, що й у «Покупцях»
  const customers = useQuery({ queryKey: ['admin', 'customers'], queryFn: async () => (await listCustomers()).data.customers, staleTime: 60 * 1000 })
  const uids = useRemembered('customerIds', customers.data?.filter((c) => !c.isSeller).map((c) => c.uid))

  const stats = useMemo(() => {
    if (!orders) return null
    const given: Given = { level: 0, bundle: 0, bonus: 0, manual: 0 }
    const empty = () => ({ people: 0, orders: 0, paid: 0, given: 0 })
    const rows = Array.from({ length: levels.length + 1 }, empty)
    const guests = empty()
    for (const uid of uids ?? []) rows[of(uid)?.at ?? 0].people++
    let paid = 0
    const counted: Order[] = []
    for (const o of orders) {
      if (o.status === 'cancelled' || (period && (o.createdAt?.toMillis() ?? 0) < now - period * DAY)) continue
      counted.push(o)
      const g = givenIn(o)
      for (const k of Object.keys(given) as (keyof Given)[]) given[k] += g[k]
      paid += o.total
      const row = o.userId ? rows[of(o.userId)?.at ?? 0] : guests
      row.orders++
      row.paid += o.total
      row.given += sumGiven(g)
    }
    const total = sumGiven(given)
    return { given, total, share: paid + total ? Math.round((total / (paid + total)) * 1000) / 10 : 0, rows, guests, counted }
  }, [orders, levels, uids, of, period, now])

  const money = (n: number) => formatPrice(n, lang)
  const periods = <PeriodSwitch value={period} onChange={setPeriod} />
  if (isError) return <p className="text-red-700">{t('errors.loading')}</p>
  if (!stats || !ready)
    return (
      <div className="space-y-6">
        {periods}
        <LevelAnalyticsSkeleton rows={levels.length + 2} />
      </div>
    )

  const most = Math.max(1, ...stats.rows.map((r) => r.people))
  const list = [
    ...stats.rows.map((r, i) => ({ ...r, i, name: i ? levels[i - 1].name : startName, percent: i ? levels[i - 1].percent : 0 })),
    { ...stats.guests, i: -1, name: t('analytics.levels.guests'), percent: 0 },
  ]
  return (
    <div className="space-y-6">
      {periods}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Tile
          icon={Percent}
          label={t('analytics.levels.given')}
          value={money(stats.total)}
          hint={t('analytics.levels.share', { percent: String(stats.share).replace('.', ',') })}
          accent
          className="max-lg:col-span-2"
        />
        <Tile icon={Medal} label={t('analytics.levels.byLevel')} value={money(stats.given.level)} />
        <Tile icon={Layers} label={t('analytics.levels.byBundle')} value={money(stats.given.bundle)} />
        <Tile icon={Gift} label={t('analytics.levels.byBonus')} value={money(stats.given.bonus)} />
        <Tile icon={HandCoins} label={t('analytics.levels.byHand')} value={money(stats.given.manual)} />
      </div>

      <Card title={t('analytics.levels.customers')} icon={Coins}>
        <ul className="divide-y divide-sand-200">
          {list.map((r) => (
            <li key={r.i} className="grid grid-cols-1 gap-x-6 gap-y-2 py-3 first:pt-0 last:pb-0 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)] sm:items-center">
              <div className="flex items-center gap-3">
                {r.i >= 0 ? <LevelBadge i={r.i} className="h-10 w-10" /> : <span className="h-10 w-10 shrink-0 rounded-full border-2 border-dashed border-sand-300" aria-hidden />}
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-2">
                    <span className="font-bold">
                      {r.name}
                      {r.percent > 0 && <span className="ml-1.5 text-sunset-600">−{r.percent}%</span>}
                    </span>
                    {r.i >= 0 && <span className="text-sm whitespace-nowrap text-sand-700 tabular-nums">{uids ? t('analytics.levels.people', { count: r.people }) : '…'}</span>}
                  </p>
                  {r.i >= 0 && <Bar value={r.people} max={most} />}
                </div>
              </div>
              <dl className="grid grid-cols-3 gap-2 text-sm min-[360px]:max-sm:pl-13">
                {(
                  [
                    [t('analytics.orders'), String(r.orders)],
                    [t('analytics.levels.paid'), money(r.paid)],
                    [t('analytics.levels.saved'), money(r.given)],
                  ] as const
                ).map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-sand-700">{label}</dt>
                    <dd className="font-bold whitespace-nowrap tabular-nums">{value}</dd>
                  </div>
                ))}
              </dl>
            </li>
          ))}
        </ul>
        <p className="mt-4 text-sm text-sand-700">{t('analytics.levels.hint')}</p>
      </Card>

      <BenefitForecast orders={stats.counted} />
      {orders && orders.length >= 200 && <p className="text-xs text-sand-700">{t('analytics.limitNote')}</p>}
    </div>
  )
}
