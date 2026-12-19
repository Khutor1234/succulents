import { Check, ClipboardList, PackageCheck, ShoppingBag } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { DRAW, draw } from './draw'

/**
 * Малюнки «пустелі» — один набір на весь сайт: зелений контур і світла заливка (кольори теми, тож у темній темі міняються самі).
 * Рухи — в index.css: sway (гойдається від вітру), grow (виростає), sunrise, trek (іде верблюд).
 */
const WARM = 'fill-sunset-200 stroke-sunset-500'
const BLOSSOM = 'M30 14c-4-3-6-7-5-12 3 0 4 1 5 3 1-2 2-3 5-3 1 5-1 9-5 12Z'

export const Cactus = draw(
  '0 0 70 100',
  <>
    <path d="M27 100V14a8 8 0 0 1 16 0v42h5a5 5 0 0 0 5-5V36a6 6 0 0 1 12 0v17a15 15 0 0 1-15 15h-7v32Z" />
    <path d="M27 76h-7A15 15 0 0 1 5 61V48a6 6 0 0 1 12 0v11a5 5 0 0 0 5 5h5" />
    <path d="M35 20v10M35 42v10M35 66v10" fill="none" />
  </>,
)

export const Aloe = draw(
  '0 0 80 50',
  <>
    <path d="M36 50C22 42 10 30 4 16c16 4 28 16 34 34ZM44 50c14-8 26-20 32-34-16 4-28 16-34 34Z" />
    <path d="M36 50C26 36 22 20 24 6c12 10 18 26 18 44ZM44 50c10-14 14-30 12-44-12 10-18 26-18 44Z" />
    <path d="M40 50c-8-14-8-34 0-48 8 14 8 34 0 48Z" />
  </>,
)

/** Круглий кактус із квіткою */
export const BarrelCactus = draw(
  '0 0 60 56',
  <>
    <path d={BLOSSOM} className={WARM} />
    <ellipse cx="30" cy="35" rx="26" ry="20" />
    <path d="M30 15v40M19 18c-6 11-6 24 0 34M41 18c6 11 6 24 0 34" fill="none" />
  </>,
)

/** Для лоадера: ті самі кактуси, але квіточки розкриваються й закриваються (прохання власниці 16.12.2026) */
const BLOOM = `${WARM} origin-bottom animate-bloom [transform-box:fill-box]`
const BloomingCactus = draw(
  '0 -10 70 110',
  <>
    <path d="M27 100V14a8 8 0 0 1 16 0v42h5a5 5 0 0 0 5-5V36a6 6 0 0 1 12 0v17a15 15 0 0 1-15 15h-7v32Z" />
    <path d="M27 76h-7A15 15 0 0 1 5 61V48a6 6 0 0 1 12 0v11a5 5 0 0 0 5 5h5" />
    <path d="M35 20v10M35 42v10M35 66v10" fill="none" />
    <g transform="translate(5 -9)"><path d={BLOSSOM} className={BLOOM} /></g>
    <g transform="translate(35 21) scale(0.7)"><path d={BLOSSOM} className={BLOOM} style={{ animationDelay: '-1.2s' }} /></g>
  </>,
)
const BloomingBarrel = draw(
  '0 0 60 56',
  <>
    <path d={BLOSSOM} className={BLOOM} style={{ animationDelay: '-0.6s' }} />
    <ellipse cx="30" cy="35" rx="26" ry="20" />
    <path d="M30 15v40M19 18c-6 11-6 24 0 34M41 18c6 11 6 24 0 34" fill="none" />
  </>,
)

export const Palm = draw(
  '0 0 84 100',
  <>
    <path d="M34 100C37 78 39 58 42 38h7c-2 20-3 40-2 62Z" />
    <path d="M45 36C30 32 16 42 13 60 24 48 34 42 45 36ZM46 36c15-4 29 6 32 24-11-12-21-18-32-24Z" />
    <path d="M45 36C34 20 16 18 5 34c15-4 27-3 40 2ZM46 36c11-16 29-18 34-2-12-4-22-3-34 2Z" />
    <path d="M45 36C42 20 32 8 17 8c11 8 20 17 28 28ZM46 36C48 20 58 8 73 8 62 16 53 25 46 36Z" />
  </>,
)

