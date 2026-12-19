import {
  ArrowRight,
  Award,
  Bug,
  Combine,
  Droplets,
  Egg,
  FlaskConical,
  Leaf,
  Palette,
  Shovel,
  Snowflake,
  Sparkles,
  Sun,
  ThermometerSun,
  Type,
  type LucideIcon,
} from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { Link } from 'react-router'
import { imageUrl } from '../../firebase/config'
import { PinButton } from '../../shared/PinButton'
import { useIsSeller } from '../auth/authStore'
import { categoryLabel, findArticle, type Article, type ArticleIcon } from './articles'
import { useArticleCovers } from './covers'
import { HOME_ARTICLES, usePinnedArticles, useTogglePinnedArticle } from './pins'

// Картки статей окремо від сторінки статті: головна показує їх, не завантажуючи важкі ілюстрації.

/** Кожна тема — свій значок і тепле тло, як у карток товарів. */
const COVERS: Record<ArticleIcon, { icon: LucideIcon; tint: string }> = {
  soil: { icon: Shovel, tint: 'bg-sand-300/70 text-sunset-700' },
  water: { icon: Droplets, tint: 'bg-brand-100 text-brand-600' },
  sun: { icon: Sun, tint: 'bg-sunset-100 text-sunset-600' },
  color: { icon: Palette, tint: 'bg-sunset-100 text-sunset-700' },
  leaf: { icon: Leaf, tint: 'bg-brand-100 text-brand-700' },
  winter: { icon: Snowflake, tint: 'bg-sand-200 text-brand-600' },
  pests: { icon: Bug, tint: 'bg-sunset-200/70 text-sunset-700' },
  forms: { icon: Sparkles, tint: 'bg-sunset-100 text-sunset-600' },
  names: { icon: Type, tint: 'bg-brand-100 text-brand-600' },
  breeders: { icon: Award, tint: 'bg-sand-300/70 text-sunset-700' },
  summer: { icon: ThermometerSun, tint: 'bg-sunset-100 text-sunset-700' },
  fertilizer: { icon: FlaskConical, tint: 'bg-brand-100 text-brand-700' },
  hybrids: { icon: Combine, tint: 'bg-sand-300/70 text-brand-700' },
  lithops: { icon: Egg, tint: 'bg-sand-300/70 text-sunset-700' },
}


/**
 * Обкладинка статті. Є фото-заставка (`cover`) — показуємо її, а при наведенні мишкою вона плавно зникає
 * і видно значок теми — лише на картках (список, головна); на сторінці самої статті (`big`) фото не міняється.
 * Немає фото — одразу значок.
 */
export function Cover({ icon, big, cover }: { icon: ArticleIcon; big?: boolean; cover?: string }) {
  const { icon: Icon, tint } = COVERS[icon]
  return (
    <div
      className={`group/cover relative flex items-center justify-center overflow-hidden rounded-2xl ${tint} aspect-[4/3]`}
    >
      <Icon size={big ? 64 : 44} strokeWidth={1.6} aria-hidden />
      {cover && (
        <img
          src={imageUrl(cover)}
          alt=""
          loading="lazy"
          className={`absolute inset-0 h-full w-full object-cover ${big ? '' : 'transition-opacity duration-500 group-hover/cover:opacity-0'}`}
        />
      )}
    </div>
  )
}


/** Продавцю на заставці статті — шпилька «закріпити на головній», як у рослин. Закріпити можна щонайбільше HOME_ARTICLES. */
export function ArticlePin({ article }: { article: Article }) {
  const { t } = useTranslation()
  const isSeller = useIsSeller()
  const { data: pinned } = usePinnedArticles()
  const toggle = useTogglePinnedArticle()
  if (!isSeller || !pinned) return null
  const on = pinned.includes(article.slug)
  const names = pinned.map((slug) => `«${findArticle(slug)?.title}»`).join(', ')
  return (
    <PinButton
      on={on}
      name={article.title}
      onToggle={() => toggle.mutate({ slug: article.slug, on: !on })}
      pending={toggle.isPending}
      full={pinned.length >= HOME_ARTICLES ? t('blog.pinsFull', { count: pinned.length, names }) : undefined}
      className="absolute top-2 right-2"
    />
  )
}

/** Картка статті — у списку блогу й на головній. */
export function ArticleCard({ article }: { article: Article }) {
  const { t } = useTranslation()
  const { data: covers } = useArticleCovers()
  return (
    <Link
      to={`/blog/${article.slug}`}
      className="group flex flex-col rounded-3xl border-2 border-sand-200 bg-sand-50 p-3 transition-[transform,border-color,box-shadow] duration-200 hover:-translate-y-1 hover:border-sand-300 hover:shadow-[0_12px_30px_-12px_rgba(43,33,24,0.25)]"
    >
      <div className="relative">
        <Cover icon={article.icon} cover={covers?.get(article.slug)} />
        <ArticlePin article={article} />
      </div>
      <div className="mx-1.5 mt-3 flex flex-1 flex-col">
        <p className="mb-1 text-xs font-bold tracking-wider text-sunset-600 uppercase">{categoryLabel(article.category)}</p>
        <h3 className="font-display text-lg leading-snug font-extrabold group-hover:text-brand-600">{article.title}</h3>
        <p className="mt-1.5 flex-1 text-sm leading-relaxed text-sand-700">{article.excerpt}</p>
        <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-bold text-brand-600">
          {t('blog.read')}
          <ArrowRight size={16} strokeWidth={2.4} className="transition-transform group-hover:translate-x-1" aria-hidden />
        </span>
      </div>
    </Link>
  )
}

export function ArticleGrid({ articles }: { articles: Article[] }) {
  return (
    <div className="grid gap-5 min-[480px]:grid-cols-2 lg:grid-cols-3">
      {articles.map((a) => (
        <ArticleCard key={a.slug} article={a} />
      ))}
    </div>
  )
}

