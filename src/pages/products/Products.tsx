import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from '../../components/layout/Navbar'
import {
  products,
  type Product,
  type ProductCategory,
} from '../../data/products'
import {
  getCategoryName,
  getProductDescription,
  getProductName,
} from '../../i18n/catalog'
import useCurrencyStore, { type Currency } from '../../features/currency/currencyStore'
import { formatUsdPrice } from '../../features/currency/currency'

const collections: {
  category: ProductCategory
  href: string
  label: string
  description: string
  image: string
  title?: string
}[] = [
  {
    category: 'Traditional Elegance',
    href: '/products/traditional-elegance',
    label: 'FASHION COLLECTION',
    description: 'Discover our beautiful Habesha collection.',
    image: '/images/dress-crimson-trim.jpg',
  },
  {
    category: 'Classic White Sneakers',
    href: '/products/classic-white-sneakers',
    label: 'FASHION COLLECTION',
    description: 'Explore classic everyday sneakers.',
    image: '/image7/photo_2026-11-25_15-01-37.jpg',
  },
  {
    category: 'Classic Casual Jacket',
    href: '/products/classic-casual-jacket',
    label: 'FASHION COLLECTION',
    description: 'Find a jacket for comfortable everyday wear.',
    image: '/image%206/photo_2026-11-25_15-02-15.jpg',
  },
  {
    category: 'Modern Cookware Set',
    href: '/products/modern-cookware-set',
    label: 'KITCHEN COLLECTION',
    description: 'Browse cookware for your everyday kitchen.',
    image: '/image%205/photo_2026-11-25_15-02-45.jpg',
  },
  {
    category: 'Kitchen Utensil Set',
    href: '/products/kitchen-utensil-set',
    label: 'KITCHEN COLLECTION',
    description: 'Explore useful tools for everyday cooking.',
    image: '/images4/photo_2026-11-25_15-03-16.jpg',
  },
  {
    category: 'Modern Living Room Sofa',
    href: '/products/modern-living-room-sofa',
    label: 'FURNITURE COLLECTION',
    description: 'Find a comfortable sofa for your living room.',
    image: '/images3/photo_2026-11-25_15-03-47.jpg',
  },
  {
    category: 'Minimalist Wooden Chair',
    href: '/products/minimalist-wooden-chair',
    label: 'FURNITURE COLLECTION',
    description: 'Discover modern chairs with warm wooden details.',
    image: '/images2/photo_2026-11-25_15-04-16.jpg',
  },
  {
    category: 'Modern Wall Decoration',
    href: '/products/modern-wall-decoration',
    label: 'HOME DECOR COLLECTION',
    description: 'Add a modern accent to your walls.',
    image: '/images1/photo_2026-11-25_15-04-39.jpg',
  },
  {
    category: 'Home Decoration',
    href: '/products/decorative-gold-lamp',
    label: 'LIGHTING COLLECTION',
    title: 'Lighting Collection',
    description: 'Browse lamps, chandeliers, and wall lighting.',
    image: '/image9/photo_2026-11-30_14-18-51.jpg',
  },
  {
    category: 'Beauty & Personal Care',
    href: '/products/beauty-makeup-set',
    label: 'BEAUTY COLLECTION',
    title: 'Beauty & Personal Care',
    description: 'Browse makeup and skincare collections.',
    image: '/p1/photo_2026-11-30_14-17-25.jpg',
  },
]

function renderProductCards(productList: Product[], t: ReturnType<typeof useTranslation>['t'], currency: Currency) {
  return productList.map((product) => (
    <article
      key={product.id}
      className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
    >
      <img
        src={product.image}
        alt={getProductName(product)}
        className="h-52 w-full bg-gray-100 object-cover"
      />

      <div className="p-5">
        <p className="text-sm font-medium text-brand-gold-strong">
          {getCategoryName(product.category)}
        </p>
        <h3 className="mt-2 text-lg font-bold text-brand-black">
          {getProductName(product)}
        </h3>
        <p className="mt-2 text-sm text-gray-700">{getProductDescription(product)}</p>
        <p className="mt-3 text-xl font-bold text-brand-gold-strong">
          {formatUsdPrice(product.price, currency)}
        </p>
        <Link
          to={`/products/${product.id}`}
          className="mt-5 block rounded-lg bg-brand-navy px-4 py-3 text-center font-semibold text-white hover:bg-brand-black"
        >
          {t('common.viewProduct')}
        </Link>
      </div>
    </article>
  ))
}

