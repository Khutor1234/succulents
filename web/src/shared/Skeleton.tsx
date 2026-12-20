import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { Cactus } from './desert'

/*
 * Скелетони — сірі обриси того, що вантажиться, такого ж розміру, як справжні блоки: довантажилось — підмінили на місці,
 * нічого не стрибає (як у соцмережах, прохання власниці 19.12.2026). Розмітка й відступи тут ті самі, що у справжніх
 * карток і рядків, — змінили картку, змінити і її скелетон.
 */

/** Одна «кісточка» — розмір задають класи */
export function Bone({ className = '' }: { className?: string }) {
  return <span className={`bone block ${className}`} />
}

/** Рядок тексту: висота рядка — як у справжнього (text-*), смужка всередині трохи нижча */
export function Line({ className = 'w-full', text = 'text-base' }: { className?: string; text?: string }) {
  return (
    <span className={`flex items-center ${text}`}>
      <Bone className={`my-[0.2em] h-[0.8em] rounded-full ${className}`} />
      &#8203;
    </span>
  )
}

/** Обгортка: читалкам екрана — «Завантаження…» (усередині самих обрисів тексту немає) */
export function Skeleton({ children, className }: { children: ReactNode; className?: string }) {
  const { t } = useTranslation()
  return (
    <div role="status" aria-label={t('loading')} className={className}>
      {children}
    </div>
  )
}

const times = (n: number) => Array.from({ length: n }, (_, i) => i)
const CARD = 'rounded-3xl border-2 border-sand-200 bg-sand-50'

/** Місце під велике фото — з блідим кактусом посередині */
function PhotoBone({ className }: { className: string }) {
  return (
    <span className={`bone relative block ${className}`}>
      <Cactus className="absolute top-1/2 left-1/2 h-1/3 -translate-x-1/2 -translate-y-1/2 opacity-20" />
    </span>
  )
}

/** Гра «Теплиця» (features/game/Play.tsx): одне полотно на всю висоту екрана */
export function GameSkeleton() {
  return (
    <Skeleton>
      <Bone className="-mx-4 -mt-6 h-[calc(100svh-var(--header-h,4.5rem)-3.9rem-env(safe-area-inset-bottom))] min-h-100 rounded-none! md:mx-0 md:mt-0 md:h-[calc(100svh-var(--header-h,4.5rem)-3rem)] md:rounded-3xl!" />
    </Skeleton>
  )
}

/** Картка рослини (ProductCard); `seller` — з рядом «Кількість на складі» й кнопками продавця */
function CardBone({ seller }: { seller: boolean }) {
  return (
    <div className={`flex flex-1 flex-col p-3 ${CARD}`}>
      <PhotoBone className="aspect-square w-full rounded-2xl" />
      <div className="mt-1 flex h-6 items-center justify-center">
        <Bone className="h-1.5 w-4 rounded-full" />
      </div>
      <div className="mx-1.5 mt-2.5 flex flex-1 justify-between gap-3">
        <div className="min-w-0 flex-1 leading-snug">
          <Line className="w-4/5" text="" />
          <Line className="w-1/2" text="" />
        </div>
        <Line className="w-16" text="text-lg leading-snug" />
      </div>
      {seller ? (
        <>
          <div className="mx-1.5 mt-2 flex h-10 items-center justify-between gap-2">
            <Line className="w-32" text="text-sm" />
            <Bone className="h-10 w-28 rounded-xl" />
          </div>
          <div className="mt-2.5 grid auto-cols-fr grid-flow-col gap-1">
            {times(10).map((i) => (
              <Bone key={i} className="mx-auto aspect-square w-full max-w-11 rounded-[30%]" />
            ))}
          </div>
        </>
      ) : (
        <Bone className="mt-2.5 h-12 rounded-xl" />
      )}
    </div>
  )
}

/** Сітка карток рослин (ProductGrid) */
export function CardsSkeleton({ seller = false, count = 9 }: { seller?: boolean; count?: number }) {
  return (
    <Skeleton className="grid grid-cols-1 gap-5 min-[480px]:grid-cols-2 lg:grid-cols-3">
      {times(count).map((i) => (
        <div key={i} className="flex flex-col">
          <CardBone seller={seller} />
        </div>
      ))}
    </Skeleton>
  )
}

