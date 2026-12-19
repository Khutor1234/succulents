import { LEVEL_PLANTS, METAL_TONE } from './levelPlants'

/** Кружечок рівня: монета з його металу з рослиною. i — номер рівня (0 — початковий), розмір і рамка — className */
export function LevelBadge({ i, className, title }: { i: number; className: string; title?: string }) {
  const { Plant, size, metal } = LEVEL_PLANTS[i]
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full ${metal} ${className}`} data-level={i} title={title} aria-hidden>
      <Plant className={size} stroke={3.5} tone={METAL_TONE} />
    </span>
  )
}