/** Сонце (помаранчева лінія, персикова середина), а в темній темі — світлий повний місяць. Скрізь однакові — так просила власниця */
export function SunMoon({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 80 80" strokeWidth="3" strokeLinejoin="round" className={`fill-sunset-200 stroke-sunset-500 dark:fill-ink dark:stroke-ink ${className}`} aria-hidden>
      <circle cx="40" cy="40" r="35" vectorEffect="non-scaling-stroke" />
    </svg>
  )
}

/** Верблюд — герой стежки замовлення */
export const Camel = draw(
  '0 0 102 82',
  <path d="M20 80V53c-8-6-8-16-2-21 5-4 6-17 15-17 8 0 9 14 12 14s4-14 12-14c9 0 9 17 13 21 6 3 5-13 8-21 2-7 11-8 13-3l6 4c2 4-2 8-7 7-4 1-3 8-5 18-2 12-9 15-15 15v24h-8V59c-10 3-24 3-34 0v21Z" />,
)

const STEPS = [
  { key: 'stepCart', icon: ShoppingBag, to: '/cart', camel: 'left-1/6' },
  { key: 'stepCheckout', icon: ClipboardList, to: '/checkout', camel: 'left-1/2' },
  { key: 'stepDone', icon: PackageCheck, to: '', camel: 'left-5/6' },
]

/**
 * Панорама вгорі кошика, оформлення й «Дякуємо»: верблюд іде стежкою «Кошик → Оформлення → Готово» до пальм.
 * `step` — де він зараз (0–2); з оформлення на пройдений «Кошик» можна повернутись.
 * Нерухома й однакового розміру на всіх трьох кроках (прохання власниці 19.12.2026): малює її Layout, а не сторінки, —
 * тож при переході вона лишається на місці й не блимає, міняються лише верблюд, позначки й заголовок.
 */