/** Колекція рослин і список колекцій (PlantGrid, CollectionsPage): фото й назва під ним */
export function CollectionSkeleton({ count = 8 }: { count?: number }) {
  return (
    <Skeleton className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4">
      {times(count).map((i) => (
        <div key={i} className={`overflow-hidden ${CARD}`}>
          <PhotoBone className="aspect-square w-full" />
          <div className="px-3 py-2.5 sm:px-4">
            <Line className={['w-4/5', 'w-3/5'][i % 2]} text="text-sm leading-snug sm:text-base" />
          </div>
        </div>
      ))}
    </Skeleton>
  )
}

/** Картки колекцій людей (CollectionCard) */
export function CollectionsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <Skeleton className="grid gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
      {times(count).map((i) => (
        <div key={i} className={`overflow-hidden ${CARD}`}>
          <PhotoBone className="aspect-3/2 w-full" />
          <div className="flex gap-3 px-4 pb-4">
            <Bone className="relative -mt-5 h-16 w-16 rounded-full border-4 border-sand-50" />
            <div className="flex-1 pt-2.5">
              <Line className="w-1/2" text="text-xl leading-tight" />
              <Line className="w-1/3" text="text-sm" />
            </div>
          </div>
        </div>
      ))}
    </Skeleton>
  )
}

/** Один ряд карток, що гортається (ProductCarousel) */
export function CarouselSkeleton() {
  return (
    <Skeleton className="-mx-4 flex gap-5 overflow-hidden px-4 pb-2">
      {times(3).map((i) => (
        <div key={i} className="flex w-[85%] shrink-0 flex-col min-[480px]:w-[calc((100%-1.25rem)/2)] lg:w-[calc((100%-2.5rem)/3)]">
          <CardBone seller={false} />
        </div>
      ))}
    </Skeleton>
  )
}

/** Сторінка рослини під кнопкою «Назад» */
export function ProductSkeleton({ seller }: { seller: boolean }) {
  return (
    <Skeleton className="mt-5 grid gap-8 md:grid-cols-2">
      <div className="pb-[22px]">
        <PhotoBone className="aspect-square w-full rounded-[32px]" />
      </div>
      <div>
        <Bone className="h-8 w-28 rounded-full" />
        <div className="mt-4 font-display leading-tight">
          <Line className="w-5/6" text="text-4xl sm:text-5xl" />
        </div>
        {seller && (
          <div className="mt-2 max-w-md">
            <div className="flex h-10 items-center justify-between">
              <Line className="w-32" text="text-sm" />
              <Bone className="h-10 w-28 rounded-xl" />
            </div>
            <div className="mt-2.5 grid auto-cols-fr grid-flow-col gap-1">
              {times(10).map((i) => (
                <Bone key={i} className="mx-auto aspect-square w-full max-w-11 rounded-[30%]" />
              ))}
            </div>
          </div>
        )}
        <div className="mt-3">
          <Line className="w-32" text="text-3xl" />
        </div>
        <Line className="mt-1 w-40" text="text-sm" />
        <Bone className="mt-6 h-14 w-full max-w-xs rounded-xl" />
        <Bone className="mt-6 h-40 rounded-3xl" />
      </div>
    </Skeleton>
  )
}

/** Картки статей (ArticleGrid) */
export function ArticlesSkeleton({ count = 3 }: { count?: number }) {
  return (
    <Skeleton className="grid w-full gap-5 min-[480px]:grid-cols-2 lg:grid-cols-3">
      {times(count).map((i) => (
        <div key={i} className={`flex flex-col p-3 ${CARD}`}>
          <PhotoBone className="aspect-[4/3] w-full rounded-2xl" />
          <div className="mx-1.5 mt-3">
            <Line className="w-24" text="mb-1 text-xs" />
            <Line className="w-11/12" text="text-lg leading-snug" />
            <div className="mt-1.5">
              <Line text="text-sm leading-relaxed" />
              <Line text="text-sm leading-relaxed" />
              <Line className="w-2/3" text="text-sm leading-relaxed" />
            </div>
            <Line className="w-20" text="mt-3 text-sm" />
          </div>
        </div>
      ))}
    </Skeleton>
  )
}

