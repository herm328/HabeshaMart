
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Navbar from '../components/layout/Navbar'
import useCartStore from '../features/cart/cartStore'
import { useCatalogCartSync } from '../features/cart/useCatalogCartSync'
import useCurrencyStore from '../features/currency/currencyStore'
import { convertCurrency, formatCurrency } from '../features/currency/currency'
import { Link } from 'react-router-dom'
import {
  Trash2,
  Plus,
  Minus,
  ShoppingBag,
  Truck,
  ShieldCheck,
  Tag,
  ArrowLeft,
} from 'lucide-react'

function Cart() {
  const { t } = useTranslation()
  const catalogSync = useCatalogCartSync()
  const items = useCartStore((state) => state.items)
  const removeFromCart = useCartStore((state) => state.removeFromCart)
  const increaseQuantity = useCartStore((state) => state.increaseQuantity)
  const decreaseQuantity = useCartStore((state) => state.decreaseQuantity)
  const clearCart = useCartStore((state) => state.clearCart)
  const currency = useCurrencyStore((state) => state.currency)

  const [coupon, setCoupon] = useState('')
  const [discountApplied, setDiscountApplied] = useState(false)
  const [couponMessage, setCouponMessage] = useState<'success' | 'invalid' | ''>('')

  const subtotal = items.reduce(
    (sum, item) => sum + convertCurrency(Number(item.price), item.currency ?? 'ETB', currency) * item.quantity,
    0
  )

  const discount = discountApplied ? subtotal * 0.1 : 0
  const total = subtotal - discount

  const formatPrice = (price: number, from: (typeof items)[number]['currency'] = 'ETB') => formatCurrency(convertCurrency(price, from ?? 'ETB', currency), currency)
  const getItemName = (item: (typeof items)[number]) => item.name

  const applyCoupon = () => {
    if (coupon.trim().toUpperCase() === 'SAVE10') {
      setDiscountApplied(true)
      setCouponMessage('success')
    } else {
      setDiscountApplied(false)
      setCouponMessage('invalid')
    }
  }

  const removeCoupon = () => {
    setDiscountApplied(false)
    setCoupon('')
    setCouponMessage('')
  }

  const handleClearCart = () => {
    const confirmed = window.confirm(
      t('cart.clearCartConfirmation')
    )

    if (confirmed) {
      clearCart()
      removeCoupon()
    }
  }

  return (
    <main className="min-h-screen bg-brand-ivory text-brand-black">
      <Navbar />

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">

        {/* Header */}
        <div className="mb-10 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
          <div>
            <p className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-brand-gold-strong">
              {t('cart.brand')}
            </p>

            <h1 className="text-3xl font-bold tracking-tight text-brand-navy sm:text-4xl">
              {t('cart.bagTitle')}
            </h1>

            <p className="mt-3 text-sm text-gray-500">
              {t('cart.review')}
            </p>
          </div>

          {items.length > 0 && (
            <button
              type="button"
              onClick={handleClearCart}
              className="flex items-center gap-2 self-start text-sm font-semibold text-gray-500 transition hover:text-red-600 sm:self-auto"
            >
              <Trash2 size={16} />
              {t('cart.clearCart')}
            </button>
          )}
        </div>

        {items.length === 0 ? (
          /* Empty Cart */
          <div className="rounded-2xl border border-gray-100 bg-white px-6 py-16 text-center shadow-sm">
            <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-brand-ivory">
              <ShoppingBag
                size={34}
                className="text-brand-gold-strong"
              />
            </div>

            <h2 className="text-2xl font-bold text-brand-navy">
              {t('cart.emptyTitle')}
            </h2>

            <p className="mx-auto mt-3 max-w-md text-sm leading-6 text-gray-500">
              {t('cart.emptyDescription')}
            </p>

            <Link
              to="/products"
              className="mt-8 inline-flex items-center gap-2 rounded-lg bg-brand-navy px-7 py-3 font-semibold text-white transition hover:bg-brand-black"
            >
              <ArrowLeft size={17} />
              {t('cart.exploreProducts')}
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3">

            {/* Products */}
            <div className="space-y-5 lg:col-span-2">

              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-brand-navy">
                  {t('cart.selectedItems')}
                </h2>

                <span className="rounded-full bg-white px-4 py-2 text-xs font-semibold text-gray-600">
                  {items.length} {t(items.length === 1 ? 'cart.product' : 'cart.products')}
                </span>
              </div>

              {items.map((item) => {
                const itemName = getItemName(item)
                return (
                <article
                  key={item.id}
                  className="group flex flex-col gap-5 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition hover:shadow-md sm:flex-row sm:items-center sm:p-5"
                >
                  {/* Image */}
                  <div className="h-44 w-full shrink-0 overflow-hidden rounded-xl bg-gray-100 sm:h-36 sm:w-32">
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={itemName}
                        onError={(event) => { event.currentTarget.src = '/catalog-image-placeholder.svg' }}
                        className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full items-center justify-center">
                        <ShoppingBag
                          size={32}
                          className="text-gray-400"
                        />
                      </div>
                    )}
                  </div>

                  {/* Product details */}
                  <div className="flex flex-1 flex-col justify-between gap-5">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-brand-gold-strong">
                        {t('cart.collection')}
                      </p>

                      <h3 className="mt-2 text-lg font-bold text-brand-navy">
                        {itemName}
                      </h3>

                      <p className="mt-2 text-sm text-gray-500">
                        {t('cart.unitPrice')}: {formatPrice(Number(item.price), item.currency)}
                      </p>
                    </div>

                    {/* Quantity and subtotal */}
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center rounded-lg border border-gray-200">
                        <button
                          type="button"
                          onClick={() => decreaseQuantity(item.id)}
                          aria-label={t('cart.decreaseItem', { name: itemName })}
                          className="p-2.5 text-brand-navy transition hover:bg-brand-ivory"
                        >
                          <Minus size={15} />
                        </button>

                        <span className="min-w-10 text-center text-sm font-bold">
                          {item.quantity}
                        </span>

                        <button
                          type="button"
                          onClick={() => increaseQuantity(item.id)}
                          disabled={item.maxStock !== undefined && item.quantity >= item.maxStock}
                          aria-label={t('cart.increaseItem', { name: itemName })}
                          className="p-2.5 text-brand-navy transition hover:bg-brand-ivory disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          <Plus size={15} />
                        </button>
                      </div>

                      <div className="text-right">
                        <p className="text-xs text-gray-400">
                          {t('cart.itemTotal')}
                        </p>

                        <p className="font-bold text-brand-gold-strong">
                          {formatPrice(
                            Number(item.price) * item.quantity, item.currency
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Remove */}
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.id)}
                    aria-label={t('cart.removeItem', { name: itemName })}
                    className="self-end rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600 sm:self-start"
                  >
                    <Trash2 size={19} />
                  </button>
                </article>
                )
              })}

              <Link
                to="/products"
                className="inline-flex items-center gap-2 py-3 text-sm font-semibold text-brand-navy transition hover:text-brand-gold-strong"
              >
                <ArrowLeft size={16} />
                {t('cart.continueShopping')}
              </Link>
            </div>

            {/* Summary */}
            <aside className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm lg:sticky lg:top-6">

              <h2 className="text-xl font-bold text-brand-navy">
                {t('cart.orderSummary')}
              </h2>
              {catalogSync.status === 'loading' && <p role="status" className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-700">{t('databaseProducts.refreshing')}</p>}
              {catalogSync.status === 'error' && <div role="alert" className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-800">{catalogSync.error} {t('databaseProducts.cartBlocked')}</div>}

              <p className="mt-2 text-sm text-gray-500">
                {t('cart.purchaseDetails')}
              </p>

              {/* Price calculation */}
              <div className="mt-7 space-y-4 border-b border-gray-100 pb-6 text-sm">
                <div className="flex justify-between text-gray-600">
                  <span>{t('common.subtotal')}</span>
                  <span>{formatPrice(subtotal)}</span>
                </div>

                <div className="flex justify-between text-gray-600">
                  <span>{t('products.title')}</span>
                  <span>{items.length}</span>
                </div>

                {discountApplied && (
                  <div className="flex justify-between font-semibold text-green-700">
                    <span>{t('cart.couponDiscount')}</span>
                    <span>-{formatPrice(discount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-gray-600">
                  <span>{t('cart.delivery')}</span>
                  <span className="font-medium text-brand-gold-strong">
                    {t('cart.calculatedAtCheckout')}
                  </span>
                </div>
              </div>

              {/* Coupon */}
              <div className="border-b border-gray-100 py-6">
                <label className="mb-3 flex items-center gap-2 text-sm font-semibold text-brand-navy">
                  <Tag size={16} />
                  {t('cart.discountCode')}
                </label>

                <div className="flex gap-2">
                  <input
                    type="text"
                    value={coupon}
                    onChange={(event) => setCoupon(event.target.value)}
                    disabled={discountApplied}
                    placeholder={t('cart.couponPlaceholder')}
                    className="min-w-0 flex-1 rounded-lg border border-gray-200 px-3 py-3 text-sm outline-none transition focus:border-brand-gold-strong"
                  />

                  <button
                    type="button"
                    onClick={applyCoupon}
                    disabled={discountApplied || !coupon.trim()}
                    className="rounded-lg bg-brand-navy px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-black disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {t('cart.apply')}
                  </button>
                </div>

                {couponMessage && (
                  <p className={`mt-3 text-xs ${
                    discountApplied ? 'text-green-700' : 'text-red-600'
                  }`}>
                    {t(couponMessage === 'success' ? 'cart.couponSuccess' : 'cart.couponInvalid')}
                  </p>
                )}

                {discountApplied && (
                  <button
                    type="button"
                    onClick={removeCoupon}
                    className="mt-2 text-xs font-semibold text-red-600 hover:underline"
                  >
                    {t('cart.removeCoupon')}
                  </button>
                )}
              </div>

              {/* Total */}
              <div className="flex items-center justify-between py-6">
                <span className="font-bold text-brand-navy">
                  {t('cart.estimatedTotal')}
                </span>

                <span className="text-2xl font-bold text-brand-gold-strong">
                  {formatPrice(total)}
                </span>
              </div>
              <p className="mb-4 text-xs leading-5 text-gray-500">{t('currency.rateNotice')}</p>

              {catalogSync.status === 'ready' ? <Link to="/checkout" className="flex w-full items-center justify-center rounded-lg bg-brand-navy px-5 py-4 text-center font-bold text-white transition hover:bg-brand-black">{t('cart.checkout')}</Link> : <button type="button" disabled className="flex w-full cursor-not-allowed items-center justify-center rounded-lg bg-slate-300 px-5 py-4 text-center font-bold text-slate-600">{t('cart.checkout')}</button>}

              {/* Trust information */}
              <div className="mt-6 space-y-4 border-t border-gray-100 pt-5">
                <div className="flex items-center gap-3 text-xs text-gray-500">
                  <ShieldCheck
                    size={19}
                    className="shrink-0 text-brand-gold-strong"
                  />
                  {t('cart.secureCheckout')}
                </div>

                <div className="flex items-center gap-3 text-xs text-gray-500">
                  <Truck
                    size={19}
                    className="shrink-0 text-brand-gold-strong"
                  />
                  {t('cart.deliveryDetails')}
                </div>

                <div className="flex items-center gap-3 text-xs text-gray-500">
                  <ShoppingBag
                    size={19}
                    className="shrink-0 text-brand-gold-strong"
                  />
                  {t('cart.cartSaved')}
                </div>
              </div>
            </aside>
          </div>
        )}
      </section>
    </main>
  )
}

export default Cart
