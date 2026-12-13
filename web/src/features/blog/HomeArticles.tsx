import { ArticleGrid } from './ArticleCards'
import { homeArticles, usePinnedArticles } from './pins'

/** Три статті на головній: закріплені шпилькою, решта — найсвіжіші. Окремий модуль — тексти статей вантажаться вже після основного вмісту сторінки. */
export default function HomeArticles() {
  const { data, isLoading } = usePinnedArticles()
  // Чекаємо на закріплені, щоб картки не мінялись на очах
  if (isLoading) return null
  return <ArticleGrid articles={homeArticles(data ?? [])} />
}
