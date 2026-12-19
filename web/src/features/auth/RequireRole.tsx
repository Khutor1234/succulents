import type { ReactNode } from 'react'
import { Navigate } from 'react-router'
import { PageSkeleton } from '../../shared/PageSkeleton'
import { useAuth, useWho, type Role } from './authStore'

/** Сторінка лише для залогінених (кабінет). */
export function RequireSignIn({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const who = useWho()
  // Вхід ще перевіряється, але минулого разу людина була в акаунті — малюємо сторінку одразу, дані чекатимуть на вхід
  if (loading) return who === 'guest' ? <PageSkeleton /> : children
  if (!user) return <Navigate to="/login" replace />
  return children
}

/** Тільки для UX: справжній захист — у Security Rules і Cloud Functions. */
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const { user, role: current, loading } = useAuth()
  const who = useWho()

  if (loading) return who === role ? children : <PageSkeleton />
  if (!user) return <Navigate to="/login" replace />
  if (current !== role) return <Navigate to="/" replace />
  return children
}
