import useCurrencyStore from '../../features/currency/currencyStore'
import { formatUsdPrice } from '../../features/currency/currency'

import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

import Navbar from '../../components/layout/Navbar'
import Footer from '../../components/layout/Footer'
import { lightingCollection, products } from '../../data/products'
import useCartStore from '../../features/cart/cartStore'
import { getProductDescription, getProductName, getSpecialCatalogText } from '../../i18n/catalog'

function DecorativeGoldFloorLamp() {
  const { t } = useTranslation()
  const currency = useCurrencyStore((state) => state.currency)
  const addToCart = useCartStore((state) => state.addToCart)
  const [addedProductId, setAddedProductId] = useState<number | null>(null)

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-brand-ivory px-6 py-12 text-brand-black">
        <div className="mx-auto max-w-7xl">
          <Link
            to="/products"
            className="font-semibold text-brand-navy hover:text-brand-gold-strong"
          >
            {t('common.backToProducts')}
          </Link>

          <div className="my-8">
            <p className="font-semibold tracking-widest text-brand-gold-strong">
              {t('products.collectionBadge')}
            </p>

            <h1 className="mt-2 text-4xl font-bold text-brand-navy">
              {t('products.lightingCollection')}
            </h1>

            <p className="mt-3 max-w-2xl text-gray-600">
              {t('products.lightingDescription')}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {lightingCollection.map((item) => {
              const product = item.productId
                ? products.find((entry) => entry.id === item.productId)
                : undefined

              return (
                <article
                  key={item.image}
                  className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
                >
                  <img
                    src={item.image}
                    alt={getSpecialCatalogText('lighting', item.slug, 'name', item.name)}
                    loading="lazy"
                    className="h-72 w-full bg-gray-100 object-cover"
                  />

                  <div className="p-5">
                    <h2 className="text-lg font-bold text-brand-black">
                      {getSpecialCatalogText('lighting', item.slug, 'name', item.name)}
                    </h2>
                    <p className="mt-2 text-gray-700">
                      {product ? getProductDescription(product) : getSpecialCatalogText('lighting', item.slug, 'description', item.description)}
                    </p>
                    <p className="mt-3 text-xl font-bold text-brand-gold-strong">
                      {product
                        ? `${t('products.sampleCatalogPrice')}: ${formatUsdPrice(product.price, currency)}`
                        : t('common.priceNotProvided')}
                    </p>
                    <button
                      type="button"
                      disabled={!product}
                      onClick={() => {
                        if (!product) return

                        addToCart({
                          id: String(product.id),
                          name: getProductName(product),
                          price: product.price,
                          image: item.image,
                          source: 'preview',
                        })
                        setAddedProductId(product.id)
                      }}
                      className="mt-4 w-full rounded-lg bg-brand-navy px-4 py-3 text-center font-semibold text-white hover:bg-brand-black disabled:cursor-not-allowed disabled:bg-gray-400"
                    >
                      {t('common.addToCart')}
                    </button>
                    {!product && (
                      <p className="mt-2 text-sm text-gray-600">
                        {t('products.priceRequired')}
                      </p>
                    )}
                    {product && addedProductId === product.id && (
                      <p role="status" className="mt-2 text-sm text-green-700">
                        {t('common.addedToCart')} <Link to="/cart" className="font-semibold underline">{t('common.viewCart')}</Link>
                      </p>
                    )}
                    <Link
                      to={`/products/lighting-item/${item.slug}`}
                      className="mt-5 block rounded-lg bg-brand-navy px-4 py-3 text-center font-semibold text-white hover:bg-brand-black"
                    >
                      {t('common.viewProduct')}
                    </Link>
                  </div>
                </article>
              )
            })}
          </div>
        </div>
      </main>

      <Footer />
    </>
  )
}

export default DecorativeGoldFloorLamp
