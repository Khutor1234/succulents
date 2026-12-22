import { useLocation } from 'react-router'
import { useIsSeller } from '../features/auth/authStore'
import { AccountSkeleton, AnalyticsSkeleton, ArticlesSkeleton, CardsSkeleton, Bone, CollectionSkeleton, CollectionsSkeleton, FormSkeleton, GameSkeleton, OrdersSkeleton, ProductRowsSkeleton, RowsSkeleton, TabsSkeleton, TextSkeleton, TitleSkeleton } from './Skeleton'

/** Обриси цілої сторінки — на мить, поки вантажиться її код чи перевіряється вхід. Які саме — за адресою. */
export function PageSkeleton() {
  const { pathname } = useLocation()
  const seller = useIsSeller()
  return <div className="min-h-svh">{skeletonFor(pathname, seller)}</div>
}

function skeletonFor(path: string, seller: boolean) {
  if (path.startsWith('/admin/products/')) return <FormSkeleton photo sections={3} />
  if (path.startsWith('/admin')) {
    return (
      <>
        <TabsSkeleton />
        {path === '/admin/orders' ? (
          <OrdersSkeleton admin />
        ) : path === '/admin/products' ? (
          <ProductRowsSkeleton />
        ) : path === '/admin/analytics' ? (
          <AnalyticsSkeleton />
        ) : (
          <RowsSkeleton boxed count={6} />
        )}
      </>
    )
  }
  if (path === '/game') return <GameSkeleton />
  if (path.startsWith('/blog/')) return <TextSkeleton lines={16} />
  if (path.startsWith('/collections') || path === '/account/collection') {
    const list = path === '/collections'
    // «Моя колекція» — як чужа: «Мій кабінет», шапка-профіль, рослини
    return (
      <div className="space-y-6">
        {!list && <Bone className="h-11 w-44 rounded-full" />}
        <Bone className="h-44 w-full rounded-[32px]" />
        {list ? <CollectionsSkeleton /> : <CollectionSkeleton />}
      </div>
    )
  }
  return (
    <>
      <TitleSkeleton />
      {path === '/blog' ? (
        <ArticlesSkeleton count={6} />
      ) : path === '/search' || path === '/account/favorites' ? (
        <CardsSkeleton seller={seller} />
      ) : path === '/account/collection' ? (
        <CollectionSkeleton />
      ) : path === '/account/orders' ? (
        <OrdersSkeleton />
      ) : path === '/account' ? (
        <AccountSkeleton />
      ) : path === '/account/bonuses' ? (
        <RowsSkeleton boxed count={5} />
      ) : (
        <FormSkeleton />
      )}
    </>
  )
}