/** Замовлення: покупцю («Мої замовлення») чи продавцю (згорнутий рядок в адмінці) */
export function OrdersSkeleton({ admin = false, count = 5, heights = [] }: { admin?: boolean; count?: number; heights?: number[] }) {
  return (
    <Skeleton className="space-y-3">
      {times(count).map((i) => (
        <div key={i} style={{ height: heights[i] }} className={`${CARD} ${admin ? 'relative overflow-hidden py-4 pr-4 pl-6' : 'p-5'}`}>
          {admin && <Bone className="absolute inset-y-0 left-0 w-1.5 !rounded-none" />}
          <div className="flex flex-wrap items-center gap-2">
            <Line className="w-24" text="text-xl" />
            <Bone className="h-6 w-24 rounded-full" />
            {admin && <Bone className="h-6 w-28 rounded-full" />}
            <span className="ml-auto">
              <Line className="w-20" text="text-xl" />
            </span>
          </div>
          {admin && (
            <div className="mt-2 space-y-0.5">
              <Line className="w-48" text="text-sm" />
              <Line className="w-32" text="text-sm" />
            </div>
          )}
          {admin ? (
            <div className="mt-3 flex items-center gap-3">
              <Bone className="h-11 w-11 shrink-0 rounded-2xl" />
              <Line className="w-24" text="text-sm" />
            </div>
          ) : (
            <div className="mt-3 divide-y-2 divide-sand-200">
              {times(heights[i] ? Math.max(1, Math.floor((heights[i] - 90) / 90)) : 2).map((k) => (
                <div key={k} className="flex items-center gap-3 py-3">
                  <Bone className="h-16 w-16 shrink-0 rounded-2xl" />
                  <div className="min-w-0 flex-1">
                    <Line className={['w-1/2', 'w-2/5'][k % 2]} />
                    <Line className="w-24" text="text-sm" />
                  </div>
                  <Line className="w-16" />
                </div>
              ))}
            </div>
          )}
        </div>
      ))}
    </Skeleton>
  )
}

/** Список товарів в адмінці («Товари», «Списки») */
export function ProductRowsSkeleton({ count = 12 }: { count?: number }) {
  return (
    <Skeleton>
      <Line className="w-24" text="mb-4 text-sm" />
      <div className="divide-y-2 divide-sand-200 rounded-2xl border-2 border-sand-200 bg-sand-50">
        {times(count).map((i) => (
          <div key={i} className="flex flex-wrap items-center gap-x-3 gap-y-2 px-2.5 py-2 sm:flex-nowrap sm:py-1.5">
            <div className="flex min-w-0 flex-1 basis-full items-center gap-2.5 sm:basis-96">
              <Bone className="h-20 w-20 shrink-0 rounded-xl sm:h-14 sm:w-14 sm:rounded-lg" />
              <div className="flex min-w-0 flex-1 flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-3">
                <span className="sm:flex-1">
                  <Line className={['w-3/5', 'w-2/5', 'w-1/2'][i % 3]} />
                </span>
                <span className="flex gap-2">
                  <Bone className="h-9 w-24 rounded-xl" />
                  <Bone className="h-9 w-24 rounded-xl" />
                </span>
              </div>
            </div>
            <div className="grid w-full grid-cols-10 gap-1 sm:flex sm:w-auto">
              {times(10).map((k) => (
                <Bone key={k} className="aspect-square w-full max-w-11 justify-self-center rounded-[30%] sm:h-9 sm:w-9" />
              ))}
            </div>
          </div>
        ))}
      </div>
    </Skeleton>
  )
}

/**
 * Звичайні рядки: кружечок чи фото зліва, два рядки тексту. `boxed` — кожен окремою карткою (покупці, відгуки, чати),
 * інакше — один під одним із лініями (історія бонусів, видалені).
 */
