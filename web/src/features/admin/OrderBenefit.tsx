import { useQuery } from '@tanstack/react-query'
import { doc, getDoc } from 'firebase/firestore'
import { Gift } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { db } from '../../firebase/config'
import { useLang } from '../../i18n'
import { formatPrice } from '../../lib/format'
import type { Order } from '../../lib/types'
import { givenIn, sumGiven } from './discounts'

/**
 * Уся вигода покупця в цьому замовленні (прохання власниці 20.12.2026): знижки рівня й набору, ваша знижка, списані бонуси,
 * бонуси, що нарахуються (чи вже нараховані), частка від повної ціни й спільна межа знижок і бонусів, що діяла під час замовлення.
 */
export function OrderBenefit({ order }: { order: Order }) {
  const { t } = useTranslation()
  const lang = useLang()
  const uid = order.userId
  const balance = useQuery({
    queryKey: ['admin', 'orders', 'balance', uid],
    enabled: !!uid,
    queryFn: async () => ((await getDoc(doc(db, 'bonuses', uid!))).data()?.balance as number | undefined) ?? 0,
  })
  const given = givenIn(order)
  const cancelled = order.status === 'cancelled'
  const earned = cancelled ? 0 : (order.bonusEarned ?? 0)
  const full = order.total + sumGiven(given) - Math.max(0, order.adjustment ?? 0)
  const benefit = sumGiven(given) + earned
  const share = (n: number) => `${String(full > 0 ? Math.round((n / full) * 1000) / 10 : 0).replace('.', ',')}%`
  const money = (n: number) => formatPrice(n, lang)
  const b = 'admin.order.benefit.'
  const rows: [label: string, value: string][] = [
    [t(`${b}full`), money(full)],
    ...(given.level ? [[order.level ? t(`${b}level`, { name: order.level.name, percent: order.level.percent }) : t(`${b}levelPlain`), `−${money(given.level)}`] as [string, string]] : []),
    ...(given.bundle ? [[t(`${b}bundle`), `−${money(given.bundle)}`] as [string, string]] : []),
    ...(given.manual ? [[t(`${b}manual`), `−${money(given.manual)}`] as [string, string]] : []),
    ...(given.bonus ? [[t(cancelled ? `${b}returned` : `${b}used`), `−${money(given.bonus)}`] as [string, string]] : []),
    ...(uid && !cancelled ? [[t(order.status === 'done' ? `${b}earned` : `${b}willEarn`), `+${money(earned)}`] as [string, string]] : []),
  ]
  return (
    <section className="rounded-2xl border-2 border-sand-200 p-4">
      <h3 className="mb-2 flex items-center gap-2 font-display font-extrabold text-brand-600">
        <Gift size={18} strokeWidth={2.25} aria-hidden />
        {t(`${b}title`)}
      </h3>
      <dl className="space-y-1.5">
        {rows.map(([label, value]) => (
          <div key={label} className="flex items-baseline justify-between gap-3">
            <dt className="min-w-0 text-sand-700">{label}</dt>
            <dd className="font-bold whitespace-nowrap tabular-nums">{value}</dd>
          </div>
        ))}
        <div className="flex items-baseline justify-between gap-3 border-t-2 border-sand-200 pt-2">
          <dt className="font-bold">{t(`${b}total`)}</dt>
          <dd className="font-bold whitespace-nowrap text-sunset-600 tabular-nums">
            {money(benefit)} · {share(benefit)}
          </dd>
        </div>
      </dl>
      <p className="mt-2 text-xs text-sand-700">
        {uid ? t(`${b}balance`, { amount: balance.data === undefined ? '…' : money(balance.data) }) : t(`${b}guest`)}
        {uid && !!order.maxBenefit && ` ${t(`${b}limit`, { percent: share(given.level + given.bundle + earned), max: order.maxBenefit })}`}
      </p>
    </section>
  )
}
