import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowLeft,
  CreditCard,
  Landmark,
  Smartphone,
  Wallet,
  type LucideIcon,
} from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import useCartStore from '../features/cart/cartStore'
import { useCatalogCartSync } from '../features/cart/useCatalogCartSync'
import useCurrencyStore from '../features/currency/currencyStore'
import { convertCurrency, formatCurrency } from '../features/currency/currency'

type PaymentMethod =
  | 'telebirr'
  | 'cbe'
  | 'bank'
  | 'card'
  | 'paypal'
  | 'applePay'
  | 'bnpl'
  | 'qr'

interface PaymentOption {
  id: PaymentMethod
  title: string
  description: string
  tag: string
  icon: LucideIcon
}

function Payment() {
  const { t } = useTranslation()
  const catalogSync = useCatalogCartSync()
  const currency = useCurrencyStore((state) => state.currency)
  const items = useCartStore((state) => state.items)
  const deliveryFeeEtb = useCartStore((state) => state.deliveryFeeEtb)
  const [method, setMethod] = useState<PaymentMethod>('telebirr')

  const productTotal = items.reduce(
    (sum, item) => sum + convertCurrency(item.price, item.currency ?? 'ETB', currency) * item.quantity,
    0,
  )
  const deliveryTotal =
    deliveryFeeEtb === null
      ? null
      : convertCurrency(deliveryFeeEtb, 'ETB', currency)
  const orderTotal =
    deliveryTotal === null ? null : productTotal + deliveryTotal

  const paymentOptions: PaymentOption[] = [
    {
      id: 'telebirr',
      title: 'Telebirr',
      description: t('payment.telebirr'),
      tag: t('payment.mobileMoney'),
      icon: Smartphone,
    },
    {
      id: 'cbe',
      title: 'CBE Birr',
      description: t('payment.cbe'),
      tag: t('payment.mobileMoney'),
      icon: Smartphone,
    },
    {
      id: 'card',
      title: t('payment.internationalCards'),
      description: t('payment.cardBrands'),
      tag: t('payment.cards'),
      icon: CreditCard,
    },
    {
      id: 'paypal',
      title: 'PayPal',
      description: t('payment.paypalDescription'),
      tag: t('payment.digitalWallet'),
      icon: Wallet,
    },
    {
      id: 'applePay',
      title: 'Apple Pay',
      description: t('payment.applePayDescription'),
      tag: t('payment.digitalWallet'),
      icon: Wallet,
    },
    {
      id: 'bank',
      title: t('payment.bankTransfer'),
      description: t('payment.chooseBankTransfer'),
      tag: t('payment.bankPayment'),
      icon: Landmark,
    },
    {
      id: 'bnpl',
      title: t('payment.payLater'),
      description: t('payment.payLaterDescription'),
      tag: t('payment.financing'),
      icon: Landmark,
    },
    {
      id: 'qr',
      title: t('payment.qrPayment'),
      description: t('payment.scanQr'),
      tag: t('payment.scanToPay'),
      icon: Smartphone,
    },
  ]

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-stone-50 px-4 py-10 text-slate-900 sm:px-6 lg:px-10">
        <div className="mx-auto max-w-6xl">
          <div className="mb-8">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-amber-700">
              Enterprise Portal
            </p>
            <h1 className="mt-2 text-3xl font-bold sm:text-4xl">
              {t('payment.title')}
            </h1>
            <p className="mt-2 text-slate-500">{t('payment.description')}</p>
          </div>

          <div
            role="status"
            className="mb-7 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"
          >
            <strong>{t('payment.setupRequired')}</strong>{' '}
            {t('payment.gatewayNotice')}
          </div>

          {items.length === 0 && (
            <section className="mb-7 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-stone-200 bg-white p-4">
              <div>
                <h2 className="font-bold">{t('payment.emptyCart')}</h2>
                <p className="mt-1 text-sm text-slate-500">
                  {t('payment.addBeforePayment')}
                </p>
              </div>
              <Link
                to="/products"
                className="rounded-xl bg-slate-900 px-5 py-3 text-sm font-semibold text-white hover:bg-amber-700"
              >
                {t('payment.selectProducts')}
              </Link>
            </section>
          )}

          <div className="grid gap-8 lg:grid-cols-3">
              <section className="space-y-6 lg:col-span-2">
                <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
                  <div className="mb-5 flex items-center justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold">
                        {t('payment.selectMethod')}
                      </h2>
                      <p className="mt-1 text-sm text-slate-500">
                        {t('payment.methodsSubtitle')}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                      {t('payment.preview')}
                    </span>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    {paymentOptions.map((option) => {
                      const Icon = option.icon
                      const selected = method === option.id

                      return (
                        <button
                          key={option.id}
                          type="button"
                          aria-pressed={selected}
                          onClick={() => setMethod(option.id)}
                          className={`flex min-h-28 items-start gap-3 rounded-2xl border p-4 text-left transition ${
                            selected
                              ? 'border-amber-600 bg-amber-50 ring-1 ring-amber-600'
                              : 'border-stone-200 hover:border-slate-400'
                          }`}
                        >
                          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-stone-100 text-slate-700">
                            <Icon size={21} aria-hidden="true" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="flex flex-wrap items-center justify-between gap-2">
                              <span className="font-bold">{option.title}</span>
                              <span className="rounded-full bg-stone-100 px-2 py-1 text-[10px] font-semibold text-slate-600">
                                {t('payment.integrationRequired')}
                              </span>
                            </span>
                            <span className="mt-1 block text-sm text-slate-500">
                              {option.description}
                            </span>
                            <span className="mt-2 block text-xs font-medium text-slate-600">
                              {option.tag}
                            </span>
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
                  <h2 className="text-xl font-bold">{t('payment.nextSteps')}</h2>
                  <p className="mt-3 leading-7 text-slate-600">
                    {t('payment.selectedMethodNotice')}
                  </p>
                  {method === 'bnpl' && (
                    <p className="mt-4 rounded-xl bg-violet-50 p-4 text-sm leading-6 text-violet-950">
                      {t('payment.financingNotice')}
                    </p>
                  )}
                  {(method === 'applePay' || method === 'paypal') && (
                    <p className="mt-4 rounded-xl bg-blue-50 p-4 text-sm leading-6 text-blue-950">
                      {t('payment.walletAvailability')}
                    </p>
                  )}
                  <button
                    type="button"
                    disabled
                    className="mt-6 w-full cursor-not-allowed rounded-xl bg-slate-300 px-5 py-4 font-semibold text-slate-600"
                  >
                    {t('payment.integrationRequired')}
                  </button>
                </div>
              </section>

              <aside className="h-fit rounded-3xl border border-stone-200 bg-white p-6 shadow-sm lg:sticky lg:top-24">
                <h2 className="text-xl font-bold">{t('payment.orderSummary')}</h2>
                {catalogSync.status === 'loading' && <p role="status" className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{t('databaseProducts.refreshing')}</p>}
                {catalogSync.status === 'error' && <p role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{catalogSync.error} {t('databaseProducts.cartBlocked')}</p>}

                <div className="mt-5 space-y-4">
                  {items.map((item) => (
                    <div
                      key={item.id}
                      className="flex justify-between gap-3 text-sm"
                    >
                      <span className="min-w-0 text-slate-600">
                        {item.name} × {item.quantity}
                      </span>
                      <span className="shrink-0 font-semibold">
                        {formatCurrency(convertCurrency(item.price, item.currency ?? 'ETB', currency) * item.quantity, currency)}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="my-5 border-t border-stone-200" />

                <div className="space-y-3 text-sm">
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">{t('payment.products')}</span>
                    <span>{formatCurrency(productTotal, currency)}</span>
                  </div>
                  <div className="flex justify-between gap-3">
                    <span className="text-slate-500">{t('payment.delivery')}</span>
                    <span className="text-right">
                      {deliveryFeeEtb === null
                        ? t('payment.notConfirmed')
                        : formatCurrency(deliveryTotal ?? deliveryFeeEtb, currency)}
                    </span>
                  </div>
                  {orderTotal !== null && (
                    <div className="flex justify-between gap-3 border-t border-stone-200 pt-3 font-bold">
                      <span>{t('payment.estimatedTotal')}</span>
                      <span>{formatCurrency(orderTotal, currency)}</span>
                    </div>
                  )}
                </div>

                <p className="mt-4 rounded-xl bg-stone-50 p-3 text-xs leading-5 text-slate-500">
                  {t('payment.currencyNotice')}
                </p>

                {deliveryFeeEtb === null && (
                  <div className="mt-4 rounded-xl bg-amber-50 p-4 text-sm text-amber-900">
                    {t('payment.localFeeRequired')}
                    <Link
                      to="/checkout"
                      className="mt-2 block font-semibold underline"
                    >
                      {t('payment.returnCheckout')}
                    </Link>
                  </div>
                )}

                <div className="mt-5 flex items-start gap-3 rounded-xl bg-green-50 p-4 text-sm text-green-900">
                  <Wallet size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
                  <span>{t('payment.neverShare')}</span>
                </div>

                <Link
                  to="/cart"
                  className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-amber-700"
                >
                  <ArrowLeft size={16} aria-hidden="true" />
                  {t('payment.backToCart')}
                </Link>
              </aside>
            </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

export default Payment
