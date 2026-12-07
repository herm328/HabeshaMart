import { useState } from 'react'
import type { ReactNode } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'
import { useAdminAuth } from './adminAuth'

function AdminRoute({
  children,
  permission,
  superAdminOnly = false,
}: {
  children: ReactNode
  permission?: string
  superAdminOnly?: boolean
}) {
  const { status, user, error, refresh, signOut } = useAdminAuth()
  const location = useLocation()
  const [signOutError, setSignOutError] = useState('')

  if (status === 'loading') {
    return (
      <main className="grid min-h-screen place-items-center bg-brand-ivory p-6 text-brand-navy">
        <p role="status">Verifying admin access…</p>
      </main>
    )
  }

  if (status === 'error') {
    return (
      <main className="grid min-h-screen place-items-center bg-brand-ivory p-6 text-brand-navy">
        <section className="max-w-lg rounded-2xl bg-white p-8 shadow">
          <h1 className="text-xl font-bold">Admin access could not be verified</h1>
          <p role="alert" className="mt-3 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => void refresh()}
            className="mt-5 rounded-lg bg-brand-navy px-4 py-2 font-semibold text-white"
          >
            Retry
          </button>
        </section>
      </main>
    )
  }

  if (!user) {
    return (
      <Navigate
        to="/owner-console"
        replace
        state={{ from: location.pathname }}
      />
    )
  }

  const authorized =
    user.role === 'super_admin' ||
    (!superAdminOnly &&
      (permission === undefined || user.permissions.includes(permission)))

  if (!authorized) {
    return (
      <main className="grid min-h-screen place-items-center bg-brand-ivory p-6 text-brand-navy">
        <section className="max-w-lg rounded-2xl bg-white p-8 text-center shadow">
          <h1 className="text-xl font-bold">Access denied</h1>
          <p className="mt-3 text-sm text-slate-600">
            Your admin account does not have permission to view this area.
          </p>
          <Link
            to="/"
            className="mt-5 inline-block rounded-lg bg-brand-navy px-4 py-2 font-semibold text-white"
          >
            Return to storefront
          </Link>
        </section>
      </main>
    )
  }

  if (superAdminOnly) return children

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 px-5 py-2 text-sm text-white">
        <span>
          Admin session · {user.displayName} · {user.role === 'super_admin' ? 'Super admin' : 'Staff'}
        </span>
        <button
          type="button"
          onClick={async () => {
            setSignOutError('')
            try {
              await signOut()
            } catch (requestError) {
              setSignOutError(
                requestError instanceof Error ? requestError.message : 'Could not sign out.',
              )
            }
          }}
          className="font-semibold underline"
        >
          Sign out
        </button>
      </div>
      {signOutError && (
        <p role="alert" className="bg-red-50 px-5 py-2 text-sm text-red-800">
          {signOutError}
        </p>
      )}
      {children}
    </>
  )
}

export default AdminRoute
