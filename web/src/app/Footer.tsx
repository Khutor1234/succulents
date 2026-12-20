import { ArrowUpRight, ShoppingBag, Truck, Wallet } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { useIsSeller } from '../features/auth/authStore'
import { Aloe, BloomingBarrel, BloomingCactus, Palm, SunMoon } from '../shared/desert'
import { useShopTexts } from '../features/cart/promo'
import { ICON } from '../shared/icon'
import { Logo } from './Logo'

const YEAR = new Date().getFullYear()
const INSTAGRAM = 'succulent__vibes'

/**
 * Пустеля над підвалом: сонце сідає за дальню дюну (у темній темі — місяць і кілька зірок) з пальмами, на ближній ростуть кактуси й алое.
 * Дюни розтягуються на всю ширину, а рослини — ні: хитаються на вітрі, на кактусах інколи розцвітають квітки; стоять у відсотках від ширини й трохи «закопані» за дюну.
 */
function Dunes() {
  const plant = 'absolute -translate-x-1/2'
  return (
    <div className="relative h-44 overflow-hidden" aria-hidden>
      <SunMoon className="absolute top-11 left-[80%] h-20 w-20 -translate-x-1/2 dark:top-3 dark:left-[90%] dark:h-11 dark:w-11" />
      {['top-8 left-[12%]', 'top-3 left-[40%]', 'top-14 left-[52%]', 'top-5 left-[66%]'].map((at, i) => (
        <span key={at} className={`absolute hidden h-1 w-1 animate-twinkle rounded-full bg-ink dark:block ${at}`} style={{ animationDelay: `${i * -0.8}s` }} />
      ))}
      <Palm className={`${plant} bottom-17 left-[72%] h-24 animate-wind`} />
      <Palm className={`${plant} bottom-15 left-[calc(72%-46px)] h-16 animate-wind`} delay="-0.4s" />
      <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="absolute inset-x-0 bottom-0 h-25 w-full fill-sand-300">
        <path d="M0 62C260 92 520 78 800 44S1260 2 1440 34V100H0Z" />
      </svg>
      <BloomingCactus className={`overflow-visible ${plant} bottom-14 left-[25%] h-21 animate-wind`} delay="-0.6s" />
      <Aloe className={`${plant} bottom-11 left-[calc(25%+68px)] h-10 animate-wind sm:bottom-14`} delay="-1s" />
      <BloomingBarrel className={`overflow-visible ${plant} bottom-10 left-[calc(25%-62px)] h-11 sm:bottom-13`} />
      <svg viewBox="0 0 1440 100" preserveAspectRatio="none" className="absolute inset-x-0 -bottom-px h-25 w-full fill-brand-700 dark:fill-sand-50">
        <path d="M0 70C240 20 480 20 720 60S1200 110 1440 50V100H0Z" />
      </svg>
    </div>
  )
}

/** Низ сайту: дюни, логотип, Instagram, умови замовлення. */
export function Footer() {
  const { t } = useTranslation()
  const { footerMin } = useShopTexts()
  // Гра поки лише для продавця
  const seller = useIsSeller()
  const link = 'inline-flex min-h-11 min-w-11 items-center font-bold text-sand-50 underline-offset-4 hover:underline dark:text-ink'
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
              {footerMin && <li className="flex items-center gap-2"><ShoppingBag {...ICON} />{footerMin}</li>}
              <li className="flex items-center gap-2"><Wallet {...ICON} />{t('footer.payment')}</li>
            </ul>
            <div className="flex flex-wrap items-center gap-x-5">
              <Link to="/c/plants" className={link}>{t('nav.catalog')}</Link>
              <Link to="/blog" className={link}>{t('blog.title')}</Link>
              <Link to="/collections" className={link}>{t('collection.all')}</Link>
              {seller && <Link to="/game" className={link}>{t('game.short')}</Link>}
              <span className="ml-auto">© {YEAR}</span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  )
}
