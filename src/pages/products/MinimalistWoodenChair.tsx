import useCurrencyStore from '../../features/currency/currencyStore'
import { formatUsdPrice } from '../../features/currency/currency'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from '../../components/layout/Navbar'
import Footer from '../../components/layout/Footer'
import { products } from '../../data/products'
import { getProductDescription, getProductName } from '../../i18n/catalog'

function MinimalistWoodenChair() {
  const { t } = useTranslation()
  const currency = useCurrencyStore((state) => state.currency)
  const chairs = products.filter(
    (product) => product.category === 'Minimalist Wooden Chair',
  )

  if (chairs.length === 0) {
    return (
      <>
        <Navbar />
        <main className="min-h-screen bg-brand-ivory px-6 py-20 text-center">
          <h1 className="text-3xl font-bold text-brand-navy">
            {t('common.productsNotFound')}
          </h1>
          <Link
            to="/products"
            className="mt-6 inline-block rounded-lg bg-brand-navy px-6 py-3 text-white hover:bg-brand-black"
          >
            {t('common.backToProducts')}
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
              {t('categories.chairs')}
            </h1>
          </div>

          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3">
            {chairs.map((chair) => (
              <article
                key={chair.id}
                className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
              >
                <img
                  src={chair.image}
                  alt={getProductName(chair)}
                  className="h-72 w-full bg-gray-100 object-cover"
                />
                <div className="p-5">
                  <h2 className="text-lg font-bold text-brand-black">
                    {getProductName(chair)}
                  </h2>
                  <p className="mt-2 text-gray-700">{getProductDescription(chair)}</p>
                  <p className="mt-3 text-xl font-bold text-brand-gold-strong">
                    `${formatUsdPrice(chair.price, currency)}`
                  </p>
                  <Link
                    to={`/products/${chair.id}`}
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

export default MinimalistWoodenChair
