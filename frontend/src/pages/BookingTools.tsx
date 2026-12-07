import { useMemo, useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import useCurrencyStore from '../features/currency/currencyStore'
import { sendBookingRequest } from '../services/customerContentApi'

function formatDate(value: string, calendar: 'gregory' | 'ethiopic') {
  if (!value) return ''
  const [year, month, day] = value.split('-').map(Number)
  // Construct local noon to avoid a date shift from timezone conversion.
  const date = new Date(year, month - 1, day, 12)
  return new Intl.DateTimeFormat(calendar === 'ethiopic' ? 'en-ET-u-ca-ethiopic' : 'en-GB', {
    calendar,
    dateStyle: 'full',
  }).format(date)
}

function BookingTools() {
  const { t } = useTranslation()
  const currency = useCurrencyStore((state) => state.currency)
  const [date, setDate] = useState('')
  const [time, setTime] = useState('10:00')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [bookingMessage, setBookingMessage] = useState('')
  const [bookingError, setBookingError] = useState('')
  const [bookingBusy, setBookingBusy] = useState(false)
  const [unitPrice, setUnitPrice] = useState('')
  const [quantity, setQuantity] = useState('1')
  const [discount, setDiscount] = useState('0')

  const total = useMemo(() => {
    const subtotal = Math.max(0, Number(unitPrice) || 0) * Math.max(0, Number(quantity) || 0)
    const discountRate = Math.min(100, Math.max(0, Number(discount) || 0)) / 100
    return subtotal * (1 - discountRate)
  }, [unitPrice, quantity, discount])

  const formattedTotal = new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    maximumFractionDigits: 2,
  }).format(total)

  async function bookAppointment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setBookingBusy(true)
    setBookingError('')
    setBookingMessage('')
    try {
      const result = await sendBookingRequest({ fullName: name.trim(), email: email.trim(), date, time })
      setBookingMessage(t('booking.requestReceived', { reference: result.reference, date: formatDate(date, 'gregory'), time }))
      setDate('')
    } catch (cause) {
      setBookingError(cause instanceof Error ? cause.message : t('booking.saveError'))
    } finally {
      setBookingBusy(false)
    }
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-gray-50 px-4 py-10 sm:px-6">
        <div className="mx-auto max-w-5xl">
          <header className="mb-8">
            <p className="text-sm font-semibold uppercase tracking-wide text-amber-700">Habesha Mart</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">{t('booking.title')}</h1>
            <p className="mt-2 text-slate-600">{t('booking.description')}</p>
          </header>

          <div className="grid gap-6 lg:grid-cols-2">
            <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <h2 className="text-xl font-bold text-slate-900">{t('booking.consultationTitle')}</h2>
              <p className="mt-1 text-sm text-slate-600">{t('booking.consultationDescription')}</p>
              <form className="mt-6 space-y-4" onSubmit={(event) => void bookAppointment(event)}>
                <label className="block text-sm font-medium text-slate-700">{t('booking.name')}
                  <input required value={name} onChange={(event) => setName(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" autoComplete="name" />
                </label>
                <label className="block text-sm font-medium text-slate-700">{t('booking.email')}
                  <input required type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" autoComplete="email" />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="block text-sm font-medium text-slate-700">{t('booking.dateGregorian')}
                    <input required type="date" min={new Date().toLocaleDateString('en-CA')} value={date} onChange={(event) => { setDate(event.target.value); setBookingMessage('') }} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
                  </label>
                  <label className="block text-sm font-medium text-slate-700">{t('booking.time')}
                    <select value={time} onChange={(event) => setTime(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2">
                      {['09:00', '10:00', '11:00', '12:00', '13:00', '14:00', '15:00', '16:00'].map((slot) => <option key={slot} value={slot}>{slot}</option>)}
                    </select>
                  </label>
                </div>
                {date && <div className="rounded-lg bg-amber-50 p-3 text-sm text-slate-700" aria-live="polite">
                  <p><span className="font-semibold">{t('booking.gregorian')}:</span> {formatDate(date, 'gregory')}</p>
                  <p className="mt-1"><span className="font-semibold">{t('booking.ethiopian')}:</span> {formatDate(date, 'ethiopic')}</p>
                </div>}
                <button type="submit" disabled={bookingBusy} className="w-full rounded-lg bg-brand-navy px-4 py-3 font-semibold text-white hover:opacity-90 disabled:cursor-wait disabled:opacity-60">{bookingBusy ? t('booking.sending') : t('booking.requestBooking')}</button>
                {bookingError && <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">{bookingError}</p>}
                {bookingMessage && <p role="status" className="rounded-lg bg-green-50 p-3 text-sm text-green-800">{bookingMessage}</p>}
              </form>
            </section>

            <section className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200">
              <h2 className="text-xl font-bold text-slate-900">{t('booking.calculatorTitle')}</h2>
              <p className="mt-1 text-sm text-slate-600">{t('booking.calculatorDescription', { currency })}</p>
              <div className="mt-6 space-y-4">
                <label className="block text-sm font-medium text-slate-700">{t('booking.pricePerItem', { currency })}
                  <input type="number" min="0" step="0.01" inputMode="decimal" value={unitPrice} onChange={(event) => setUnitPrice(event.target.value)} placeholder="0.00" className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
                </label>
                <label className="block text-sm font-medium text-slate-700">{t('common.quantity')}
                  <input type="number" min="1" step="1" value={quantity} onChange={(event) => setQuantity(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
                </label>
                <label className="block text-sm font-medium text-slate-700">{t('booking.discount')}
                  <input type="number" min="0" max="100" step="1" value={discount} onChange={(event) => setDiscount(event.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2" />
                </label>
                <div className="rounded-xl bg-slate-900 p-5 text-white" aria-live="polite">
                  <p className="text-sm text-slate-300">{t('booking.estimatedTotal')}</p>
                  <p className="mt-1 text-3xl font-bold">{formattedTotal}</p>
                  <p className="mt-2 text-xs text-slate-300">{t('booking.estimateDisclaimer')}</p>
                </div>
              </div>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

export default BookingTools
