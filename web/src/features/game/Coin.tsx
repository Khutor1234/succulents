import { T } from './texts'

/** Ігрові монети з листочком — лише для гри: справжніх грошей і бонусів магазину тут немає */
export function Coin({ value, plus, className = '' }: { value: number; plus?: boolean; className?: string }) {
  return (
    <span className={`inline-flex shrink-0 items-center gap-1 font-extrabold tabular-nums ${className}`}>
      <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden>
        <circle cx="10" cy="10" r="9" fill="#f0bf4c" stroke="#b9832a" strokeWidth="1.5" />
        <path d="M10 15C5.5 13 5.5 8 10 5c4.5 3 4.5 8 0 10ZM10 14V8.5" fill="#fbe3a0" stroke="#9a6a1c" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
      {plus && '+'}
      {value}
      <span className="sr-only">{T.coins}</span>
    </span>
  )
}
