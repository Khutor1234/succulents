/**
 * Шлях покупця в Telegram-боті: які повідомлення він отримує на кожному етапі, з якими кнопками (прохання власниці 20.12.2026).
 * ОДНАКОВИЙ файл у functions/src і web/src/lib: тут тексти за замовчуванням і правила, зміни власниці — tgSettings/flow
 * (адмінка → «Замовлення» → «Шлях покупця»). Бот бере тексти лише звідси.
 *
 * Текст: {номер}, {сума}… — дані замовлення; *жирний*; рядок, для якого даних немає (напр. {бонуси} у гостя), зникає.
 */
export const FLOW_STAGES = ['new', 'confirmed', 'paid', 'shipped', 'done', 'cancelled', 'other'] as const
export type FlowStage = (typeof FLOW_STAGES)[number]

/** Дані, які можна вставити в текст, і приклад для перегляду в адмінці */
export const FLOW_VARS = {
  імя: 'Олена',
  номер: 'SC-1024',
  сума: '850 грн',
  товари: '• Echeveria Lola × 1\n• Crassula ovata × 2',
  доставка: 'Доставка безкоштовна 🚚',
  реквізити: '(ваші реквізити з «Налаштувань»)',
  ттн: '20450123456789',
  бонуси: '42,50 грн',
  етап: 'Замовлення вже в дорозі.',
} as const
export type FlowVar = keyof typeof FLOW_VARS

interface ButtonDef {
  id: string
  label: string
  /** Без неї шлях зупиниться — вимкнути не можна, лише перейменувати */
  locked?: boolean
}
interface MessageDef {
  stage: FlowStage
  text: string
  vars: FlowVar[]
  /** Без цих даних повідомлення не має сенсу */
  need?: FlowVar[]
  /** Вимкнути не можна */
  locked?: boolean
  buttons?: ButtonDef[]
  /** Відповідь на кнопку іншого повідомлення */
  after?: string
  /** Можна додавати власні кнопки */
  own?: boolean
}

const CONFIRM: ButtonDef[] = [
  { id: 'ok', label: '✅ Так, підтверджую', locked: true },
  { id: 'q', label: '💬 Маю питання' },
]
const ORDER: FlowVar[] = ['імя', 'номер', 'сума']

