import { User } from 'lucide-react'
import { useMyLevel } from './level'
import { LevelBadge } from './LevelBadge'

/**
 * Значок «Кабінету» в шапці й нижньому меню (прохання власниці 20.12.2026): рослина рівня в яскравому кружечку,
 * а поки рівень невідомий — звичайна людинка. Від'ємні відступи — щоб кнопка не міняла висоти.
 */
export function AccountIcon({ size, strokeWidth }: { size: number; strokeWidth: number }) {
  const { level, levels, known, at, name } = useMyLevel()
  if (!known || !levels.length) return <User size={size} strokeWidth={strokeWidth} aria-hidden />
  return <LevelBadge i={at} title={level ? `${name}, −${level.percent}%` : name} className="-my-1 h-7 w-7 max-md:mb-0 max-md:h-6.5 max-md:w-6.5" />
}
