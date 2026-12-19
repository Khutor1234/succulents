import { QueryClientProvider } from '@tanstack/react-query'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { queryClient } from './app/queryClient'
import { restoreData } from './app/remember'
import { router } from './app/router'
import { loadAdmin } from './features/admin/preload'
import './i18n'
import './index.css'
import { initMonitoring } from './lib/monitoring'
import { trackVisit } from './lib/visits'

// Першим ділом — щоб Sentry зловив навіть помилки під час запуску сайту.
initMonitoring()

// Після публікації нової версії старих файлів сайту вже немає. Якщо відкрита сторінка
// не змогла довантажити частину сайту — один раз перезавантажуємо її, щоб отримати нову версію.
window.addEventListener('vite:preloadError', (e) => {
  try {
    if (sessionStorage.getItem('reloadedForUpdate')) return
    sessionStorage.setItem('reloadedForUpdate', '1')
  } catch {
    return
  }
  e.preventDefault()
  window.location.reload()
})
window.addEventListener('load', () => {
  try {
    setTimeout(() => sessionStorage.removeItem('reloadedForUpdate'), 10_000)
  } catch {
    /* немає доступу до сховища — нічого страшного */
  }
})

// Лічильник відвідувачів за день (адмінка → «Покупці»)
trackVisit()

// Показуємо одразу те, що було минулого разу, — а свіже довантажиться тихо
restoreData()

const root = createRoot(document.getElementById('root')!)
/**
 * Перше малювання — одразу справжня сторінка, а не спершу загальні обриси, потім сторінка (це й «стрибало», прохання власниці 20.12.2026):
 * чекаємо на код відкритої сторінки. Довше ніж півтори секунди не чекаємо — тоді вже показуємо обриси.
 */
const pageCode = Promise.all([
  router.state.initialized
    ? null
    : new Promise<void>((done) => {
        const stop = router.subscribe((s) => {
          if (!s.initialized) return
          stop()
          done()
        })
      }),
  window.location.pathname.startsWith('/admin/') ? loadAdmin().catch(() => null) : null,
])
void Promise.race([pageCode, new Promise((done) => setTimeout(done, 1500))]).then(() =>
  root.render(
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <RouterProvider router={router} />
      </QueryClientProvider>
    </StrictMode>,
  ),
)
