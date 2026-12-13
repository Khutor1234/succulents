import type { ReactNode } from 'react'

/** Спільне для малюнків «пустелі» (shared/desert.tsx): зелений контур, світла заливка, круглі кінці ліній */
export const DRAW = { strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true } as const
const GREEN = 'fill-brand-100 stroke-brand-600'

/** tone — інші кольори малюнка (напр. на зеленому тлі), stroke — товщина ліній для зовсім дрібних */
type Drawing = { className?: string; delay?: string; tone?: string; stroke?: number }

export const draw = (viewBox: string, body: ReactNode) =>
  function DesertDrawing({ className = '', delay, tone = GREEN, stroke = 3 }: Drawing) {
    return (
      <svg viewBox={viewBox} {...DRAW} strokeWidth={stroke} className={`${tone} origin-bottom ${className}`} style={delay ? { animationDelay: delay } : undefined}>
        {body}
      </svg>
    )
  }
