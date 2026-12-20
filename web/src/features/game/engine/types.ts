import type { PlantLook } from '../look'

/** Теплиця: стан гри одного гравця. Лежить у games/{uid} (і в браузері). Один крок гри — один ігровий день. */

export const SEASONS = ['spring', 'summer', 'autumn', 'winter'] as const
export type Season = (typeof SEASONS)[number]

export const PESTS = ['mealybug', 'rootMealybug', 'aphid', 'spiderMite', 'scale', 'thrips', 'fungusGnat', 'slug', 'whitefly', 'weevil', 'mildew', 'botrytis'] as const
export type PestId = (typeof PESTS)[number]

export const SOILS = ['universal', 'mix', 'mineral'] as const
export type SoilId = (typeof SOILS)[number]
export const POTS = ['plastic', 'terracotta', 'ceramic'] as const
export type PotId = (typeof POTS)[number]

/** Те, що купують пакунками й витрачають */
export const SUPPLIES = [
  'peat', 'pumice', 'perlite', 'zeolite', 'potTerracotta', 'potCeramic', 'fertilizer',
  'alcohol', 'soap', 'systemic', 'acaricide', 'bti', 'slugBait', 'fungicide', 'predators',
] as const
export type SupplyId = (typeof SUPPLIES)[number]

/** Те, що купують раз назавжди (полиці й лампи — окремо) */
export const DEVICES = ['loupe', 'brush', 'stand', 'fan', 'heater', 'shade', 'moisture', 'drip'] as const
export type DeviceId = (typeof DEVICES)[number]

/** leaf — листок на ґрунті, seedling — лоток із сіянцями, cutting — зріз без коренів, далі молода й доросла рослина */
export type Stage = 'leaf' | 'seedling' | 'cutting' | 'young' | 'adult'

/** Два набори ознак, по одному від кожного з батьків */
export type Genome = [PlantLook, PlantLook]

export interface Breed {
  /** id рослини магазину; немає — виведена в грі */
  shopId?: string
  name: string
  genus: string
  look: PlantLook
  /** Лише у виведених: у рослин магазину рахується з їхніх батьків (genetics.ts) */
  genome?: Genome
  parents?: [string, string]
  /** Увесь листок без хлорофілу — сама не виживе */
  albino?: boolean
}

export interface Plant {
  id: string
  breed: Breed
  shelf: number
  slot: number
  stage: Stage
  /** 0…1 у межах стадії (у дорослої — наскільки виросла) */
  growth: number
  /** Вологість ґрунту 0…1 */
  soil: number
  soilType: SoilId
  pot: PotId
  /** Запас води в листі 0…1 */
  hydration: number
  /** Скільки днів поспіль ґрунт мокрий */
  soggyDays: number
  rot: number
  stretch: number
  burn: number
  /** Забарвлення від світла й прохолоди */
  stress: number
  health: number
  /** Скільки ще днів діє добриво; overfed — солі від зайвого */
  fed: number
  overfed: number
  pest: { id: PestId; level: number; seen: boolean } | null
  /** Коли відцвіте */
  bloomUntil: number
  /** На якому цвітінні вже збирали пилок */
  pollenOf?: number
  /** Коли востаннє прибирали сухе листя */
  trimDay?: number
  /** Коли востаннє цвіла (щоб не цвіла без перерви) */
  lastBloom: number
  pods: { readyDay: number; father: Breed } | null
  /** Зріз підсихає до цього дня: поливати раніше не можна */
  callusUntil: number
  pups: number
  /** День, коли знову можна взяти листок */
  leafDay: number
  /** Поставлена на це місце (до яскравого світла рослина звикає) */
  placedDay: number
  bornDay: number
  /** Лоток із сіянцями: що виросло з насіння */
  brood?: Breed[]
  dead?: boolean
}

export interface Shelf {
  /** 0 — без лампи, 1 — проста, 2 — потужна */
  lamp: 0 | 1 | 2
  /** Підпис гравця на табличці */
  label?: string
}

export interface SeedLot {
  id: string
  mother: Breed
  father: Breed
}

/** Чого хоче покупець */
export interface Wish {
  kind: 'genus' | 'leaf' | 'colour' | 'edge' | 'farina' | 'ruffle' | 'bumps' | 'variegated' | 'fuzz' | 'own' | 'stress'
  value?: string
}
export interface Order {
  id: string
  who: number
  wish: Wish
  reward: number
  until: number
}

export interface Lot {
  shopId: string
  price: number
  /** Рослина від перекупника: дешевша, та може приїхати зі шкідником */
  risky: boolean
  sold?: boolean
}

/** Дії, які рахуємо для завдань і досягнень */
export type Counted = 'water' | 'trim' | 'feed' | 'sold' | 'leaf' | 'repot' | 'grown' | 'planted' | 'orders' | 'cured' | 'pollen' | 'crossed'
export interface Reward {
  coins?: number
  compost?: number
  pollen?: number
}
export interface Quest {
  id: string
  kind: Counted
  need: number
  have: number
  reward: Reward
}

export type Tone = 'good' | 'bad' | 'info' | 'wow'
export interface LogEntry {
  day: number
  tone: Tone
  text: string
}

export interface GameState {
  v: 1
  day: number
  coins: number
  /** З сухого листя й загиблих здорових рослин; ним підживлюють */
  compost: number
  /** З квітів; на нього запилюють і вимінюють рідкісні рослини */
  pollen: number
  xp: number
  /** Розмір теплиці (немає — старе збереження, доповнює fillIn) */
  size: 1 | 2 | 3 | 4
  /** Коли востаннє з'являвся новий шкідник */
  pestDay?: number
  rng: number
  nextId: number
  plants: Plant[]
  shelves: Shelf[]
  supplies: Partial<Record<SupplyId, number>>
  devices: DeviceId[]
  /** Чи чистий ніж: після кожного зрізу — ні */
  knifeClean: boolean
  seeds: SeedLot[]
  orders: Order[]
  lots: Lot[]
  /** Чого шукають цього тижня: за таку рослину дають більше */
  trend: Wish
  log: LogEntry[]
  /** Рослини магазину, які вже були в теплиці */
  album: string[]
  /** Виведені й названі сорти */
  cultivars: { name: string; parents: [string, string]; look: PlantLook; genus: string; day: number }[]
  /** Які шкідники й негаразди вже зустрічались (відкриті в довіднику) */
  met: string[]
  quests: Quest[]
  /** Отримані досягнення */
  goals: string[]
  done: Partial<Record<Counted, number>>
  /** Рослина тижня на обмін за пилок */
  swap: { shopId: string; pollen: number; sold?: boolean } | null
  /** Ім'я в рейтингу; немає — гравця в ньому не видно */
  nick?: string
  stats: { sold: number; died: number; bred: number; leaves: number; orders: number }
  /** Коли збережено (мс) — щоб порахувати, скільки гравця не було */
  savedAt: number
}

/** Що сталося після дії: коротко й чому так (біологія) */
export interface Outcome {
  state: GameState
  tone: Tone
  text: string
  ok: boolean
}