export function RowsSkeleton({ count = 4, boxed = false, avatar = true, className = '' }: { count?: number; boxed?: boolean; avatar?: boolean; className?: string }) {
  return (
    <Skeleton className={`${boxed ? 'space-y-3' : 'divide-y-2 divide-sand-200'} ${className}`}>
      {times(count).map((i) => (
        <div key={i} className={`flex items-center gap-3 ${boxed ? `p-4 ${CARD}` : 'py-3'}`}>
          {avatar && <Bone className="h-10 w-10 shrink-0 rounded-full" />}
          <div className="min-w-0 flex-1">
            <Line className={['w-3/5', 'w-2/5', 'w-1/2'][i % 3]} />
            <Line className="w-1/3" text="text-sm" />
          </div>
          <Line className="w-16" text="text-lg" />
        </div>
      ))}
    </Skeleton>
  )
}

/** Картки покупців в адмінці: ім'я, пошта, дати й три цифри */
export function CustomersSkeleton() {
  return (
    <Skeleton className="space-y-3">
      {times(6).map((i) => (
        <div key={i} className={`grid min-h-[202px] gap-3 p-4 sm:min-h-[134px] sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center ${CARD}`}>
          <div>
            <Line className="w-40" />
            <Line className="w-52" text="text-sm" />
            <Line className="w-60" text="mt-2 text-sm" />
          </div>
          <div className="grid grid-cols-3 gap-2 sm:min-w-80">
            {times(3).map((k) => (
              <Bone key={k} className="h-14 rounded-2xl" />
            ))}
          </div>
        </div>
      ))}
    </Skeleton>
  )
}

/** Плитки з цифрами */
export function TilesSkeleton({ count = 4, className = 'grid-cols-2 gap-3 lg:grid-cols-4', tile = '' }: { count?: number; className?: string; tile?: string }) {
  return (
    <Skeleton className={`grid ${className}`}>
      {times(count).map((i) => (
        <div key={i} className={`p-4 ${CARD} ${tile}`}>
          <Line className="w-2/3" text="text-sm" />
          <Line className="w-1/2" text="mt-1 text-xl sm:text-3xl" />
          <Line className="w-3/4" text="mt-0.5 text-xs" />
        </div>
      ))}
    </Skeleton>
  )
}

/** Кабінет покупця: дві плитки, рівень із бонусами, нижче рядки */
export function AccountSkeleton() {
  return (
    <Skeleton className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Bone className="h-21 rounded-[28px]" />
        <Bone className="h-21 rounded-[28px]" />
        <Bone className="h-21 rounded-[28px]" />
        <Bone className="h-21 rounded-[28px]" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <Bone className="h-60 rounded-[28px]" />
        <Bone className="h-60 rounded-[28px]" />
      </div>
      <Bone className="h-40 rounded-[28px]" />
      <Bone className="h-21 rounded-[28px]" />
      <Bone className="h-21 rounded-[28px]" />
    </Skeleton>
  )
}

/** Три цифри над покупцями й відвідувачами (Stat у CustomersPage) — без дрібного рядка під числом */
export function StatsSkeleton({ className = '' }: { className?: string }) {
  return (
    <Skeleton className={`grid grid-cols-3 gap-2 sm:gap-3 ${className}`}>
      {times(3).map((i) => (
        <div key={i} className="rounded-2xl border-2 border-sand-200 bg-sand-50 p-3 sm:p-4">
          <Line className="w-2/3" text="text-xs leading-tight sm:text-sm" />
          <Line className="w-1/2" text="mt-1 font-display text-xl sm:text-3xl" />
        </div>
      ))}
    </Skeleton>
  )
}

/** Відвідування: цифри, пояснення, графік */
export function VisitsSkeleton() {
  return (
    <div>
      <StatsSkeleton />
      <Line className="w-72" text="mt-2 text-sm" />
      <Bone className="mt-3 h-[270px] rounded-2xl" />
    </div>
  )
}

/** Заголовок блоку аналітики (Card в analyticsUi) */
function ChartCard({ children }: { children: ReactNode }) {
  return (
    <div className={`p-4 sm:p-5 ${CARD}`}>
      <Line className="w-48" text="mb-4 font-display text-lg" />
      {children}
    </div>
  )
}
/** Рядки «назва — число» зі смужкою (RankList) */
function RankBones({ rows }: { rows: number }) {
  return (
    <div className="space-y-2.5">
      {times(rows).map((i) => (
        <div key={i}>
          <Line className={['w-1/2', 'w-2/3', 'w-2/5'][i % 3]} text="text-sm" />
          <Bone className="mt-1 h-2 rounded-full" />
        </div>
      ))}
    </div>
  )
}

