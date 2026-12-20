export type PlantPest =
  | 'mealybug'
  | 'rootMealybug'
  | 'aphid'
  | 'spiderMite'
  | 'scale'
  | 'thrips'
  | 'fungusGnat'
  | 'slug'
  | 'whitefly'
  | 'weevil'

export type PotKind = 'plastic' | 'terracotta' | 'ceramic' | 'none'

/** Стан рослини для малюнка: вік, розмір у горщику й усе, що з нею сталося (0 — немає, 1 — дуже) */
export interface PlantCondition {
  stage: 'leaf' | 'seedling' | 'cutting' | 'young' | 'adult'
  /** Наскільки виросла в межах свого віку, 0..1 */
  size: number
  /** Витягнулась без світла: довге стебло, рідке бліде листя, нахил до світла */
  stretch: number
  /** Пересохла: тонше, зморшкувате листя */
  dry: number
  /** Залита: нижнє листя жовтувате, напівпрозоре */
  soggy: number
  /** Гниль: чорно-бура основа */
  rot: number
  /** Сонячні опіки — світло-коричневі плями */
  burn: number
  /** Колір від сонця й прохолоди, іде від країв і кінчиків */
  stress: number
  bloom: boolean
  pods?: boolean
  pest?: PlantPest | null
  dead?: boolean
}

/** Здорова доросла рослина */
export const HEALTHY: PlantCondition = {
  stage: 'adult',
  size: 0.8,
  stretch: 0,
  dry: 0,
  soggy: 0,
  rot: 0,
  burn: 0,
  stress: 0,
  bloom: false,
}