/** Усі повідомлення покупцю — у порядку, як вони приходять */
export const FLOW_MESSAGES = {
  welcome: {
    stage: 'new',
    text: '🌵 Вітаю! Ви стежите за замовленням *{номер}*:\n{товари}\n\nДо сплати: *{сума}*\n{доставка}\n\nНайближчим часом надішлю сюди фото ваших рослин — ви підтвердите замовлення, і я надішлю реквізити для оплати.\n\nЯкщо є питання — просто напишіть сюди, я відповім.',
    vars: [...ORDER, 'товари', 'доставка'],
    own: true,
  },
  askPhoto: {
    stage: 'new',
    text: 'Як вам рослинки? 🌿 Якщо все до душі — натисніть «Так, підтверджую», і я надішлю реквізити для оплати замовлення {номер}. А якщо є питання чи побажання — пишіть, із радістю відповім 💚',
    vars: ORDER,
    locked: true,
    buttons: CONFIRM,
    own: true,
  },
  askNoPhoto: {
    stage: 'new',
    text: '🌿 Будь ласка, підтвердіть замовлення {номер}: натисніть «Так, підтверджую», і я надішлю реквізити для оплати. А якщо є питання чи побажання — пишіть, із радістю відповім 💚',
    vars: ORDER,
    locked: true,
    buttons: CONFIRM,
    own: true,
  },
  question: {
    stage: 'new',
    text: 'Напишіть ваше питання сюди — я відповім якнайшвидше.',
    vars: ORDER,
    after: 'q',
  },
  requisites: {
    stage: 'confirmed',
    text: '💳 Замовлення {номер} підтверджене!\nДо сплати: *{сума}*\n\n{реквізити}',
    vars: [...ORDER, 'реквізити'],
    need: ['реквізити'],
    locked: true,
    buttons: [{ id: 'paid', label: '✅ Я оплатив(ла)' }],
    own: true,
  },
  claimed: {
    stage: 'confirmed',
    text: 'Дякуємо! Перевірю оплату й напишу, щойно вона надійде. Якщо маєте квитанцію — можете надіслати її фото сюди.',
    vars: ORDER,
    after: 'paid',
  },
  paid: {
    stage: 'paid',
    text: '💚 Оплату за замовлення {номер} отримано, дякуємо! Готуємо рослини до відправки — щойно відправимо, надішлю номер накладної.',
    vars: ORDER,
    own: true,
  },
  shipped: {
    stage: 'shipped',
    text: '🚚 Замовлення {номер} відправлено Новою Поштою!\nНомер накладної (ТТН): {ттн}\n\nНатисніть «Скопіювати ТТН» і вставте номер у застосунку «Нова пошта» — або відстежте на сайті.',
    vars: [...ORDER, 'ттн'],
    need: ['ттн'],
    buttons: [
      { id: 'copy', label: '📋 Скопіювати ТТН' },
      { id: 'track', label: '📦 Відстежити на сайті' },
    ],
    own: true,
  },
  shippedNoTtn: {
    stage: 'shipped',
    text: '🚚 Замовлення {номер} відправлено! Номер накладної надішлю окремо.',
    vars: ORDER,
    own: true,
  },
  done: {
    stage: 'done',
    text: '🎉 Замовлення {номер} виконане. Дякуємо, що обрали нас! Нехай рослини швидко приживуться 🌵\n🎁 На ваш бонусний рахунок нараховано {бонуси} — ними можна оплатити частину наступного замовлення.',
    vars: [...ORDER, 'бонуси'],
    own: true,
  },
  review: {
    stage: 'done',
    text: '💚 Будемо дуже вдячні за ваш відгук! Як вам рослинки й замовлення {номер}? Оцініть, будь ласка:',
    vars: ORDER,
  },
  reviewGood: {
    stage: 'done',
    text: 'Дякуємо! 🌿 Напишіть, будь ласка, кілька слів — що сподобалось? Можна й фото рослин на новому місці.',
    vars: ORDER,
    buttons: [{ id: 'rskip', label: 'Без коментаря' }],
    after: '4⭐ 5⭐',
  },
  reviewBad: {
    stage: 'done',
    text: 'Дякуємо за чесну оцінку. Напишіть, будь ласка, що було не так — ми обовʼязково врахуємо 🙏',
    vars: ORDER,
    buttons: [{ id: 'rskip', label: 'Без коментаря' }],
    after: '1⭐ 2⭐ 3⭐',
  },
  reviewThanks: { stage: 'done', text: 'Дякуємо за відгук! 💚 Нам дуже приємно.', vars: ORDER },
  cancelled: {
    stage: 'cancelled',
    text: 'Замовлення {номер} скасовано. Якщо це помилка чи є питання — просто напишіть сюди.',
    vars: ORDER,
    own: true,
  },
  welcomeLater: {
    stage: 'other',
    text: '🌵 Вітаю! Ви стежите за замовленням *{номер}*:\n{товари}\n\nДо сплати: *{сума}*\n{доставка}\n\n{етап}\n\nЯкщо є питання — просто напишіть сюди, я відповім.',
    vars: [...ORDER, 'товари', 'доставка', 'етап'],
    own: true,
  },
  hello: {
    stage: 'other',
    text: '🌵 Вітаю! Тут приходять оновлення про замовлення в магазині «сукуленти.». Після оформлення замовлення на сайті натисніть «Стежити за замовленням».',
    vars: [],
  },
  noOrder: {
    stage: 'other',
    text: 'Щоб я знав, про яке замовлення мова, натисніть «Стежити за замовленням» на сайті після оформлення.',
    vars: [],
  },
  unsupported: {
    stage: 'other',
    text: 'На жаль, такий файл я не можу прийняти 🙏 Надішліть, будь ласка, фото, відео, голосове повідомлення чи PDF (до 20 МБ) — або напишіть текстом.',
    vars: [],
  },
} as const satisfies Record<string, MessageDef>

export type FlowMessageId = keyof typeof FLOW_MESSAGES
export const FLOW_IDS = Object.keys(FLOW_MESSAGES) as FlowMessageId[]
export const flowDef = (id: FlowMessageId): MessageDef => FLOW_MESSAGES[id]