/** Аналітика продажів: цифри, графік, найпопулярніші товари, роди й міста */
export function LevelAnalyticsSkeleton({ rows }: { rows: number }) {
  return (
    <div className="space-y-6">
      <TilesSkeleton count={5} className="grid-cols-2 gap-3 lg:grid-cols-5 max-lg:[&>*:first-child]:col-span-2" />
      <Skeleton>
        <ChartCard>
          <div className="space-y-3">
            {times(rows).map((i) => (
              <div key={i} className="flex items-center gap-3">
                <Bone className="h-10 w-10 shrink-0 rounded-full" />
                <Bone className="h-10 flex-1 rounded-xl max-sm:h-21" />
              </div>
            ))}
          </div>
        </ChartCard>
      </Skeleton>
      {/* Прогноз вигоди (BenefitForecast): з одного замовлення і шлях до рівнів */}
      {[5, 3].map((n) => (
        <Skeleton key={n}>
          <ChartCard>
            <div className="space-y-6">
              {times(n).map((i) => (
                <div key={i} className="flex items-center gap-3 max-lg:items-start">
                  <Bone className="h-10 w-10 shrink-0 rounded-full" />
                  <Bone className="h-32 flex-1 rounded-xl sm:h-22 lg:h-10" />
                </div>
              ))}
            </div>
          </ChartCard>
        </Skeleton>
      ))}
    </div>
  )
}

export function AnalyticsSkeleton() {
  return (
    <div className="space-y-6">
      <TilesSkeleton />
      <Skeleton className="space-y-6">
        <ChartCard>
          <Line className="w-72 max-w-full" text="mb-3 min-h-10 text-sm leading-5 sm:min-h-5" />
          <div className="flex h-44 items-end gap-2 border-b-2 border-sand-200">
            {[35, 60, 45, 80, 55, 70, 40, 90, 65, 50, 75, 60].map((h, i) => (
              <span key={i} className="flex-1" style={{ height: `${h}%` }}>
                <Bone className="h-full rounded-t-lg" />
              </span>
            ))}
          </div>
          <Line className="w-full" text="mt-1 text-[11px]" />
        </ChartCard>
        <div className="grid gap-6 lg:grid-cols-2">
          <ChartCard>
            <div className="space-y-3">
              {times(8).map((i) => (
                <div key={i} className="flex items-center gap-3">
                  <Bone className="ml-8 h-10 w-10 shrink-0 rounded-xl" />
                  <div className="min-w-0 flex-1">
                    <Line className={['w-1/2', 'w-2/3', 'w-2/5'][i % 3]} text="text-sm" />
                    <Bone className="mt-1 h-2 rounded-full" />
                  </div>
                  <Bone className="h-8 w-14 rounded-lg" />
                </div>
              ))}
            </div>
          </ChartCard>
          <div className="space-y-6">
            <ChartCard>
              <RankBones rows={6} />
            </ChartCard>
            <ChartCard>
              <RankBones rows={5} />
            </ChartCard>
          </div>
        </div>
      </Skeleton>
    </div>
  )
}

/** Аналітика рослин: п'ять цифр і рейтинги */
export function PlantStatsSkeleton() {
  return (
    <div className="space-y-6">
      <TilesSkeleton count={5} className="grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5 [&>*:last-child]:col-span-2 sm:[&>*:last-child]:col-span-1" tile="xl:min-h-[130px]" />
      <Skeleton className="grid gap-6 lg:grid-cols-2">
        <ChartCard>
          <RankBones rows={4} />
        </ChartCard>
        <ChartCard>
          <RankBones rows={4} />
        </ChartCard>
      </Skeleton>
    </div>
  )
}

/** «Чати»: ліворуч розмови, праворуч місце для вибраної */
export function ChatsSkeleton() {
  return (
    <Skeleton className="md:grid md:h-[calc(100dvh-19rem)] md:min-h-[28rem] md:grid-cols-[20rem_minmax(0,1fr)] md:gap-4">
      <div className="space-y-2 overflow-hidden md:pr-1">
        {times(5).map((i) => (
          <div key={i} className="flex items-center gap-3 rounded-2xl border-2 border-sand-200 bg-sand-50 p-3">
            <Bone className="h-11 w-11 shrink-0 rounded-full" />
            <div className="min-w-0 flex-1">
              <Line className={['w-3/5', 'w-2/5', 'w-1/2'][i % 3]} />
              <Line className="w-4/5" text="mt-0.5 text-sm" />
            </div>
          </div>
        ))}
      </div>
      <div className="hidden rounded-3xl border-2 border-dashed border-sand-300 md:block" />
    </Skeleton>
  )
}

