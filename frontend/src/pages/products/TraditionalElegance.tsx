import useCurrencyStore from '../../features/currency/currencyStore'
import { formatUsdPrice } from '../../features/currency/currency'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from '../../components/layout/Navbar'
import Footer from '../../components/layout/Footer'
import { products } from '../../data/products'
import { getProductDescription, getProductName } from '../../i18n/catalog'

function TraditionalElegance() {
  const { t } = useTranslation()
  const currency = useCurrencyStore((state) => state.currency)
  const dresses = products.filter(
    (product) => product.category === 'Traditional Elegance',
  )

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
              {t('categories.traditionalElegance')}
            </h1>
            <p className="mt-3 text-gray-700">
              {t('products.collectionDescription', {
                category: t('categories.traditionalElegance'),
              })}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {dresses.map((dress) => (
              <article
                key={dress.id}
                className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
              >
                <img
                  src={dress.image}
                  alt={getProductName(dress)}
                  className="h-72 w-full bg-gray-100 object-cover object-top"
                />
                <div className="p-5">
                  <h2 className="text-lg font-bold text-brand-black">
                    {getProductName(dress)}
                  </h2>
                  <p className="mt-2 text-gray-700">{getProductDescription(dress)}</p>
                  <p className="mt-3 text-xl font-bold text-brand-gold-strong">
                    `${formatUsdPrice(dress.price, currency)}`
                  </p>
                  <Link
                    to={`/products/${dress.id}`}
                    className="mt-5 block rounded-lg bg-brand-navy px-4 py-3 text-center font-semibold text-white hover:bg-brand-black"
                  >
                    {t('common.viewProduct')}
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </main>

      <Footer />
    </>
  )
}

export default TraditionalElegance