function Products() {
  const { t } = useTranslation()
  const currency = useCurrencyStore((state) => state.currency)
  const [searchParams, setSearchParams] = useSearchParams()
  const search = searchParams.get('search') ?? ''
  const category = searchParams.get('category') ?? 'All'
  const sort = searchParams.get('sort') ?? 'default'
  const categories = [...new Set(products.map((product) => product.category))].sort()
  const filteredProducts = products
    .filter((product) => {
      const matchesSearch = `${getProductName(product)} ${product.category} ${getProductDescription(product)}`
        .toLocaleLowerCase()
        .includes(search.trim().toLocaleLowerCase())
      return matchesSearch && (category === 'All' || product.category === category)
    })
    .sort((a, b) => {
      if (sort === 'price-low') return a.price - b.price
      if (sort === 'price-high') return b.price - a.price
      if (sort === 'name-az') return getProductName(a).localeCompare(getProductName(b))
      if (sort === 'name-za') return getProductName(b).localeCompare(getProductName(a))
      return 0
    })

  function updateFilter(key: 'search' | 'category' | 'sort', value: string) {
    const next = new URLSearchParams(searchParams)
    if (!value || (key === 'category' && value === 'All') || (key === 'sort' && value === 'default')) next.delete(key)
    else next.set(key, value)
    setSearchParams(next, { replace: true })
  }

  return (
    <main className="min-h-screen bg-brand-ivory text-brand-black">
      <Navbar />

      <section className="mx-auto max-w-7xl px-6 py-12">
        <div className="mb-10">
          <p className="font-semibold text-brand-gold-strong">{t('products.collectionEyebrow')}</p>
          <h1 className="mt-2 text-4xl font-bold text-brand-navy">
            {t('home.exploreProducts')}
          </h1>
          <p className="mt-3 text-gray-700">
            {t('products.description')}
          </p>
        </div>

        <h2 className="mb-8 text-2xl font-bold text-brand-navy">
          {t('products.shopByCollection')}
        </h2>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {collections.map((collection) => (
            <Link
              key={collection.category}
              to={collection.href}
              className="group flex h-full flex-col overflow-hidden rounded-2xl border border-brand-gold-strong/30 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg"
            >
              <img
                src={collection.image}
                alt={getCategoryName(collection.category)}
                className="h-72 w-full object-cover object-top"
              />
              <div className="flex flex-1 flex-col p-6">
                <p className="font-semibold tracking-widest text-brand-gold-strong">
                  {t('products.collectionBadge')}
                </p>
                <h3 className="mt-2 text-2xl font-bold text-brand-navy group-hover:text-brand-gold-strong">
                  {collection.category === 'Home Decoration'
                    ? t('products.lightingCollection')
                    : getCategoryName(collection.category)}
                </h3>
                <p className="mt-2 text-gray-700">
                  {t('products.collectionDescription', {
                    category: getCategoryName(collection.category),
                  })}
                </p>
                <span className="mt-auto inline-block rounded-lg bg-brand-navy px-5 py-3 text-center font-semibold text-white group-hover:bg-brand-black">
                  {t('products.viewCollection')}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-6 pb-12" id="product-catalog">
        <h2 className="mb-5 text-2xl font-bold text-brand-navy">{t('products.moreProducts')}</h2>
        <div className="mb-6 grid grid-cols-1 gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:grid-cols-2 lg:grid-cols-3">
          <input
            type="search"
            value={search}
            onChange={(event) => updateFilter('search', event.target.value)}
            placeholder={t('products.searchPlaceholder')}
            aria-label={t('products.searchPlaceholder')}
            className="min-w-0 rounded-lg border border-gray-300 bg-white px-4 py-3"
          />
          <select value={categories.includes(category as ProductCategory) ? category : 'All'} onChange={(event) => updateFilter('category', event.target.value)} aria-label={t('products.category')} className="rounded-lg border border-gray-300 bg-white px-4 py-3">
            <option value="All">{t('products.allCategories')}</option>
            {categories.map((name) => <option key={name} value={name}>{getCategoryName(name)}</option>)}
          </select>
          <select value={sort} onChange={(event) => updateFilter('sort', event.target.value)} aria-label={t('products.sortByPrice')} className="rounded-lg border border-gray-300 bg-white px-4 py-3">
            <option value="default">{t('products.defaultSorting')}</option>
            <option value="price-low">{t('products.priceLow')}</option>
            <option value="price-high">{t('products.priceHigh')}</option>
            <option value="name-az">{t('products.nameAz')}</option>
            <option value="name-za">{t('products.nameZa')}</option>
          </select>
        </div>
        <p className="mb-5 text-sm text-gray-700">{t('products.resultsCount', { count: filteredProducts.length })}</p>
        {filteredProducts.length ? (
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {renderProductCards(filteredProducts, t, currency)}
          </div>
        ) : (
          <div className="rounded-xl bg-white p-10 text-center">
            <h3 className="text-xl font-bold">{t('products.noProducts')}</h3>
            <p className="mt-2">{t('products.tryAnother')}</p>
            <button type="button" onClick={() => setSearchParams(new URLSearchParams(), { replace: true })} className="mt-5 rounded-lg bg-brand-navy px-6 py-3 font-semibold text-white">{t('products.resetFilters')}</button>
          </div>
        )}
      </section>
    </main>
  )
}

export default Products
