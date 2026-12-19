import { Aloe, Baby, BarrelCactus, Sprout } from '../../shared/desert'

/**
 * Рівні покупців: 0 — початковий (малятко, бронза), далі паросток (срібло) → розетка (золото) → кактус у цвіту (діамант).
 * Кольори металів — класи metal-* в index.css (прохання власниці 20.12.2026); малюнок — ніби вигравіюваний, темними лініями.
 */
export const LEVEL_PLANTS = [
  { Plant: Baby, size: 'h-[50%]', metal: 'metal metal-0' },
  { Plant: Sprout, size: 'h-[52%]', metal: 'metal metal-1' },
  { Plant: Aloe, size: 'h-[46%]', metal: 'metal metal-2' },
  { Plant: BarrelCactus, size: 'h-[64%]', metal: 'metal metal-3' },
]
export const METAL_TONE = 'fill-(--metal-ink)/12 stroke-(--metal-ink)'
