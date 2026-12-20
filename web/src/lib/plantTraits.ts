import { STATE_TAGS, type PlantTag } from './plants'

/**
 * Особливості рослини — з чого «складається» її вигляд: форма листка, кольори, край, поверхня, як росте, форми.
 * Одна й та сама будова для колекцій покупців (collections/{uid}/plants/{id}.traits) і для гри-теплиці: у базі — лише
 * ці англійські позначки, українські назви — в uk.ts (traits.*). Усі поля необов'язкові: не вказано — невідомо.
 * Нову позначку можна додавати, а наявні не перейменовувати й не прибирати — вони вже записані в базі.
 */
export const LEAF_SHAPES = ['round', 'spoon', 'oval', 'pointed', 'narrow', 'finger', 'tube', 'bead', 'wavy', 'window'] as const
export type LeafShape = (typeof LEAF_SHAPES)[number]

/** Кольори листя й краю; значення — відтінок для кружечка у формі (і для малювання рослини) */
export const PLANT_COLORS = {
  green: '#6f9a4f',
  lime: '#b5cf5a',
  blue: '#8fb0b8',
  grey: '#a9b0a4',
  white: '#f3f1e6',
  yellow: '#e8cf4d',
  orange: '#e0924a',
  pink: '#e6a3b0',
  red: '#c2453c',
  purple: '#8d6a9f',
  brown: '#7d5540',
  black: '#3a3236',
} as const
export type PlantColor = keyof typeof PLANT_COLORS
export const COLOR_IDS = Object.keys(PLANT_COLORS) as PlantColor[]
/** Скільки основних кольорів можна вибрати */
export const MAX_COLORS = 3

/** Поверхня листка: гладенька, з білим нальотом (пруїною), пухнаста, глянцева, з горбиками чи наростами */
export const SURFACES = ['smooth', 'powdery', 'fuzzy', 'glossy', 'bumpy'] as const
export type LeafSurface = (typeof SURFACES)[number]

/** Як росте: розетка, кущик, звисає, стовпчик, килимок */
export const GROWTHS = ['rosette', 'bush', 'trailing', 'column', 'mat'] as const
export type GrowthHabit = (typeof GROWTHS)[number]

/** Форми — ті самі теги, що й у товарів: variegata, cristata, monstrose */
export type PlantForm = Extract<PlantTag, 'variegata' | 'cristata' | 'monstrose'>
export const PLANT_FORMS = STATE_TAGS as PlantForm[]

export interface PlantTraits {
  leaf?: LeafShape
  /** Основні кольори листя, головний — перший (до MAX_COLORS) */
  colors?: PlantColor[]
  /** Колір краю листка чи кінчика («окантовка»), якщо він інший */
  edge?: PlantColor
  surface?: LeafSurface
  growth?: GrowthHabit
  forms?: PlantForm[]
}

/** Прибирає порожні поля — у базу пишемо лише те, що вказано (Firestore не приймає undefined) */
export function cleanTraits(t: PlantTraits): PlantTraits {
  return Object.fromEntries(Object.entries(t).filter(([, v]) => (Array.isArray(v) ? v.length > 0 : !!v)))
}
