/**
 * Прикраси, які гравець відкриває з рівнем і купує за монети (прохання власниці 22.12.2026:
 * «крамницю можна прикрашати з рівнем»). Лише вигляд, на біологію не впливають.
 * Малює їх art/ за id; купівля — engine (buyDecor), вибір — вікно «Прикраси».
 */
export type DecorPlace = 'shop' | 'greenhouse' | 'yard'

export interface Decor {
  id: string
  place: DecorPlace
  /** З якого рівня гравця можна купити */
  level: number
  price: number
  name: string
}

export const DECOR: readonly Decor[] = [
  // Крамниця
  { id: 'shop-sign', place: 'shop', level: 2, price: 60, name: 'Вивіска з квіткою над прилавком' },
  { id: 'shop-garland', place: 'shop', level: 3, price: 90, name: 'Гірлянда з сушених квітів' },
  { id: 'shop-rug', place: 'shop', level: 4, price: 140, name: 'Плетений килим' },
  { id: 'shop-terrarium', place: 'shop', level: 5, price: 220, name: 'Скляний тераріум на прилавку' },
  { id: 'shop-armchair', place: 'shop', level: 6, price: 300, name: 'Крісло для гостей' },
  { id: 'shop-chandelier', place: 'shop', level: 8, price: 480, name: 'Люстра з рослинами' },
  // Теплиця
  { id: 'gh-radio', place: 'greenhouse', level: 2, price: 70, name: 'Старе радіо' },
  { id: 'gh-hammock', place: 'greenhouse', level: 3, price: 160, name: 'Гамак у кутку' },
  { id: 'gh-birdhouse', place: 'greenhouse', level: 5, price: 240, name: 'Шпаківня за склом' },
  { id: 'gh-stained', place: 'greenhouse', level: 7, price: 420, name: 'Вітраж із ехеверією' },
  // Подвір'я
  { id: 'yard-arch', place: 'yard', level: 3, price: 150, name: 'Арка з трояндами' },
  { id: 'yard-pond', place: 'yard', level: 5, price: 260, name: 'Ставок із лататтям' },
  { id: 'yard-swing', place: 'yard', level: 7, price: 380, name: 'Гойдалка на дереві' },
]

export const decorOf = (id: string) => DECOR.find((d) => d.id === id)

/**
 * Вигляд самої теплиці (прохання власниці 22.12.2026: «кастомізувати теплицю»): підлога й колір рами.
 * Купується раз, далі перемикається безкоштовно (buyLook в actions.ts); за замовчуванням — цегла й біла рама.
 */
export type LookPart = 'floor' | 'frame'
export interface LookOption {
  part: LookPart
  value: string
  price: number
  level: number
  name: string
}
export const LOOKS: readonly LookOption[] = [
  { part: 'floor', value: 'brick', price: 0, level: 1, name: 'Цегляна доріжка' },
  { part: 'floor', value: 'terracotta', price: 90, level: 2, name: 'Теракотова плитка' },
  { part: 'floor', value: 'wood', price: 140, level: 3, name: 'Дерев’яний настил' },
  { part: 'floor', value: 'pebble', price: 200, level: 5, name: 'Річкова галька' },
  { part: 'frame', value: 'white', price: 0, level: 1, name: 'Біла рама' },
  { part: 'frame', value: 'green', price: 80, level: 2, name: 'Зелена рама' },
  { part: 'frame', value: 'black', price: 150, level: 4, name: 'Чорна рама' },
  { part: 'frame', value: 'copper', price: 300, level: 6, name: 'Мідна рама' },
]
export const lookOf = (part: LookPart, value: string) => LOOKS.find((l) => l.part === part && l.value === value)
/** Що зараз вибрано (з умовчаннями) */
export const currentLook = (s: { look?: { floor?: string; frame?: string } }) => ({ floor: s.look?.floor ?? 'brick', frame: s.look?.frame ?? 'white' })
