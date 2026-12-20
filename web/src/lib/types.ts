import type { Timestamp } from 'firebase/firestore'
import type { PlantTag } from './plants'

/** Ідентифікатор категорії (латиницею, з дефісами) — частина адреси /c/<id>. Список керується з адмінки. */
export type Category = string

/** Стартовий набір категорій, поки продавець нічого не змінював в адмінці. */
export const DEFAULT_CATEGORIES: { id: Category; name: string }[] = [
  { id: 'plants', name: 'Рослини' },
  { id: 'tools', name: 'Інструменти' },
  { id: 'pots', name: 'Горщики' },
  { id: 'soil', name: 'Ґрунтові суміші' },
  { id: 'fertilizers', name: 'Добрива' },
  { id: 'pest-control', name: 'Засоби від шкідників' },
]

export type Language = 'uk'

/**
 * Текст товару. Зараз сайт лише українською; `en` лишається необов'язковим полем,
 * щоб старі дані читались і англійську можна було повернути без міграції бази.
 */
export interface Localized {
  uk: string
  en?: string
}

export interface Product {
  id: string
  slug: string
  category: Category
  name: Localized
  description: Localized
  /** Ціна в копійках: 15000 = 150 грн. */
  price: number
  stock: number
  images: string[]
  /** Яке з фото (адреса з images) — фото живця: на картці показуємо його маленьким у куті. Порожньо — немає. */
  cuttingPhoto?: string
  /** Так само — фото дітки (тег 'baby'). */
  babyPhoto?: string
  isActive: boolean
  /**
   * Вимкнено (рослини тимчасово немає): не видно ніде — ні покупцям, ні продавцю в каталозі, пошуку, адмінці, —
   * лише у «Товари → Вимкнені». Вимикаючи, ховаємо й від покупців (isActive: false), а колишню видимість пам'ятаємо в activeBefore.
   */
  disabled?: boolean
  activeBefore?: boolean
  /**
   * Чи продається: false — покупці бачать «немає в наявності» й не можуть замовити, а продавець бачить справжній залишок
   * (рослина в колекції, але не на продаж). Не вказано — продається (так у всіх товарів, створених до цього поля).
   */
  forSale?: boolean
  /** Вид (рід) рослини латиною, напр. «Echeveria». Для не-рослин порожньо. */
  genus?: string
  /** Теги: 'cutting' (живець), 'baby' (дітка) і стани 'variegata' | 'cristata' | 'monstrose'. */
  tags?: PlantTag[]
  /** Інші назви, під якими рослину теж знають: «Sedum morganianum», «Ослячий хвіст». Шукаються пошуком. */
  aliases?: string[]
  /** Лише в браузері (withSourceBreeders): селекціонер рослини, від якої ця форма, — для пошуку й фільтра */
  sourceBreeder?: string
  /** Колишні адреси сторінки (змінені у «Виправленнях») — старі посилання ведуть на нову */
  oldSlugs?: string[]
  /** Батьки гібрида: [материнська ♀, батьківська ♂], напр. «Echeveria lilacina», «Echeveria Deresina». Лише для рослин; порожньо — не вказано. */
  parents?: string[]
  /**
   * Як рослина пов'язана з parents: 'hybrid' (за замовчуванням) — гібрид «A × B», можна знати лише одного з батьків;
   * 'cultivar' — відбір або мутація (спорт) від однієї рослини (parents[0]), напр. монстрозна форма виду;
   * 'natural' — природний вид, без батьків; природний ареал — у habitat.
   */
  origin?: PlantOrigin
  /** Природний ареал для 'natural': країна чи регіон, напр. «Мексика». */
  habitat?: string
  /** Культивар із назви окремо («Ruby Blush» для «Echeveria chihuahuaensis 'Ruby Blush'») — лише для поля «Культивар» у формі. */
  cultivarName?: string
  /** Хто вивів гібрид чи сорт: людина або розплідник/компанія, напр. «Dick Wright». Для природного виду порожньо. */
  breeder?: string
  /**
   * Походження звичайної версії (parents[0]) для форми: «Echeveria Lola variegata» від «Echeveria Lola», а та —
   * lilacina × derenbergii. Заповнює продавець у формі (згорнутий блок); немає — береться з картки звичайної версії.
   */
  base?: { origin: PlantOrigin; parents: string[]; habitat?: string } | null
  /** Характеристики, напр. «Діаметр горщика: 8 см». */
  specs?: { label: Localized; value: Localized }[]
  /** Скільки покупців (з акаунтом) додали в улюблене — рахує сервер (functions/onFavoritesChanged). */
  likes?: number
  /** Продавець позначив «на головну»: рослина показується в «Нових надходженнях» першою (поки є в наявності). */
  onHome?: boolean
  /** Коли позначили «на головну» — для порядку «як позначала». */
  onHomeAt?: Timestamp
  /** Продавець сама перевірила рослину вручну (галочка в списку товарів адмінки). Не вказано — не перевірено. */
  verified?: boolean
  createdAt?: Timestamp
}

