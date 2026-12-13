import { useTranslation } from 'react-i18next'

/**
 * Мінімалістична ехеверія згори — лише тонкі лінії: вісім зовнішніх листків, п'ять внутрішніх і серединка.
 * Внутрішні листки зафарбовані кольором фону (`bg`), щоб перекривати лінії зовнішніх — без зайвих перетинів.
 */
function EcheveriaIcon({ className = '', bg = 'fill-sand-100' }: { className?: string; bg?: string }) {
  const leaf = (length: number, width: number) =>
    `M0 0C${-width} ${-length * 0.35} ${-width * 0.75} ${-length * 0.8} 0 ${-length}C${width * 0.75} ${-length * 0.8} ${width} ${-length * 0.35} 0 0Z`
  return (
    <svg viewBox="0 0 32 32" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true" className={className}>
      <g transform="translate(16 16)" className={bg}>
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <path key={a} d={leaf(14, 5.5)} transform={`rotate(${a + 22.5})`} />
        ))}
        {[0, 72, 144, 216, 288].map((a) => (
          <path key={a} d={leaf(9, 4.5)} transform={`rotate(${a})`} />
        ))}
        <circle r="1.4" fill="currentColor" stroke="none" />
      </g>
    </svg>
  )
}

export function Logo({ className = '', bg }: { className?: string; bg?: string }) {
  const { t } = useTranslation()
  return (
    <span className={`inline-flex items-center gap-1.5 font-display font-extrabold lowercase ${className}`}>
      <span>
        {t('brand')}
        <span className="text-sunset-500">.</span>
      </span>
      <EcheveriaIcon bg={bg} className="h-[1.2em] w-[1.2em] shrink-0" />
    </span>
  )
}
