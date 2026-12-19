import { lazy, Suspense } from 'react'
import { Route, Routes } from 'react-router'
import { PageSkeleton } from '../../shared/PageSkeleton'
import { RequireRole } from '../auth/RequireRole'
import { AdminHome } from './AdminHome'
import { AdminLayout } from './AdminLayout'
import { admin, loadAdmin } from './preload'

// Код розділів адмінки — окремий файл, який вантажиться тільки продавцю. Меню й огляд — маленькі, тож разом із сайтом:
// вони з'являються одразу, без лоадера (прохання власниці 19.12.2026).
const LazyAdmin = lazy(loadAdmin)
function AdminPages() {
  // Уже завантажений код — без Suspense: він і тоді на мить показав би обриси
  const App = admin.App ?? LazyAdmin
  return <App />
}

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
                <AdminPages />
              </Suspense>
            }
          />
        </Route>
      </Routes>
    </RequireRole>
  )
}