export const ORIGINS = ['natural', 'hybrid', 'cultivar'] as const
/** Підказки для поля ареалу — найчастіші батьківщини сукулентів. */
export const HABITATS = ['Мексика', 'ПАР', 'Намібія', 'Мадагаскар', 'Канарські острови', 'США', 'Перу', 'Чилі', 'Болівія', 'Бразилія', 'Ємен', 'Китай'] as const
export type PlantOrigin = (typeof ORIGINS)[number]

export const ORDER_STATUSES = ['new', 'confirmed', 'shipped', 'done', 'cancelled'] as const
export type OrderStatus = (typeof ORDER_STATUSES)[number]
export type PaymentMethod = 'cod' | 'card_transfer'

export interface OrderItem {
  productId: string
  name: Localized
  price: number
  /** Скільки буде відправлено. */
  qty: number
  /** Скільки замовлено спочатку — є, якщо продавець змінював склад замовлення. */
  originalQty?: number
  /** Фото на момент замовлення (у старих замовлень його немає). */
  image?: string
  /** Живець / дітка на момент замовлення (у старих замовлень немає — тоді з тегів товару) */
  kinds?: ('cutting' | 'baby')[]
  /** Ціна на момент замовлення — є, якщо продавець потім змінив ціну. */
  originalPrice?: number
  /** Звичайна ціна, якщо куплено зі знижкою: 'level' — рівень покупця, 'bundle' — набір (lib/promo.ts); 'upsell' — лише старі замовлення */
  basePrice?: number
  promo?: 'upsell' | 'bundle' | 'level'
  /** Куплена набором, але знижка набору зараз не діє (продавець прибрав одну з трьох) */
  bundle?: boolean
  /** Товар додав продавець після оформлення. */
  added?: boolean
}

export interface Order {
  id: string
  number: string
  userId: string | null
  email: string
  items: OrderItem[]
  /** Сума товарів до знижки. У замовлень, створених до появи бонусів, поля немає. */
  subtotal?: number
  bonusUsed?: number
  /** Знижка (−) чи доплата (+) від продавця. */
  adjustment?: number
  adjustmentNote?: string
  /** Доставка за рахунок магазину (сума досягла порога) */
  freeShipping?: boolean
  /** До сплати. */
  total: number
  /** Бонуси від сплаченого — нараховуються, коли замовлення «Виконане». */
  bonusEarned?: number
  /** Спільна межа знижок і бонусів, %, що діяла під час замовлення (0 — без межі; старі замовлення — немає) */
  maxBenefit?: number
  /** Скільки % замовлення можна було оплатити бонусами (0 — без межі; старі замовлення — немає) */
  maxBonusPay?: number
  /** Рівень покупця на момент замовлення */
  level?: { name: string; percent: number }
  bonusCredited?: boolean
  adjustedAt?: Timestamp
  status: OrderStatus
  delivery: { fullName: string; phone: string; city: string; warehouse: string; comment: string }
  payment: { method: PaymentMethod; paid: boolean }
  lang: Language
  /** Telegram-бот: key — для посилання t.me/бот?start=key, chatId — покупець підписався (functions/src/telegram.ts) */
  telegram?: { key: string; chatId?: number }
  /** Номер накладної Нової Пошти — продавець надсилає його боту відповіддю на замовлення */
  ttn?: string
  /** Покупець натиснув у боті «Я оплатив(ла)» — треба перевірити надходження */
  paymentClaimed?: boolean
  createdAt?: Timestamp
}
