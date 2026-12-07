import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import {
  AdminAuthContext,
  type AdminUser,
  type AuthStatus,
} from './adminAuth'
import {
  adminRequest,
  setAdminCsrfToken,
} from '../../services/adminApi'

interface SessionResponse {
  authenticated: boolean
  user: AdminUser | null
  csrfToken: string
}

interface LoginResponse {
  success: boolean
  user: AdminUser
  csrfToken: string
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<AdminUser | null>(null)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    setStatus('loading')
    setError(null)

    try {
      const session = await adminRequest<SessionResponse>(
        '/admin/auth.php?action=session',
      )
      setAdminCsrfToken(session.csrfToken)
      setUser(session.user)
      setStatus(session.authenticated ? 'authenticated' : 'unauthenticated')
    } catch (requestError) {
      setUser(null)
      setStatus('error')
      setError(
        requestError instanceof Error
          ? requestError.message
          : 'Could not verify the admin session.',
      )
    }
  }, [])

  useEffect(() => {
    let active = true

    adminRequest<SessionResponse>('/admin/auth.php?action=session')
      .then((session) => {
        if (!active) return
        setAdminCsrfToken(session.csrfToken)
        setUser(session.user)
        setStatus(session.authenticated ? 'authenticated' : 'unauthenticated')
      })
      .catch((requestError: unknown) => {
        if (!active) return
        setUser(null)
        setStatus('error')
        setError(
          requestError instanceof Error
            ? requestError.message
            : 'Could not verify the admin session.',
        )
      })

    return () => {
      active = false
    }
  }, [])

  const signIn = useCallback(
    async (email: string, password: string) => {
      if (status === 'loading') {
        throw new Error('Wait for the admin session check to finish.')
      }

      if (status === 'error') {
        await refresh()
      }

      setError(null)
      const result = await adminRequest<LoginResponse>('/admin/auth.php', {
        method: 'POST',
        body: JSON.stringify({ action: 'login', email, password }),
      })
      setAdminCsrfToken(result.csrfToken)
      setUser(result.user)
      setStatus('authenticated')
    },
    [refresh, status],
  )

  const signOut = useCallback(async () => {
    await adminRequest<{ success: boolean }>('/admin/auth.php', {
      method: 'POST',
      body: JSON.stringify({ action: 'logout' }),
    })
    setAdminCsrfToken('')
    setUser(null)
    setStatus('unauthenticated')
  }, [])

  const value = useMemo(
    () => ({ status, user, error, refresh, signIn, signOut }),
    [status, user, error, refresh, signIn, signOut],
  )

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
    </AdminAuthContext.Provider>
  )
}
