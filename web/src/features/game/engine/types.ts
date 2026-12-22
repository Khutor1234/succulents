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
  /** Мутація, що з'явилась у теплиці (mutation.ts) */
  sport?: Sport
  /** З якої рослини магазину походить мутант (щоб ціна йшла від неї) */
  from?: string
}

/** Несподівані форми: варієгатна, гребінчаста, монстрозна */
export type Sport = 'variegata' | 'cristata' | 'monstrose'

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
  pest: PestState | null
  /** Коли відцвіте */
  bloomUntil: number
  /** На якому цвітінні вже збирали пилок */
  pollenOf?: number
  /** Коли востаннє зібрали пилок (свіжий тиждень — biology.ts POLLEN_KEEP) */
  pollenDay?: number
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

/**
 * Шкідник чи хвороба на рослині. level 0…1; next — до цього дня діє попередня обробка (виживають лише яйця,
 * тож шкідників не більшає), повторити той самий засіб раніше — марно (biology.ts TREAT_EVERY).
 */
export interface PestState {
  id: PestId
  level: number
  seen: boolean
  /** Рівень, коли помітили (для смужки «скільки лишилось») */
  first?: number
  /** Коли й чим обробляли востаннє */
  treated?: number
  last?: string
  next?: number
}

export interface Shelf {
  /** 0 — без лампи, 1 — проста, 2 — потужна */
  lamp: 0 | 1 | 2
  /** Лікарня: закрита шафа для хворих — шкідники з неї й на неї не переходять (не займає місця полиці в теплиці) */
  kind?: 'hospital'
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
  kind: 'genus' | 'leaf' | 'colour' | 'edge' | 'farina' | 'ruffle' | 'bumps' | 'variegated' | 'fuzz' | 'own' | 'stress' | 'sport'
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
export type Counted = 'water' | 'trim' | 'feed' | 'sold' | 'leaf' | 'repot' | 'grown' | 'planted' | 'orders' | 'cured' | 'pollen' | 'crossed' | 'pup' | 'sown' | 'rooted'
/** Що ще рахуємо для сюжету й досягнень (завдань на це немає) */
export type Tally = Counted | 'cut' | 'mutant' | 'named' | 'inspect' | 'swapped' | 'box' | 'decor' | 'drawn' | 'garden' | 'gardenHarvest'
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
  done: Partial<Record<Tally, number>>
  /** Коли востаннє міняли завдання на інше (раз на день) */
  questSwapDay?: number
  /** Сюжет: розділ (з нуля), отримані нагороди, скільки було зроблено на початку розділу */
  story?: { chapter: number; claimed: string[]; from?: Partial<Record<string, number>> }
  /** Куплені прикраси (engine/decor.ts) */
  decor?: string[]
  /** Вода в бочці, л (немає — старе збереження, fillIn наливає повну) */
  water?: number
  /** Рівень бочки 1…4 (BARRELS у water.ts) */
  barrel?: number
  /** Погода сьогодні: дощ поповнює бочку й поливає сад; low — нічна температура надворі, °C */
  weather?: { kind: 'sun' | 'cloud' | 'rain' | 'snow'; litres: number; low: number }
  /** Коли востаннє писали, що крапельному поливу забракло води */
  dripDryDay?: number
  /** Сад на подвір'ї (garden.ts) і скільки в ньому грядок */
  garden?: GardenPlant[]
  beds?: number
  /** Вигляд теплиці (decor.ts LOOKS) і куплені варіанти: 'floor:wood' */
  look?: { floor?: Floor; frame?: Frame }
  looks?: string[]
  /** Попит дня в крамниці: за такі рослини сьогодні платять більше */
  demand?: { day: number; wants: { wish: Wish; bonus: number }[] }
  /** Рослина тижня на обмін за пилок */
  swap: { shopId: string; pollen: number; sold?: boolean } | null
  /** Ім'я в рейтингу; немає — гравця в ньому не видно */
  nick?: string
  stats: { sold: number; died: number; bred: number; leaves: number; orders: number }
  /** Коли збережено (мс) — щоб порахувати, скільки гравця не було */
  savedAt: number
}

export type Floor = 'brick' | 'terracotta' | 'wood' | 'pebble'
export type Frame = 'white' | 'green' | 'black' | 'copper'

export interface GardenPlant {
  bed: number
  /** id з GARDEN (garden.ts) */
  id: string
  planted: number
  stage: 'young' | 'adult'
  /** 0…1 до дорослої */
  grow: number
  health: number
  /** Вологість ґрунту 0…1 */
  soil: number
  /** Накрита на зиму (агроволокно) */
  covered?: boolean
  /** Коли знову можна збирати (дітки, лопатки, насіння) */
  harvestDay: number
  dead?: boolean
}

/** Що сталося після дії: коротко й чому так (біологія) */
export interface Outcome {
  state: GameState
  tone: Tone
  text: string
  ok: boolean
}
