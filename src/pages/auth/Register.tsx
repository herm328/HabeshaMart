
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from '../../components/layout/Navbar'
import { registerCustomer } from '../../services/customerAuthApi'

function Register() {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const navigate = useNavigate()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (password !== confirmPassword) {
      setError(t('auth.passwordMismatch'))
      return
    }

    if (password.length < 12 || new TextEncoder().encode(password).length > 72) {
      setError('Use a password between 12 and 72 bytes.')
      return
    }

    setSubmitting(true)
    try {
      await registerCustomer({ fullName: name, email, password })
      navigate('/account', { replace: true })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Account registration could not be completed.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-brand-ivory text-brand-black">
      <Navbar />

      <section className="flex justify-center px-6 py-12">
        <div className="w-full max-w-md rounded-2xl bg-brand-navy p-8 shadow-sm">
          <div className="mb-8 text-center">
            <h1 className="text-3xl font-bold text-white">
              {t('auth.createAccount')}
            </h1>

            <p className="mt-3 text-brand-gray">
              {t('auth.joinToday')}
            </p>
          </div>

          {error && (
            <p className="mb-5 rounded-lg bg-brand-burgundy/20 p-3 text-sm text-brand-yellow">
              {t(error)}
            </p>
          )}

          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5">
            <div>
              <label className="mb-2 block font-medium text-brand-gray">
                {t('auth.fullName')}
              </label>

              <input
                type="text"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                autoComplete="name"
                placeholder={t('auth.enterName')}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-brand-black outline-none placeholder:text-gray-500 focus:border-brand-gold-strong"
              />
            </div>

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
                minLength={12}
                maxLength={72}
                autoComplete="new-password"
                placeholder={t('auth.createPassword')}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-brand-black outline-none placeholder:text-gray-500 focus:border-brand-gold-strong"
              />
            </div>

            <div>
              <label className="mb-2 block font-medium text-brand-gray">
                {t('auth.confirmPassword')}
              </label>

              <input
                type="password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                required
                minLength={12}
                maxLength={72}
                autoComplete="new-password"
                placeholder={t('auth.confirmPasswordPlaceholder')}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-brand-black outline-none placeholder:text-gray-500 focus:border-brand-gold-strong"
              />
            </div>

            <button
              type="submit"
              className="w-full rounded-lg border border-brand-gold bg-brand-navy px-6 py-3 font-semibold text-white hover:bg-brand-black"
            >
              {submitting ? 'Creating account…' : t('auth.createAccount')}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-brand-gray">
            {t('auth.alreadyAccount')}{' '}
            <Link
              to="/login"
              className="font-semibold text-brand-gold hover:text-white hover:underline"
            >
              {t('auth.login')}
            </Link>
          </p>
        </div>
      </section>
    </main>
  )
}

export default Register
