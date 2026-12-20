import { httpsCallable } from 'firebase/functions'
import { functions } from '../../firebase/config'

/** Покупець у списку адмінки (functions/src/listCustomers.ts) */
export interface CustomerRow {
  uid: string
  email: string | null
  displayName: string | null
  provider: 'google' | 'password' | 'other'
  emailVerified: boolean
  isSeller: boolean
  createdAt: string | null
  lastSignInAt: string | null
  balance: number
  ordersCount: number
  spent: number
  fullName: string | null
  phone: string | null
}

export const listCustomers = httpsCallable<void, { customers: CustomerRow[] }>(functions, 'listCustomers')
