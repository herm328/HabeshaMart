import useCurrencyStore from '../../features/currency/currencyStore'
import { formatUsdPrice } from '../../features/currency/currency'
import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Minus, Plus, ShoppingCart } from 'lucide-react'

import Navbar from '../../components/layout/Navbar'
import Footer from '../../components/layout/Footer'
import useCartStore from '../../features/cart/cartStore'
import { beautyCollection, products } from '../../data/products'
import { getProductName, getSpecialCatalogText } from '../../i18n/catalog'

function BeautyItemDetails() {
  const { t } = useTranslation()
  const currency = useCurrencyStore((state) => state.currency)
  const { slug } = useParams()
  const item = beautyCollection.find((entry) => entry.slug === slug)
  const product = item?.productId
    ? products.find((entry) => entry.id === item.productId)
    : undefined
  const addToCart = useCartStore((state) => state.addToCart)
  const [quantity, setQuantity] = useState(1)
  const [added, setAdded] = useState(false)

  function handleAddToCart() {
    if (!item || !product) return

    for (let count = 0; count < quantity; count += 1) {
      addToCart({
        id: String(product.id),
        name: getProductName(product),
        price: product.price,
        image: item.image,
        source: 'preview',
      })
    }

    setAdded(true)
  }

  if (!item) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-brand-ivory px-6 py-20 text-center">
          <h1 className="text-3xl font-bold text-brand-navy">
            {t('common.productNotFound')}
          </h1>
          <Link
            to="/products/beauty-makeup-set"
            className="mt-6 inline-block rounded-lg bg-brand-navy px-6 py-3 text-white hover:bg-brand-black"
          >
            {t('products.backToBeauty')}
          </Link>
        </main>
        <Footer />
      </>
    )
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-brand-ivory px-6 py-12 text-brand-black">
        <div className="mx-auto max-w-6xl">
          <Link
            to="/products/beauty-makeup-set"
            className="font-semibold text-brand-navy hover:text-brand-gold-strong"
          >
            {t('products.backToBeauty')}
          </Link>

          <div className="mt-8 grid gap-8 md:grid-cols-2">
            <img
              src={item.image}
              alt={getSpecialCatalogText('beauty', item.slug, 'name', item.name)}
              className="w-full rounded-xl bg-white object-cover"
            />

            <section>
              <p className="font-semibold tracking-widest text-brand-gold-strong">
                {t('categories.beauty')}
              </p>
              <h1 className="mt-2 text-3xl font-bold text-brand-navy">
                {getSpecialCatalogText('beauty', item.slug, 'name', item.name)}
              </h1>
              <p className="mt-4 leading-7 text-gray-700">
                {getSpecialCatalogText('beauty', item.slug, 'description', item.description)}
              </p>

              <p className="mt-5 text-2xl font-bold text-brand-gold-strong">
                {product ? formatUsdPrice(product.price, currency) : t('common.priceNotProvided')}
              </p>
              {product && (
                <p className="mt-1 text-sm text-gray-600">
                  {t('products.samplePriceNotice')}
                </p>
              )}

              <dl className="mt-6 space-y-4 rounded-xl border border-gray-200 bg-white p-5">
                <div>
                  <dt className="font-semibold text-brand-navy">{t('common.size')}</dt>
                  <dd className="mt-1 text-gray-700">
                    {t('common.notProvided')}
                  </dd>
                </div>
                <div>
                  <dt className="font-semibold text-brand-navy">{t('products.exactColor')}</dt>
                  <dd className="mt-1 text-gray-700">{t('common.notProvided')}</dd>
                </div>
                <div>
                  <dt className="font-semibold text-brand-navy">
                    {t('products.productDetails')}
                  </dt>
                  <dd className="mt-1 text-gray-700">
                    {getSpecialCatalogText('beauty', item.slug, 'description', item.description)} {t('products.sellerDetailsNotice')}
                  </dd>
                </div>
              </dl>

              <section className="mt-6 rounded-xl border border-gray-200 bg-white p-5">
                <h2 className="font-bold text-brand-navy">
                  {t('common.selectedOptions')}
                </h2>
                <p className="mt-3 text-sm text-gray-700">
                  {t('common.color')}: <strong>{t('common.notProvided')}</strong>
                </p>
                <p className="mt-2 text-sm text-gray-700">
                  {t('common.size')}: <strong>{t('common.notProvided')}</strong>
                </p>
                {product && (
                  <div className="mt-4 flex w-fit items-center overflow-hidden rounded-lg border border-gray-300">
                    <button
                      type="button"
                      onClick={() =>
                        setQuantity((current) => Math.max(1, current - 1))
                      }
                      className="p-3 text-brand-navy hover:bg-gray-100"
                      aria-label={t('common.decreaseQuantity')}
                    >
                      <Minus size={18} />
                    </button>
                    <span className="min-w-12 text-center font-semibold">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      onClick={() => setQuantity((current) => current + 1)}
                      className="p-3 text-brand-navy hover:bg-gray-100"
                      aria-label={t('common.increaseQuantity')}
                    >
                      <Plus size={18} />
                    </button>
                  </div>
                )}
              </section>

              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!product}
                className="mt-6 flex w-full items-center justify-center gap-3 rounded-xl bg-brand-navy px-6 py-4 font-bold text-white transition hover:bg-brand-black disabled:cursor-not-allowed disabled:bg-gray-400"
              >
                <ShoppingCart size={20} />
                {t('common.addToCart')}
              </button>
              {!product && (
                <p className="mt-2 text-sm text-gray-600">
                  {t('products.priceRequired')}
                </p>
              )}
              {added && (
                <p role="status" className="mt-3 text-center font-semibold text-green-700">
                  {t('common.addedToCart')}
                </p>
              )}
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </>
  )
}

export default BeautyItemDetails
