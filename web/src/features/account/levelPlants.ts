import { Aloe, Baby, BarrelCactus, Sprout } from '../../shared/desert'

/**
 * Рівні покупців: 0 — початковий (малятко, бронза), далі паросток (срібло) → розетка (золото) → кактус у цвіту (діамант).
 * metal — блискуча монета чи плашка, soft — ледь помітний відтінок для більших блоків. Кольори — класи metal-* в index.css (прохання власниці 20.12.2026); малюнок — ніби вигравіюваний, темними лініями.
 */
export const LEVEL_PLANTS = [
  { Plant: Baby, size: 'h-[50%]', metal: 'metal metal-0', soft: 'metal-0 metal-soft' },
  { Plant: Sprout, size: 'h-[52%]', metal: 'metal metal-1', soft: 'metal-1 metal-soft' },
  { Plant: Aloe, size: 'h-[46%]', metal: 'metal metal-2', soft: 'metal-2 metal-soft' },
  { Plant: BarrelCactus, size: 'h-[64%]', metal: 'metal metal-3', soft: 'metal-3 metal-soft' },
]
export const METAL_TONE = 'fill-(--metal-ink)/12 stroke-(--metal-ink)'
