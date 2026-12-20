import type { GrowthHabit, LeafShape, PlantTraits } from '../../lib/plantTraits'

/**
 * Вигляд рослини в грі «Теплиця» — докладніший за спільні ознаки (lib/plantTraits.ts): точні кольори й «наскільки виражено».
 * З нього малюється рослина (PlantArt.tsx) і складаються гібриди (genetics.ts).
 * Форма листка й те, як росте, — ті самі позначки, що й у колекціях. Для рослин магазину — з описів і фото (data/plants.json).
 */

/** Наскільки виражено: 0 — немає, 1 — трохи, 2 — добре видно, 3 — дуже */
export type Degree = 0 | 1 | 2 | 3

/** Варієгатність — де світла частина листка: немає, світлі краї, світла серединка, смужки й плями */
export type Variegation = 'none' | 'margin' | 'center' | 'streaks'

export interface PlantLook {
  /** Хвилястість — окремо (ruffle), тож 'wavy' тут не вживаємо */
  leaf: Exclude<LeafShape, 'wavy'>
  growth: GrowthHabit
  /** Чи багато розеток (рослина дає дітки) */
  clumping: boolean
  /** Основний колір листка, #rrggbb */
  color: string
  /** Окантовка: колір краю й ширина (0 — немає) */
  edge: string
  edgeWidth: Degree
  /** Колір, якого листя набуває від яскравого світла й прохолоди */
  stress: string
  /** Наскільки густо листя: 0 — рідко, 3 — дуже щільно */
  density: Degree
  /** Білий восковий (пудровий) наліт */
  farina: Degree
  /** Пушок */
  fuzz: Degree
  /** Хвилястий край */
  ruffle: Degree
  /** Горбки на листі */
  bumps: Degree
  /** Гострий кінчик */
  tip: Degree
  variegation: Variegation
  /** Колір світлої частини варієгатного листка */
  variegationColor: string
  /** Гребінчаста форма (cristata) */
  crest: boolean
  /** Монстрозна форма */
  monstrose: boolean
  /** Колір квіток */
  flower: string
}

/** Рослина магазину в грі */
export interface GamePlant {
  /** id товару в магазині */
  id: string
  slug: string
  /** Повна назва, як у магазині */
  name: string
  genus: string
  origin: '' | 'natural' | 'cultivar' | 'hybrid'
  parents: string[]
  /** Адреса мініатюри фото */
  photo: string
  /** Ціна в магазині, грн — з неї рідкісність у грі */
  price: number
  look: PlantLook
}

export type { PlantTraits }