export function OrderTrail({ step, title }: { step: 0 | 1 | 2; title: string }) {
  const { t } = useTranslation()
  return (
    <div className="relative mb-6 h-56 overflow-hidden rounded-3xl bg-sand-200 sm:h-52">
      <SunMoon className="absolute right-[22%] bottom-24 h-12 dark:bottom-26 dark:h-9" />
      <Palm className="absolute right-[4%] bottom-19 h-18" />
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-22 w-full fill-sand-300" aria-hidden>
        <path d="M0 14C160 0 300 4 480 12S820 18 1000 4V100H0Z" />
      </svg>
      <div className={`absolute bottom-16 -translate-x-1/2 ${STEPS[step].camel}`}>
        <Camel tone="fill-sand-50 stroke-brand-600" className="h-13" />
      </div>
      <h1 className="absolute top-5 right-5 left-5 font-display text-2xl leading-tight font-extrabold text-brand-600 sm:text-4xl">{title}</h1>
      <ol aria-label={t('checkout.steps')} className="absolute inset-x-0 bottom-3 grid grid-cols-3">
        {STEPS.map(({ key, icon: Icon, to }, i) => {
          const done = i < step
          const body = (
            <>
              <span
                className={`relative flex h-8 w-8 items-center justify-center rounded-full ${
                  i === step ? 'bg-brand-600 text-sand-50' : `border-2 bg-sand-300 ${done ? 'border-brand-600 text-brand-600' : 'border-sand-700 text-sand-700'}`
                }`}
              >
                {done ? <Check size={18} strokeWidth={3} aria-hidden /> : <Icon size={17} strokeWidth={2.2} aria-hidden />}
              </span>
              <span className={`text-sm leading-none ${i === step ? 'font-extrabold' : 'font-medium'}`}>{t(`checkout.${key}`)}</span>
            </>
          )
          return (
            <li key={key} aria-current={i === step ? 'step' : undefined} className="relative">
              {i > 0 && <span className="absolute top-3.75 right-[calc(50%+22px)] left-[calc(-50%+22px)] border-t-3 border-dotted border-sand-700" aria-hidden />}
              {done && step === 1 ? (
                <Link to={to} className="flex flex-col items-center gap-1.5 underline-offset-4 hover:underline">
                  {body}
                </Link>
              ) : (
                <div className="flex flex-col items-center gap-1.5">{body}</div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}

const ON_GREEN = 'fill-none stroke-brand-100'
const OASIS = [
  { Plant: Aloe, size: 'h-6', at: 20 },
  { Plant: Cactus, size: 'h-12', at: 40 },
  { Plant: Aloe, size: 'h-8', at: 60 },
  { Plant: Cactus, size: 'h-10', at: 80 },
  { Plant: Palm, size: 'h-14', at: 100 },
]

/** Оаза на зеленій плашці кошика: що ближче сума до мінімальної (percent), то більше рослин виросло */
export function GrowingOasis({ percent }: { percent: number }) {
  return (
    <div className="flex h-14 items-end justify-between px-1" aria-hidden>
      {OASIS.map(({ Plant, size, at }) => (
        <span key={at} className={`origin-bottom transition-[scale,opacity] duration-700 ease-[cubic-bezier(0.3,1.5,0.5,1)] ${percent >= at ? '' : 'scale-30 opacity-60'}`}>
          <Plant tone={ON_GREEN} stroke={4} className={`${size} ${percent >= at ? 'animate-sway' : ''}`} delay={`-${at / 25}s`} />
        </span>
      ))}
    </div>
  )
}

const MAIN = { cactus: Cactus, palm: Palm, barrel: BarrelCactus }

/**
 * Маленька сценка для порожніх сторінок (кошик, улюблене, пошук, 404, «Дякуємо»): рослини виростають із дюни, сходить сонце.
 * `main` — головна рослина посередині.
 */
export function DesertScene({ main = 'cactus', className = '' }: { main?: keyof typeof MAIN; className?: string }) {
  const Main = MAIN[main]
  return (
    <div className={`relative mx-auto h-40 w-64 overflow-hidden ${className}`} aria-hidden>
      <SunMoon className="absolute bottom-7 left-[70%] h-16 animate-sunrise dark:bottom-24 dark:h-10" />
      <Aloe className="absolute bottom-8 left-[67%] h-9 animate-grow" delay="250ms" />
      <svg viewBox="0 0 256 60" className="absolute inset-x-0 bottom-0 h-15 w-full fill-sand-300">
        <path d="M60 60C110 40 150 18 190 22s50 20 62 38Z" />
      </svg>
      <Main className={`absolute bottom-6 left-1/2 -translate-x-1/2 animate-grow ${main === 'barrel' ? 'h-20' : 'h-28'}`} />
      {main !== 'barrel' && <BarrelCactus className="absolute bottom-4 left-[17%] h-11 animate-grow" delay="400ms" />}
      <svg viewBox="0 0 256 60" className="absolute inset-x-0 bottom-0 h-15 w-full fill-brand-600">
        <path d="M4 60C50 22 110 24 150 36s70 12 102 24Z" />
      </svg>
    </div>
  )
}

/**
 * Фірмове завантаження — скрізь на сайті й в адмінці, де щось вантажиться, замість напису «Завантаження…» (прохання
 * власниці 19.12.2026): кактуси на піску. Посередині вільного місця; `small` — низеньке, для блоків усередині сторінки.
 */
export function GrowingLoader({ small = false }: { small?: boolean }) {
  const { t } = useTranslation()
  return (
    <div role="status" className={`flex flex-col items-center justify-center gap-2 text-sm font-bold text-sand-700 ${small ? 'py-4' : 'min-h-[45svh] py-8'}`}>
      {/* Рослинки стоять на піску й гойдаються кожна у свій час, наче від вітру в пустелі */}
      <div className="flex h-16 items-end gap-1.5 border-b-3 border-sand-300 px-3">
        <BloomingBarrel className="h-7 animate-breeze" delay="-0.5s" />
        <BloomingCactus className="h-16 animate-breeze" />
        <Aloe className="h-6 animate-breeze" delay="-1s" />
      </div>
      {t('loading')}
    </div>
  )
}

/** Те саме на всю сторінку — поки вантажиться сама сторінка чи перевіряється вхід */
export function PageLoader() {
  return (
    // На висоту екрана — щоб низ сайту не вискакував, поки вантажиться
    <div className="min-h-svh">
      <div className="grid min-h-[70svh] place-items-center">
        <GrowingLoader />
      </div>
    </div>
  )
}

/** Місця квіток на кактусі кнопки (координати малюнка 70×106): верхівка, права гілка, ліва гілка, боки стовбура */
const FLOWER_SPOTS: [number, number][] = [
  [35, 13],
  [59, 37],
  [11, 49],
  [43, 46],
  [27, 34],
]

/**
 * Пейзаж усередині кнопки «У кошик»: унизу дюна, ліворуч помаранчеве сонце (і в темній темі), праворуч кактус —
 * завжди на тому самому місці, і на пісочній кнопці, і на зеленій «уже в кошику»; на пісочній у спокої трохи опущені й підіймаються, коли навели мишкою; на зеленій уже стоять підняті й нікуди не рухаються — після «У кошик» міняється лише колір і з'являється квітка. `flowers` — скільки штук цієї рослини в кошику:
 * на кактусі розцвітає стільки ж квіток (до 5); `green` — зелена кнопка (дюна темніше-зелена); кактус і сонце самі не змінюються (прохання власниці 16.12.2026).
 * Кнопка має бути `group/buy relative overflow-hidden`.
 */
export function ButtonDesert({ flowers = 0, green = false, raised = false, edge = false }: { flowers?: number; green?: boolean; raised?: boolean; edge?: boolean }) {
  // edge — сонце й кактус біля самих країв (кнопки з довгим текстом: «Оформити замовлення»), щоб не налазили на текст
  // raised — підняті, хоч курсора й нема: зелена кнопка або щойно прибрали з кошика (опустяться, коли курсор відведуть)
  const up = green || raised
  return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      <svg
        viewBox="0 0 80 80"
        strokeWidth="3"
        className={`absolute bottom-0 ${edge ? 'left-3' : 'left-[max(16%,3.75rem)]'} h-7 fill-sunset-200 stroke-sunset-500 dark:fill-[#f5c7a0] dark:stroke-[#d9662f] transition-transform duration-500 ease-out ${up ? '-translate-y-2' : 'translate-y-2 group-hover/buy:-translate-y-2 group-focus-visible/buy:-translate-y-2 group-active/buy:-translate-y-2'}`}
      >
        <circle cx="40" cy="40" r="35" vectorEffect="non-scaling-stroke" />
      </svg>
      <svg
        viewBox="0 -6 70 112"
        {...DRAW}
        strokeWidth={5}
        className={`absolute ${edge ? 'right-3' : 'right-[max(16%,3.75rem)]'} -bottom-1 h-10 fill-dune-100 stroke-dune-cactus transition-transform duration-500 ease-[cubic-bezier(0.3,1.6,0.5,1)] ${up ? '' : 'translate-y-2 group-hover/buy:translate-y-0 group-focus-visible/buy:translate-y-0 group-active/buy:translate-y-0'}`}
      >
        <path d="M27 106V20a8 8 0 0 1 16 0v42h5a5 5 0 0 0 5-5V42a6 6 0 0 1 12 0v17a15 15 0 0 1-15 15h-7v32Z" />
        <path d="M27 82h-7A15 15 0 0 1 5 67V54a6 6 0 0 1 12 0v11a5 5 0 0 0 5 5h5" />
        {FLOWER_SPOTS.slice(0, flowers).map(([x, y]) => (
          <g key={`${x}-${y}`} transform={`translate(${x - 30 * 1.5} ${y - 14 * 1.5}) scale(1.5)`}>
            <path
              d={BLOSSOM}
              strokeWidth={3}
              className="origin-bottom animate-blossom fill-sunset-200 stroke-sunset-500 [transform-box:fill-box] dark:fill-[#f5c7a0] dark:stroke-[#d9662f]"
            />
          </g>
        ))}
      </svg>
      <svg viewBox="0 0 200 14" preserveAspectRatio="none" className={`absolute inset-x-0 -bottom-px h-3 w-full ${green ? 'fill-brand-700' : 'fill-dune-500'}`}>
        <path d="M0 8C40-2 80 0 110 7s60 6 90-4V14H0Z" />
      </svg>
    </span>
  )
}
