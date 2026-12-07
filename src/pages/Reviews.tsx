import { useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { Star } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import Navbar from '../components/layout/Navbar'
import { getCustomerSession, type Customer } from '../services/customerAuthApi'
import { getPublicReviews, type CustomerReview, submitReview } from '../services/customerContentApi'

export default function Reviews() {
  const { t } = useTranslation()
  const [rating, setRating] = useState(5)
  const [comment, setComment] = useState('')
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [reviews, setReviews] = useState<CustomerReview[]>([])
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  useEffect(() => {
    let active = true
    void Promise.all([getPublicReviews(), getCustomerSession()])
      .then(([publicReviews, session]) => {
        if (!active) return
        setReviews(publicReviews)
        setCustomer(session.user)
      })
      .catch((cause: unknown) => {
        if (active) setError(cause instanceof Error ? cause.message : 'Reviews could not be loaded.')
      })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!customer) return
    setSubmitting(true)
    setError('')
    setNotice('')
    try {
      await submitReview({ rating, comment: comment.trim() })
      setComment('')
      setRating(5)
      setNotice('Your review was sent to the store for moderation. It will appear publicly after approval.')
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Your review could not be submitted.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-3xl px-6 py-12">
        <h1 className="mb-3 text-3xl font-bold text-slate-900">{t('home.customerReviews')}</h1>
        <p className="mb-8 text-gray-600">Approved customer reviews are shown here. New reviews are checked by the store before publication.</p>

        {error && <p role="alert" className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-900">{error}</p>}
        {notice && <p role="status" className="mb-5 rounded-lg bg-green-50 p-4 text-sm text-green-900">{notice}</p>}

        {customer ? (
          <form onSubmit={(event) => void handleSubmit(event)} className="space-y-5 rounded-2xl border p-6">
            <p className="text-sm text-gray-600">Reviewing as <strong>{customer.fullName}</strong></p>
            <div>
              <label className="mb-2 block font-medium">{t('reviews.rating')}</label>
              <div className="flex gap-2">
                {[1, 2, 3, 4, 5].map((number) => (
                  <button key={number} type="button" onClick={() => setRating(number)} aria-label={t('reviews.rateStars', { count: number })} aria-pressed={rating === number}>
                    <Star size={28} fill={number <= rating ? '#D4A017' : 'none'} color="#D4A017" />
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label htmlFor="customer-review" className="mb-2 block font-medium">{t('reviews.comment')}</label>
              <textarea id="customer-review" value={comment} onChange={(event) => setComment(event.target.value)} className="w-full rounded-lg border p-3" rows={5} minLength={8} maxLength={2000} placeholder={t('reviews.commentPlaceholder')} required />
            </div>
            <button type="submit" disabled={submitting || loading} className="rounded-lg bg-slate-900 px-7 py-3 font-semibold text-white disabled:cursor-wait disabled:opacity-60">
              {submitting ? 'Sending for review…' : t('reviews.submit')}
            </button>
          </form>
        ) : loading ? <p role="status">Loading account and reviews…</p> : (
          <section className="rounded-2xl border p-6">
            <p className="text-sm text-gray-700">Sign in to leave a review. Reviews are linked to an account and moderated before publication.</p>
            <Link to="/login" className="mt-4 inline-block rounded-lg bg-slate-900 px-5 py-3 font-semibold text-white">Sign in</Link>
          </section>
        )}

        <section className="mt-10">
          <h2 className="mb-5 text-2xl font-bold">{t('home.customerFeedback')}</h2>
          {loading ? <p role="status">Loading reviews…</p> : reviews.length === 0 ? (
            <p className="text-gray-500">{t('reviews.empty')}</p>
          ) : reviews.map((review) => (
            <article key={review.id} className="mb-4 rounded-xl border p-5">
              <h3 className="font-bold">{review.fullName}</h3>
              <p className="my-2 text-yellow-600" aria-label={`${review.rating} out of 5 stars`}>{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</p>
              <p className="whitespace-pre-wrap">{review.comment}</p>
              <time className="mt-3 block text-xs text-gray-500" dateTime={review.createdAt}>{new Date(review.createdAt).toLocaleDateString()}</time>
            </article>
          ))}
        </section>
      </main>
    </>
  )
}