/** Список «Виправлень» під поясненням: кнопки правил, рядок і картки рослин */
export function FixesSkeleton() {
  return (
    <Skeleton className="space-y-4">
      <div className="flex flex-wrap gap-1.5">
        {['w-20', 'w-36', 'w-40', 'w-44', 'w-40', 'w-32', 'w-48'].map((w, i) => (
          <Bone key={i} className={`h-[30px] rounded-full ${w}`} />
        ))}
      </div>
      <Line className="w-40" />
      <div className="space-y-3">
        {times(4).map((i) => (
          <div key={i} className="rounded-2xl border-2 border-sand-200 bg-sand-50 p-3">
            <div className="flex items-center gap-3">
              <Bone className="h-12 w-12 shrink-0 rounded-xl" />
              <Line className="w-48" />
            </div>
            <Bone className="mt-2 h-24 rounded-xl" />
          </div>
        ))}
      </div>
    </Skeleton>
  )
}

/** Картки «дитина = батько × батько» («Родоводи») та інші великі плашки */
export function BoxesSkeleton({ count = 6 }: { count?: number }) {
  return (
    <Skeleton className="grid gap-3 lg:grid-cols-2">
      {times(count).map((i) => (
        <div key={i} className={`flex items-center gap-4 p-3 lg:min-h-[217px] ${CARD}`}>
          <PhotoBone className="aspect-square w-28 shrink-0 rounded-2xl" />
          <div className="min-w-0 flex-1 space-y-2">
            <Line className="w-3/5" />
            <Line className="w-2/5" text="text-sm" />
            <Line className="w-1/2" text="text-sm" />
          </div>
        </div>
      ))}
    </Skeleton>
  )
}

/** Форма: поля одне під одним у картках */
export function FormSkeleton({ sections = 2, photo = false }: { sections?: number; photo?: boolean }) {
  return (
    <Skeleton className={photo ? 'grid gap-4 lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]' : ''}>
      <div className="space-y-4">
        {times(sections).map((i) => (
          <div key={i} className={`space-y-4 p-5 ${CARD}`}>
            <Line className="w-32" text="text-xl" />
            <div className="grid gap-4 sm:grid-cols-2">
              {times(4).map((k) => (
                <div key={k}>
                  <Line className="w-24" text="mb-1.5 text-sm" />
                  <Bone className="h-12 rounded-xl" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
      {photo && <PhotoBone className="aspect-square w-full rounded-3xl" />}
    </Skeleton>
  )
}

/** Текст абзацами (стаття) */
export function TextSkeleton({ lines = 8 }: { lines?: number }) {
  return (
    <Skeleton className="space-y-2">
      {times(lines).map((i) => (
        <Line key={i} className={['w-full', 'w-11/12', 'w-full', 'w-3/5'][i % 4]} />
      ))}
    </Skeleton>
  )
}

/** Повідомлення чату: ліворуч — покупець, праворуч — магазин */
export function MessagesSkeleton() {
  return (
    <Skeleton className="space-y-3">
      {['w-2/3', 'w-1/2 ml-auto', 'w-3/5', 'w-2/5 ml-auto'].map((c) => (
        <Bone key={c} className={`h-14 rounded-2xl ${c}`} />
      ))}
    </Skeleton>
  )
}

/** Заголовок сторінки (PageTitle) */
export function TitleSkeleton() {
  return (
    <Skeleton className="mb-6 font-display">
      <Line className="w-56" text="text-4xl" />
    </Skeleton>
  )
}

/** Вкладки розділу (TabBar) чи плашки-фільтри */
export function TabsSkeleton() {
  return (
    <Skeleton className="mb-5">
      <Bone className="h-12 w-full rounded-2xl sm:w-96" />
    </Skeleton>
  )
}
