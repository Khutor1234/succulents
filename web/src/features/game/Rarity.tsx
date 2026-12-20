import type { Rarity } from './engine/rarity'
import { rank } from './engine/rarity'
import { RARITY_NAME } from './texts'

/** Колір рідкісності: напис і рамка (solid) та тло картки (tint — змішується з темою, тож темніє сама) */
export const RARITY_COLOR: Record<Rarity, string> = { common: '#66766a', uncommon: '#3a8a52', rare: '#2b78ad', epic: '#8850b6', legendary: '#b5700c' }
export const rarityTint = (r: Rarity, part = 22) => `color-mix(in srgb, ${RARITY_COLOR[r]} ${part}%, var(--color-sand-50))`

/** Плашка рідкісності: назва й стільки камінців, який це рівень з п'яти */
export function RarityBadge({ rarity, className = '' }: { rarity: Rarity; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs leading-none font-bold text-white ${className}`} style={{ background: RARITY_COLOR[rarity] }}>
      {RARITY_NAME[rarity]}
      <svg viewBox="0 0 60 12" className="h-2.5 w-12.5" aria-hidden>
        {[0, 1, 2, 3, 4].map((i) => (
          <path key={i} d={`M${6 + i * 12} 1l5 5-5 5-5-5z`} fill={i <= rank(rarity) ? '#fff' : 'none'} stroke="#fff" strokeOpacity={i <= rank(rarity) ? 1 : 0.5} />
        ))}
      </svg>
    </span>
  )
}
