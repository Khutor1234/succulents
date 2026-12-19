import { lazy, Suspense } from 'react'
import { PageLoader } from '../../shared/desert'
import { RequireRole } from '../auth/RequireRole'

// Код адмінки — окремий файл, який вантажиться тільки продавцю.
const AdminApp = lazy(() => import('./AdminApp'))

export function AdminRoute() {
  return (
    <RequireRole role="seller">
      <Suspense fallback={<PageLoader />}>
        <AdminApp />
      </Suspense>
    </RequireRole>
  )
}
