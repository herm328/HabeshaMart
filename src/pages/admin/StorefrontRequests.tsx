import { useCallback, useEffect, useState } from 'react'
import { adminRequest } from '../../services/adminApi'

interface BookingRequest {
  id: number
  fullName: string
  email: string
  appointmentAt: string
  status: 'new' | 'contacted' | 'closed'
  createdAt: string
}

interface PendingReview {
  id: number
  fullName: string
  email: string
  rating: number
  comment: string
  createdAt: string
}

interface QueueResponse {
  bookings: BookingRequest[]
  reviews: PendingReview[]
}

export default function StorefrontRequests() {
  const [queue, setQueue] = useState<QueueResponse>({ bookings: [], reviews: [] })
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState<number | null>(null)
  const [error, setError] = useState('')

  const loadQueue = useCallback(async () => {
    setError('')
    try {
      setQueue(await adminRequest<QueueResponse>('/admin/storefront-requests.php'))
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load store requests.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void loadQueue() }, [loadQueue])

  async function update(resource: 'booking' | 'review', id: number, status: string) {
    setSavingId(id)
    setError('')
    try {
      await adminRequest('/admin/storefront-requests.php', {
        method: 'POST',
        body: JSON.stringify({ resource, id, status }),
      })
      await loadQueue()
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not update the request.')
    } finally {
      setSavingId(null)
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-900 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">Store operations</p>
        <h1 className="mt-2 text-3xl font-bold">Booking requests &amp; review moderation</h1>
        <p className="mt-2 text-sm text-slate-600">Customer requests are stored in the store database. Review approval publishes a review publicly; rejection keeps it hidden.</p>
        {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-900">{error}</p>}
        {loading ? <p role="status" className="mt-6">Loading requests…</p> : (
          <div className="mt-8 grid gap-8 lg:grid-cols-2">
            <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-7">
              <h2 className="text-xl font-bold">Booking requests ({queue.bookings.length})</h2>
              {queue.bookings.length === 0 ? <p className="mt-4 text-sm text-slate-600">No booking requests yet.</p> : <div className="mt-5 space-y-4">
                {queue.bookings.map((booking) => <article key={booking.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><h3 className="font-bold">{booking.fullName}</h3><a className="text-sm text-blue-700 underline" href={`mailto:${booking.email}`}>{booking.email}</a></div>
                    <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold uppercase">{booking.status}</span>
                  </div>
                  <p className="mt-3 text-sm">Requested time: {new Date(booking.appointmentAt).toLocaleString()}</p>
                  <div className="mt-4 flex gap-2">
                    {booking.status === 'new' && <button disabled={savingId === booking.id} onClick={() => void update('booking', booking.id, 'contacted')} className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Mark contacted</button>}
                    {booking.status !== 'closed' && <button disabled={savingId === booking.id} onClick={() => void update('booking', booking.id, 'closed')} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold disabled:opacity-50">Close request</button>}
                  </div>
                </article>)}
              </div>}
            </section>
            <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-7">
              <h2 className="text-xl font-bold">Pending reviews ({queue.reviews.length})</h2>
              {queue.reviews.length === 0 ? <p className="mt-4 text-sm text-slate-600">No reviews waiting for moderation.</p> : <div className="mt-5 space-y-4">
                {queue.reviews.map((review) => <article key={review.id} className="rounded-xl border border-slate-200 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3"><div><h3 className="font-bold">{review.fullName}</h3><p className="text-sm text-slate-600">{review.email}</p></div><span aria-label={`${review.rating} out of 5 stars`} className="text-amber-700">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span></div>
                  <p className="mt-3 whitespace-pre-wrap text-sm leading-6">{review.comment}</p>
                  <div className="mt-4 flex gap-2"><button disabled={savingId === review.id} onClick={() => void update('review', review.id, 'approved')} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50">Approve</button><button disabled={savingId === review.id} onClick={() => void update('review', review.id, 'rejected')} className="rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-800 disabled:opacity-50">Reject</button></div>
                </article>)}
              </div>}
            </section>
          </div>
        )}
      </div>
    </main>
  )
}
