import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'

// Спільні цеглинки сторінок аналітики (продажі й рослини)

export const PERIODS = [7, 30, 90, 0] as const // 0 — увесь час
export type Period = (typeof PERIODS)[number]

/** Період — один рядок перемикачів над усіма графіками */
export function PeriodSwitch({ value, onChange }: { value: Period; onChange: (p: Period) => void }) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-wrap items-end justify-end gap-3">
      <div className="flex rounded-2xl bg-sand-200 p-1" role="radiogroup" aria-label={t('analytics.period')}>
        {PERIODS.map((p) => (
          <button
            key={p}
            role="radio"
            aria-checked={value === p}
            onClick={() => onChange(p)}
            className={`min-h-10 rounded-xl px-1 text-[13px] font-bold whitespace-nowrap transition-colors min-[360px]:px-2.5 min-[360px]:text-sm sm:px-4 ${
              value === p ? 'bg-sand-50 text-ink shadow-sm' : 'text-sand-700 hover:text-ink'
            }`}
          >
            {p ? t('analytics.days', { count: p }) : t('analytics.allTime')}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Card({ title, icon: Icon, children }: { title: string; icon: LucideIcon; children: ReactNode }) {
  return (
    <section className="rounded-3xl border-2 border-sand-200 bg-sand-50 p-4 sm:p-5">
      <h2 className="mb-4 flex items-center gap-2 font-display text-lg font-extrabold text-brand-600">
        <Icon size={18} strokeWidth={2.25} aria-hidden />
        {title}
      </h2>
      {children}
    </section>
  )
}

export function Tile({ icon: Icon, label, value, hint, accent, className = '' }: { icon: LucideIcon; label: string; value: string; hint?: string; accent?: boolean; className?: string }) {
  return (
    <div className={`rounded-3xl p-4 ${className} ${accent ? 'bg-brand-600 text-sand-50' : 'border-2 border-sand-200 bg-sand-50'}`}>
      <p className={`flex items-center gap-1.5 text-sm font-bold ${accent ? 'text-sand-200' : 'text-sand-700'}`}>
        <Icon size={16} strokeWidth={2.25} aria-hidden />
        {label}
      </p>
      <p className="mt-1 font-display text-xl font-extrabold break-words tabular-nums sm:text-3xl">{value}</p>
      {hint && <p className={`mt-0.5 text-xs ${accent ? 'text-sand-200' : 'text-sand-700'}`}>{hint}</p>}
    </div>
  )
}

export function Fact({ icon: Icon, title, children }: { icon: LucideIcon; title: ReactNode; children: ReactNode }) {
  return (
    <div className="flex gap-3 rounded-2xl border-2 border-dashed border-sunset-500/60 bg-sand-50 p-4">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sunset-100 text-sunset-700">
        <Icon size={18} strokeWidth={2.25} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="font-bold first-letter:uppercase">{title}</p>
        <p className="mt-0.5 text-sm text-sand-700">{children}</p>
      </div>
    </div>
  )
}

/** Тонка горизонтальна смужка величини (одна серія — один колір). */
export function Bar({ value, max }: { value: number; max: number }) {
  return (
    <div className="mt-1 h-2 overflow-hidden rounded-full bg-sand-200">
      <div className="h-full rounded-full bg-brand-500 transition-[width] duration-500" style={{ width: `${max ? (value / max) * 100 : 0}%` }} />
    </div>
  )
}

/** sorted — від більшого до меншого (інакше — у переданому порядку, напр. статуси замовлень). */
/** href — рядок веде туди (напр. у каталог з фільтром). */
export function RankList({ rows, max, sorted }: { rows: { key: string; label: ReactNode; value: number; text: string; href?: string }[]; max?: number; sorted?: boolean }) {
  const top = max ?? Math.max(1, ...rows.map((r) => r.value))
  const list = sorted ? [...rows].sort((a, b) => b.value - a.value) : rows
  return (
    <ul className="space-y-2.5">
      {list.map((r) => (
        <li key={r.key}>
          {r.href ? (
            <Link to={r.href} className="group -mx-2 block rounded-xl px-2 py-1 hover:bg-sand-100">
              <RankRow label={r.label} text={r.text} link />
              <Bar value={r.value} max={top} />
            </Link>
          ) : (
            <>
              <RankRow label={r.label} text={r.text} />
              <Bar value={r.value} max={top} />
            </>
          )}
        </li>
      ))}
    </ul>
  )
}


function RankRow({ label, text, link }: { label: ReactNode; text: string; link?: boolean }) {
  return (
    <div className="flex items-baseline justify-between gap-2 text-sm">
      <span className={`font-bold ${link ? 'underline decoration-sand-300 underline-offset-2 group-hover:text-brand-600 group-hover:decoration-brand-600' : ''}`}>{label}</span>
      <span className="text-sand-700 tabular-nums">{text}</span>
    </div>
  )
}
