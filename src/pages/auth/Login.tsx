
import { useState, type FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from '../../components/layout/Navbar'
import { loginCustomer } from '../../services/customerAuthApi'

function Login() {
  const { t } = useTranslation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()
  const location = useLocation()
  const returnTo = typeof location.state?.from === 'string' && location.state.from.startsWith('/')
    ? location.state.from
    : '/account'

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      await loginCustomer({ email, password })
      navigate(returnTo, { replace: true })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign in could not be completed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-brand-ivory text-brand-black">
      <Navbar />

      <section className="flex justify-center px-6 py-16">
        <div className="w-full max-w-md rounded-2xl bg-brand-navy p-8 shadow-sm">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold text-white">
              {t('auth.welcomeBack')}
            </h1>

            <p className="mt-3 text-brand-gray">
              {t('auth.signInDescription')}
            </p>
          </div>

          {error && <p role="alert" className="mb-5 rounded-lg bg-red-100 p-3 text-sm text-red-900">{error}</p>}

          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5">
            <div>
              <label className="mb-2 block font-medium text-brand-gray">
                {t('auth.email')}
              </label>

              <input
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
                autoComplete="email"
                placeholder={t('auth.enterEmail')}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-brand-black outline-none placeholder:text-gray-500 focus:border-brand-gold-strong"
              />
            </div>

            <div>
              <label className="mb-2 block font-medium text-brand-gray">
                {t('auth.password')}
              </label>

              <input
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                required
                autoComplete="current-password"
                placeholder={t('auth.enterPassword')}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-brand-black outline-none placeholder:text-gray-500 focus:border-brand-gold-strong"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg border border-brand-gold bg-brand-navy px-6 py-3 font-semibold text-white hover:bg-brand-black"
            >
              {submitting ? 'Signing in…' : t('auth.signIn')}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-brand-gray">
            {t('auth.noAccount')}{' '}
            <Link
              to="/register"
              className="font-semibold text-brand-gold hover:text-white hover:underline"
            >
              {t('auth.createAccount')}
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export default Login