/** Кнопки продавця під замовленням у Telegram — за етапами; вимкнені — у sellerOff як «етап.кнопка» */
export const SELLER_BUTTONS: Partial<Record<FlowStage, { id: string; label: string }[]>> = {
  new: [
    { id: 'ask', label: '📸 Фото на підтвердження' },
    { id: 'askNow', label: '✅ Попросити підтвердити (без фото)' },
    { id: 'paid', label: '💰 Оплату отримано' },
    { id: 'msg', label: '💬 Написати покупцю' },
    { id: 'cancel', label: '❌ Скасувати замовлення' },
  ],
  confirmed: [
    { id: 'paid', label: '💰 Оплату отримано' },
    { id: 'req', label: '💳 Реквізити ще раз' },
    { id: 'msg', label: '💬 Написати покупцю' },
    { id: 'cancel', label: '❌ Скасувати замовлення' },
  ],
  paid: [
    { id: 'ttn', label: '🧾 Ввести ТТН' },
    { id: 'msg', label: '💬 Написати покупцю' },
    { id: 'cancel', label: '❌ Скасувати замовлення' },
  ],
  shipped: [
    { id: 'ttn', label: '🧾 Ввести ТТН' },
    { id: 'done', label: '🎉 Виконано' },
    { id: 'msg', label: '💬 Написати покупцю' },
    { id: 'cancel', label: '❌ Скасувати замовлення' },
  ],
  done: [{ id: 'msg', label: '💬 Написати покупцю' }],
  cancelled: [{ id: 'msg', label: '💬 Написати покупцю' }],
}

/** Власна кнопка: reply — бот відповідає текстом value, link — відкриває адресу value */
export interface OwnButton {
  id: string
  label: string
  kind: 'reply' | 'link'
  value: string
}
export interface FlowMessage {
  on: boolean
  text: string
  buttons: Record<string, { on: boolean; label: string }>
  own: OwnButton[]
}
export interface BotFlow {
  messages: Record<FlowMessageId, FlowMessage>
  sellerOff: string[]
}

export const FLOW_LIMITS = { text: 2000, label: 40, own: 3 }

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')
const obj = (v: unknown) => (v && typeof v === 'object' ? (v as Record<string, unknown>) : {})
export const isLink = (s: string) => /^https:\/\/[^\s/]+\.[^\s]+$/.test(s)

/** Записане власницею поверх текстів за замовчуванням; порожнє чи зіпсоване — за замовчуванням */
export function parseMessage(id: FlowMessageId, raw: unknown): FlowMessage {
  const def = flowDef(id)
  const r = obj(raw)
  const text = str(r.text, FLOW_LIMITS.text) || def.text
  const missing = (def.need ?? []).filter((v) => !varsIn(text).includes(v))
  const saved = obj(r.buttons)
  return {
    on: def.locked || r.on !== false,
    text: [text, ...missing.map((v) => `{${v}}`)].join('\n\n'),
    buttons: Object.fromEntries(
      (def.buttons ?? []).map((b) => {
        const s = obj(saved[b.id])
        return [b.id, { on: b.locked || s.on !== false, label: str(s.label, FLOW_LIMITS.label) || b.label }]
      }),
    ),
    own: (def.own && Array.isArray(r.own) ? r.own : [])
      .map(obj)
      .map((b): OwnButton => ({ id: str(b.id, 8), label: str(b.label, FLOW_LIMITS.label), kind: b.kind === 'link' ? 'link' : 'reply', value: str(b.value, FLOW_LIMITS.text) }))
      .filter((b) => /^[a-z0-9]+$/.test(b.id) && b.label && b.value && (b.kind === 'reply' || isLink(b.value)))
      .slice(0, FLOW_LIMITS.own),
  }
}

export function parseFlow(raw: unknown): BotFlow {
  const r = obj(raw)
  const saved = obj(r.messages)
  return {
    messages: Object.fromEntries(FLOW_IDS.map((id) => [id, parseMessage(id, saved[id])])) as BotFlow['messages'],
    sellerOff: Array.isArray(r.sellerOff) ? r.sellerOff.filter((x): x is string => typeof x === 'string') : [],
  }
}

const VAR = /\{([^{}\n]{1,20})\}/g
const varName = (s: string) => s.trim().toLowerCase().replace(/['’ʼ`]/g, '')
/** Усі {…} у тексті — щоб адмінка підказала описку */
export const varsIn = (text: string) => [...text.matchAll(VAR)].map((m) => varName(m[1]))

/**
 * Текст з даними замовлення. Рядок, де даних немає (порожнє значення), зникає; невідоме {…} лишається як є.
 * esc — екранування тексту власниці, bold — жирний; значення vars — уже готові (екрановані).
 */
export function fillText(text: string, vars: Partial<Record<FlowVar, string>>, esc: (s: string) => string, bold: (s: string) => string): string {
  const value = (name: string) => vars[varName(name) as FlowVar]
  return text
    .split('\n')
    .filter((line) => ![...line.matchAll(VAR)].some((m) => value(m[1]) === ''))
    .map((line) => esc(line).replace(/\*([^*]+)\*/g, (_, s: string) => bold(s)).replace(VAR, (all, name: string) => value(name) ?? all))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}
