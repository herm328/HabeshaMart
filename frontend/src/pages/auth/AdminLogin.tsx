import { useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAdminAuth } from '../../features/admin/adminAuth'

function AdminLogin() {
  const { status, user, signIn } = useAdminAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  useEffect(() => {
    if (!user) return

    const requestedPath = (location.state as { from?: unknown } | null)?.from
    const safeAdminPath =
      typeof requestedPath === 'string'
      && /^\/(?:admin(?:\/(?:overview|health|shopping|commerce|sellers|social|staff|audit|api-keys|settings|finance|super-app))?|overview|health|shopping|commerce|sellers|social|staff|audit|api-keys|settings|finance|super-app)$/.test(requestedPath)
        ? requestedPath
        : null
    const destination =
      user.role === 'super_admin'
        ? safeAdminPath ?? '/admin'
        : user.permissions.includes('growth:view')
          ? '/marketing'
          : user.permissions.includes('seller:view')
            ? '/seller'
            : user.permissions.includes('shipping:view')
              ? '/shipping'
              : user.permissions.includes('inventory:view')
                ? '/inventory'
                : '/'

    navigate(destination, { replace: true })
  }, [location.state, navigate, user])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)

    try {
      await signIn(email, password)
    } catch (signInError) {
      setError(
        signInError instanceof Error
          ? signInError.message
          : 'Admin sign-in failed.',
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="grid min-h-screen place-items-center bg-brand-ivory px-4 py-12 text-brand-black">
      <section className="w-full max-w-md rounded-2xl bg-brand-navy p-8 shadow-lg">
        <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-gold">
          Restricted area
        </p>
        <h1 className="mt-3 text-3xl font-bold text-white">Admin sign in</h1>

        {error && (
          <p role="alert" className="mt-5 rounded-lg bg-red-100 p-3 text-sm text-red-800">
            {error}
          </p>
        )}
        {status === 'error' && !error && (
          <p role="alert" className="mt-5 rounded-lg bg-red-100 p-3 text-sm text-red-800">
            Admin authentication is unavailable. Check backend setup and retry.
          </p>
        )}

        <form onSubmit={handleSubmit} autoComplete="on" className="mt-7 space-y-5">
          <div>
            <label htmlFor="admin-email" className="mb-2 block font-medium text-brand-gray">
              Work email
            </label>
            <input
              id="admin-email"
              name="username"
              type="email"
              autoComplete="username"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-brand-black outline-none focus:border-brand-gold-strong"
            />
          </div>
          <div>
            <label htmlFor="admin-password" className="mb-2 block font-medium text-brand-gray">
              Password
            </label>
            <input
              id="admin-password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-brand-black outline-none focus:border-brand-gold-strong"
            />
          </div>
          <button
            type="submit"
            disabled={submitting || status === 'loading'}
            className="w-full rounded-lg bg-brand-gold px-6 py-3 font-semibold text-brand-black hover:bg-brand-yellow disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? 'Verifying…' : 'Sign in securely'}
          </button>
        </form>

        <Link to="/" className="mt-6 inline-block text-sm text-brand-gray hover:text-white">
          Return to storefront
        </Link>
      </section>
    </main>
  )
}

export default AdminLogin
