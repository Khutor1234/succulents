import type { Season } from '../engine/types'
import type { Ctx } from './ink'

/**
 * Місце, яким ходить герой: теплиця, подвір'я, крамниця. Вигляд — згори навскіс (як у затишних іграх-фермах):
 * підлогу видно зверху, а стіни, меблі й люди стоять «лицем» до нас. x — праворуч, y — вниз екрана (ближче до нас).
 * Людина ≈ 120 одиниць заввишки, рослина в горщику ≈ 92 × 107, двері ≈ 100 × 165.
 */
export type Rect = readonly [x: number, y: number, w: number, h: number]
export type Dir = 'up' | 'down' | 'left' | 'right'

/** Річ, що стоїть на підлозі. Малюється за порядком `base` — хто ближче до нас, той зверху. */
export interface Prop {
  /** y лінії, де річ торкається підлоги */
  base: number
  paint: (c: Ctx, time: number) => void
  /** Рухається щокадру; інакше малюнок робиться один раз і запам'ятовується (тоді потрібні `bounds`) */
  live?: boolean
  /** Межі малюнка */
  bounds: Rect
}
/** Місце, до якого підходять і щось роблять */
export interface Spot {
  /** Без напису над місцем (і героїня сама на нього не «натрапляє») */
  quiet?: boolean
  id: string
  label: string
  /** Куди можна натиснути */
  area: Rect
  /** Де стати й куди дивитись */
  stand: { x: number; y: number; dir: Dir }
}
export interface Scene {
  w: number
  h: number
  /** Підлога, задня стіна й усе, що завжди позаду (малюється один раз) */
  back: (c: Ctx) => void
  props: Prop[]
  /** Де ходити не можна */
  walls: Rect[]
  spots: Spot[]
  /** Колір навколо місця, якщо екран більший за нього */
  around?: string
  /** Увечері все далі від героїні тоне в цьому кольорі (множиться) */
  dusk?: string
}
export interface SceneLook {
  season: Season
  /** Темна тема — вечір: тепле світло ламп, холодні тіні */
  night: boolean
}
