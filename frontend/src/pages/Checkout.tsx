import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from '../components/layout/Navbar'
import DeliveryLocationPicker from '../components/checkout/DeliveryLocationPicker'
import useCartStore from '../features/cart/cartStore'
import { useCatalogCartSync } from '../features/cart/useCatalogCartSync'
import useDeliveryLocationStore from '../features/delivery/deliveryLocationStore'
import useCurrencyStore from '../features/currency/currencyStore'
import { convertCurrency, formatCurrency } from '../features/currency/currency'
import {
  getDeliveryQuote,
  type DeliveryLocation,
} from '../services/deliveryApi'
import { getCustomerSession } from '../services/customerAuthApi'
import { createCustomerOrder } from '../services/customerOrdersApi'

const countryOptions = [
  { code: 'ET', label: 'Ethiopia' },
  { code: 'KE', label: 'Kenya' },
  { code: 'GB', label: 'United Kingdom' },
  { code: 'US', label: 'United States' },
  { code: 'DK', label: 'Denmark' },
  { code: 'OTHER', label: 'Other country' },
]

function Checkout() {
  const { t } = useTranslation()
  const catalogSync = useCatalogCartSync()
  const currency = useCurrencyStore((state) => state.currency)
  const navigate = useNavigate()
  const items = useCartStore((state) => state.items)
  const clearCart = useCartStore((state) => state.clearCart)
  const setDeliveryFeeEtb = useCartStore((state) => state.setDeliveryFeeEtb)
  const deliveryLocation = useDeliveryLocationStore(
    (state) => state.deliveryLocation
  )
  const saveDeliveryLocation = useDeliveryLocationStore(
    (state) => state.setDeliveryLocation
  )
  const quote = useDeliveryLocationStore((state) => state.deliveryQuote)
  const setDeliveryQuote = useDeliveryLocationStore(
    (state) => state.setDeliveryQuote
  )
  const quoteLoading = useDeliveryLocationStore((state) => state.quoteLoading)
  const quoteError = useDeliveryLocationStore((state) => state.quoteError)
  const setDeliveryQuoteError = useDeliveryLocationStore(
    (state) => state.setDeliveryQuoteError
  )

  const [phone, setPhone] = useState('')
  const [customerCountry, setCustomerCountry] = useState('ET')
  const [manualDestinationCountry, setManualDestinationCountry] =
    useState('ET')
  const destinationCountry =
    deliveryLocation?.countryCode ?? manualDestinationCountry
  const [deliveryNotes, setDeliveryNotes] = useState('')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const subtotal = items.reduce(
    (sum, item) => sum + convertCurrency(item.price, item.currency ?? 'ETB', currency) * item.quantity,
    0
  )
  const hasQuotedFee = quote?.status === 'quoted' && quote.feeEtb !== null
  const estimatedTotal =
    quote?.status === 'quoted' && quote.feeEtb !== null
      ? formatCurrency(subtotal + convertCurrency(quote.feeEtb, 'ETB', currency), currency)
      : null

  const getItemName = (item: (typeof items)[number]) => item.name

  useEffect(() => {
    if (!deliveryLocation) return

    const controller = new AbortController()

    getDeliveryQuote(deliveryLocation, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return
        setDeliveryQuote(result)
        setDeliveryFeeEtb(
          result.status === 'quoted' ? result.feeEtb : null
        )
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.error('Could not calculate the checkout delivery quote.', error)
        setDeliveryQuoteError('checkout.quoteError')
      })

    return () => controller.abort()
  }, [deliveryLocation, setDeliveryFeeEtb, setDeliveryQuote, setDeliveryQuoteError, t])

  const handleLocationSelected = useCallback(
    (location: DeliveryLocation) => {
      saveDeliveryLocation(location)
      setDeliveryFeeEtb(null)
    },
    [saveDeliveryLocation, setDeliveryFeeEtb]
  )

  function clearDeliverySelection() {
    saveDeliveryLocation(null)
    setDeliveryFeeEtb(null)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)

    if (catalogSync.status !== 'ready') return

    if (items.some((item) => item.source !== 'catalog' || !Number.isInteger(Number(item.id)))) {
      setSubmitError(t('checkout.liveProductsRequired'))
      return
    }

    if (!deliveryLocation) {
      setSubmitError('checkout.chooseDestinationError')
      return
    }

    if (!quote || quoteLoading || quote.status !== 'quoted') {
      setSubmitError('checkout.confirmedFeeError')
      return
    }

    setSubmitting(true)

    try {
      const verifiedQuote = await getDeliveryQuote(deliveryLocation)

      if (verifiedQuote.status !== 'quoted' || verifiedQuote.feeEtb === null) {
        setDeliveryQuote(verifiedQuote)
        setDeliveryFeeEtb(null)
        setSubmitError('checkout.manualFeeError')
        return
      }

      setDeliveryQuote(verifiedQuote)
      setDeliveryFeeEtb(verifiedQuote.feeEtb)
      const session = await getCustomerSession()
      if (!session.authenticated) {
        navigate('/login', { state: { from: '/checkout' } })
        return
      }
      const result = await createCustomerOrder({
        items: items.map((item) => ({ productId: Number(item.id), quantity: item.quantity })),
        phone,
        countryCode: deliveryLocation.countryCode,
        address: deliveryLocation.address,
        latitude: deliveryLocation.latitude,
        longitude: deliveryLocation.longitude,
        notes: deliveryNotes,
      })
      clearCart()
      navigate(`/account?order=${encodeURIComponent(result.order.orderNumber)}`, { replace: true })
    } catch (error) {
      console.error('Could not verify the checkout delivery quote.', error)
      setSubmitError(error instanceof Error ? error.message : t('checkout.verifyFeeError'))
    } finally {
      setSubmitting(false)
    }
  }

  if (items.length === 0) {
    return (
      <main className="min-h-screen bg-brand-ivory text-brand-black">
        <Navbar />

        <section className="mx-auto max-w-2xl px-6 py-24 text-center">
          <h1 className="text-3xl font-bold text-brand-navy">
            {t('checkout.emptyCart')}
          </h1>

          <Link
            to="/products"
            className="mt-6 inline-block text-brand-gold-strong hover:text-brand-navy hover:underline"
          >
            {t('checkout.browseProducts')}
          </Link>
        </section>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-brand-ivory text-brand-black">
      <Navbar />

      <section className="mx-auto max-w-7xl px-6 py-12">
        <h1 className="mb-8 text-3xl font-bold text-brand-navy">{t('checkout.title')}</h1>

        <div className="grid gap-10 lg:grid-cols-3">
          <form
            id="checkout-form"
            onSubmit={handleSubmit}
            className="space-y-5 rounded-xl bg-white p-6 shadow-sm lg:col-span-2"
          >
            <h2 className="text-xl font-bold text-brand-navy">
              {t('checkout.customerInformation')}
            </h2>
            <p className="rounded-lg bg-blue-50 p-4 text-sm text-blue-900">
              {t('checkout.accountRequired')} <Link to="/login" state={{ from: '/checkout' }} className="font-semibold underline">{t('navigation.login')}</Link>
            </p>

            <div>
              <label
                htmlFor="customerPhone"
                className="mb-2 block font-medium text-gray-700"
              >
                {t('checkout.phone')}
              </label>
              <input
                id="customerPhone"
                type="tel"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                required
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-brand-black outline-none placeholder:text-gray-500 focus:border-brand-gold-strong"
                placeholder={t('checkout.enterPhone')}
              />
            </div>

            <div>
              <label
                htmlFor="customerCountry"
                className="mb-2 block font-medium text-gray-700"
              >
                {t('checkout.customerCountry')}
              </label>
              <select
                id="customerCountry"
                value={customerCountry}
                onChange={(event) => setCustomerCountry(event.target.value)}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-brand-black outline-none focus:border-brand-gold-strong"
              >
                {countryOptions.map((country) => (
                  <option key={country.code} value={country.code}>
                    {t(`countries.${country.code}`, { defaultValue: country.label })}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-sm text-gray-500">
                {t('checkout.customerCountryHint')}
              </p>
            </div>

            <div className="border-t border-gray-200 pt-5">
              <h2 className="text-xl font-bold text-brand-navy">
                {t('checkout.destination')}
              </h2>
              <p className="mt-1 text-sm text-gray-600">
                {t('checkout.destinationHint')}
              </p>
            </div>

            <div>
              <label
                htmlFor="destinationCountry"
                className="mb-2 block font-medium text-gray-700"
              >
                {t('checkout.deliveryCountry')}
              </label>
              <select
                id="destinationCountry"
                value={destinationCountry}
                onChange={(event) => {
                  setManualDestinationCountry(event.target.value)
                  clearDeliverySelection()
                }}
                className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-brand-black outline-none focus:border-brand-gold-strong"
              >
                {countryOptions.map((country) => (
                  <option key={country.code} value={country.code}>
                    {t(`countries.${country.code}`, { defaultValue: country.label })}
                  </option>
                ))}
                {!countryOptions.some(
                  (country) => country.code === destinationCountry
                ) && (
                  <option value={destinationCountry}>
                    {t('checkout.otherDestination', { country: destinationCountry })}
                  </option>
                )}
              </select>
            </div>

            <DeliveryLocationPicker
              initialCountryCode={destinationCountry}
              onLocationSelected={handleLocationSelected}
            />

            {deliveryLocation && (
              <>
                <div className="rounded-lg bg-blue-50 p-4 text-sm text-blue-900">
                  <p className="font-semibold">{t('checkout.selectedLocation')}</p>
                  <p className="mt-1">{deliveryLocation.address}</p>
                  <p className="mt-1">
                    {t('checkout.coordinates')}: {deliveryLocation.latitude.toFixed(5)},{' '}
                    {deliveryLocation.longitude.toFixed(5)}
                  </p>
                </div>
                <div>
                  <label
                    htmlFor="deliveryNotes"
                    className="mb-2 block font-medium text-gray-700"
                  >
                    {t('checkout.deliveryNotes')}
                  </label>
                  <textarea
                    id="deliveryNotes"
                    value={deliveryNotes}
                    onChange={(event) => setDeliveryNotes(event.target.value)}
                    rows={3}
                    className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-brand-black outline-none placeholder:text-gray-500 focus:border-brand-gold-strong"
                    placeholder={t('checkout.deliveryNotesPlaceholder')}
                  />
                </div>
              </>
            )}

            {quoteLoading && (
              <p role="status" className="rounded-lg bg-gray-50 p-4 text-sm">
                {t('checkout.calculating')}
              </p>
            )}
            {quoteError && (
              <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">
                {t(quoteError)}
              </p>
            )}
            {quote?.status === 'quoted' && quote.feeEtb !== null && (
              <p role="status" className="rounded-lg bg-green-50 p-4 text-sm text-green-900">
                {t('checkout.roadDistance')}: {quote.distanceKm?.toFixed(2)} km. {t('checkout.deliveryFee')}:
                {' '}{formatCurrency(convertCurrency(quote.feeEtb, 'ETB', currency), currency)}. {t('checkout.configurableRates')}
              </p>
            )}
            {quote?.status === 'manual_quote' && (
              <p role="status" className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">
                {t('checkout.manualQuote')}{' '}
                {t('checkout.paymentBlocked')}
              </p>
            )}
            {submitError && (
              <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">
                {t(submitError)}
              </p>
            )}
            {catalogSync.status === 'loading' && <p role="status" className="rounded-lg bg-slate-50 p-4 text-sm text-slate-700">{t('databaseProducts.refreshing')}</p>}
            {catalogSync.status === 'error' && <p role="alert" className="rounded-lg bg-red-50 p-4 text-sm text-red-800">{catalogSync.error} {t('databaseProducts.cartBlocked')}</p>}
            {items.some((item) => item.source !== 'catalog') && <p role="alert" className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900">{t('checkout.liveProductsRequired')}</p>}

            <button
              type="submit"
                disabled={
                submitting ||
                catalogSync.status !== 'ready' ||
                items.some((item) => item.source !== 'catalog') ||
                quoteLoading ||
                !hasQuotedFee ||
                !deliveryLocation
              }
              className="w-full rounded-lg bg-brand-navy px-6 py-3 font-semibold text-white hover:bg-brand-black disabled:cursor-not-allowed disabled:opacity-50"
            >
              {submitting ? t('checkout.verifyDelivery') : t('checkout.submitOrderRequest')}
            </button>
            <p className="text-xs text-gray-500">
              {t('checkout.orderRequestNotice')}
            </p>
          </form>

          <aside className="h-fit rounded-xl bg-white p-6 shadow-sm">
            <h2 className="text-xl font-bold text-brand-navy">{t('checkout.orderSummary')}</h2>

            <div className="mt-6 space-y-4">
              {items.map((item) => (
                <div key={item.id} className="flex justify-between gap-4">
                  <span className="text-gray-700">
                    {getItemName(item)} × {item.quantity}
                  </span>
                  <span className="shrink-0 font-medium text-brand-gold-strong">
                    {formatCurrency(convertCurrency(item.price, item.currency ?? 'ETB', currency) * item.quantity, currency)}
                  </span>
                </div>
              ))}
            </div>

            <div className="mt-6 space-y-3 border-t border-gray-200 pt-5">
              <div className="flex justify-between">
                <span className="font-medium">{t('checkout.products')}</span>
                <span className="font-bold">{formatCurrency(subtotal, currency)}</span>
              </div>
              <div className="flex justify-between gap-3">
                <span className="font-medium">{t('checkout.delivery')}</span>
                <span className="text-right font-bold">
                  {quote?.status === 'quoted' && quote.feeEtb !== null
                    ? formatCurrency(convertCurrency(quote.feeEtb, 'ETB', currency), currency)
                    : quote?.status === 'manual_quote'
                      ? t('checkout.manualQuoteRequired')
                      : t('checkout.selectDestination')}
                </span>
              </div>
              {estimatedTotal && (
                <div className="flex justify-between gap-3 border-t border-gray-200 pt-3">
                  <span className="font-bold">{t('checkout.estimatedTotal')}</span>
                  <span className="text-right font-bold">{estimatedTotal}</span>
                </div>
              )}
              <p className="text-xs text-gray-500">
                {t('checkout.currencyPreview')}
              </p>
            </div>

            {quote?.status === 'quoted' ? (
              <button
                type="submit"
                form="checkout-form"
                disabled={submitting || catalogSync.status !== 'ready' || quoteLoading || !deliveryLocation}
                className="mt-6 flex w-full items-center justify-center rounded-xl bg-slate-900 px-6 py-4 font-semibold text-white transition hover:bg-amber-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t('checkout.submitOrderRequest')} →
              </button>
            ) : (
              <p className="mt-6 rounded-lg bg-gray-50 p-4 text-sm text-gray-700">
                {t('checkout.paymentAfterLocal')}
              </p>
            )}
          </aside>
        </div>
      </section>
    </main>
  )
}

export default Checkout
