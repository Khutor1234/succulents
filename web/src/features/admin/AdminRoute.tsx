import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { PageSkeleton } from '../../shared/PageSkeleton'
import { RequireRole } from '../auth/RequireRole'
import { AdminHome } from './AdminHome'
import { AdminLayout } from './AdminLayout'
import { loadAdmin } from './preload'

// Код розділів адмінки — окремий файл, який вантажиться тільки продавцю. Меню й огляд — маленькі, тож разом із сайтом:
// вони з'являються одразу, без лоадера (прохання власниці 19.12.2026).
const AdminApp = lazy(loadAdmin)

export function AdminRoute() {
  return (
    <RequireRole role="seller">
      <Routes>
        <Route element={<AdminLayout />}>
          <Route index element={<AdminHome />} />
          <Route
            path="*"
            element={
              <Suspense fallback={<PageSkeleton />}>
                <AdminApp />
              </Suspense>
            }
          />
        </Route>
      </Routes>
    </RequireRole>
  )
}
