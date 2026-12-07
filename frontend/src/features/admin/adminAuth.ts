import { createContext, useContext } from 'react'

export interface AdminUser {
  id: number
  displayName: string
  email: string
  role: 'super_admin' | 'staff'
  permissions: string[]
}

export type AuthStatus = 'loading' | 'authenticated' | 'unauthenticated' | 'error'

export interface AdminAuthContextValue {
  status: AuthStatus
  user: AdminUser | null
  error: string | null
  refresh: () => Promise<void>
  signIn: (email: string, password: string) => Promise<void>
  signOut: () => Promise<void>
}

export const AdminAuthContext = createContext<AdminAuthContextValue | null>(null)

export function useAdminAuth(): AdminAuthContextValue {
  const context = useContext(AdminAuthContext)

  if (context === null) {
    throw new Error('useAdminAuth must be used within AdminAuthProvider.')
  }

  return context
}
