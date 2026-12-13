import { ArrowUpRight, ShoppingBag, Truck, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { ICON } from '../shared/icon'
import { Logo } from './Logo'

const YEAR = new Date().getFullYear()
const INSTAGRAM = 'succulent__vibes'

/**
 * Пустеля над підвалом: сонце сідає за дальню дюну, на ближній ростуть рослини (ті самі лінії, що на головній).
 * Дюни розтягуються на всю ширину, а рослини — ні: стоять у відсотках від ширини й трохи «закопані» за ближню дюну.
 */
function Dunes() {
  const plant = 'absolute -translate-x-1/2 fill-brand-100 stroke-brand-600'
  const line = { strokeWidth: 3, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
  return (
    <div className="relative h-36 overflow-hidden" aria-hidden>
      <svg viewBox="0 0 80 80" className="absolute top-5 left-[78%] h-20 w-20 -translate-x-1/2 fill-sunset-200 stroke-sunset-500" strokeWidth="3">
        <circle cx="40" cy="40" r="37" />
      </svg>
      <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-25 w-full fill-sand-300">
        <path d="M0 62C260 92 520 78 800 44S1260 2 1440 34V100H0Z" />
      </svg>
      {/* Кактус */}
      <svg viewBox="0 0 70 100" {...line} className={`${plant} bottom-14 left-[25%] h-21`}>
        <path d="M27 100V14a8 8 0 0 1 16 0v42h5a5 5 0 0 0 5-5V36a6 6 0 0 1 12 0v17a15 15 0 0 1-15 15h-7v32Z" />
        <path d="M27 76h-7A15 15 0 0 1 5 61V48a6 6 0 0 1 12 0v11a5 5 0 0 0 5 5h5" />
        <path d="M35 20v10M35 42v10M35 66v10" fill="none" />
      </svg>
      {/* Алое */}
      <svg viewBox="0 0 80 50" {...line} className={`${plant} bottom-11 left-[calc(25%+68px)] sm:bottom-14 h-10`}>
        <path d="M36 50C22 42 10 30 4 16c16 4 28 16 34 34ZM44 50c14-8 26-20 32-34-16 4-28 16-34 34Z" />
        <path d="M36 50C26 36 22 20 24 6c12 10 18 26 18 44ZM44 50c10-14 14-30 12-44-12 10-18 26-18 44Z" />
        <path d="M40 50c-8-14-8-34 0-48 8 14 8 34 0 48Z" />
      </svg>
      {/* Круглий кактус із квіткою */}
      <svg viewBox="0 0 60 56" {...line} className={`${plant} bottom-10 left-[calc(25%-62px)] sm:bottom-13 h-11`}>
        <path d="M30 14c-4-3-6-7-5-12 3 0 4 1 5 3 1-2 2-3 5-3 1 5-1 9-5 12Z" className="fill-sunset-200 stroke-sunset-500" />
        <ellipse cx="30" cy="37" rx="26" ry="23" />
        <path d="M30 14v42M19 17c-6 12-6 28 0 39M41 17c6 12 6 28 0 39" fill="none" />
      </svg>
      <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-25 w-full fill-brand-700 dark:fill-sand-50">
        <path d="M0 70C240 20 480 20 720 60S1200 110 1440 50V100H0Z" />
      </svg>
    </div>
  )
}

/** Низ сайту: дюни, логотип, Instagram, умови замовлення. */
export function Footer() {
  const { t } = useTranslation()
  const link = 'inline-flex min-h-11 items-center font-bold text-sand-50 underline-offset-4 hover:underline dark:text-ink'
  return (
    <footer>
      <Dunes />
      <div className="relative -mt-px bg-brand-700 text-brand-100 dark:bg-sand-50 dark:text-sand-700">
        <div className="mx-auto max-w-6xl px-4 pt-4 pb-6">
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <Link to="/" className="self-start text-4xl text-sand-50 sm:text-5xl md:self-auto dark:text-ink">
              <Logo bg="fill-brand-700 dark:fill-sand-50" />
            </Link>
            <a
              href={`https://www.instagram.com/${INSTAGRAM}/`}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-4 rounded-3xl bg-sunset-600 p-3 pr-5 text-sand-50 transition-colors hover:bg-sunset-700"
            >
              <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-sand-50 text-sunset-600">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="h-7 w-7" aria-hidden>
                  <rect x="2" y="2" width="20" height="20" rx="5" />
                  <circle cx="12" cy="12" r="4" />
                  <circle cx="17.5" cy="6.5" r="0.5" fill="currentColor" />
                </svg>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-display text-lg leading-tight font-extrabold">{t('footer.instagram')}</span>
                <span className="block text-sm">@{INSTAGRAM}</span>
              </span>
              <ArrowUpRight size={22} strokeWidth={2.25} className="shrink-0 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden />
            </a>
          </div>
          <div className="mt-8 flex flex-col gap-x-8 gap-y-4 border-t border-brand-500 pt-5 text-sm lg:flex-row lg:items-center lg:justify-between dark:border-sand-300">
            <ul className="flex flex-col gap-x-6 gap-y-2.5 sm:flex-row sm:flex-wrap">
              <li className="flex items-center gap-2"><Truck {...ICON} />{t('footer.delivery')}</li>
              <li className="flex items-center gap-2"><ShoppingBag {...ICON} />{t('footer.minOrder')}</li>
              <li className="flex items-center gap-2"><Wallet {...ICON} />{t('footer.payment')}</li>
            </ul>
            <div className="flex items-center gap-x-6">
              <Link to="/c/plants" className={link}>{t('nav.catalog')}</Link>
              <Link to="/blog" className={link}>{t('blog.title')}</Link>
              <span className="ml-auto">© {YEAR}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
