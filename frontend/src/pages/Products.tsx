import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import { getProducts, type Product } from '../services/productApi'
import { getCategoryName } from '../i18n/catalog'
import type { ProductCategory } from '../data/products'
import { getCatalogProductImage } from '../services/catalogProductView'

const money = (amount: number) => new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB', maximumFractionDigits: 2 }).format(amount)
const collectionCards = [
  { category: 'Fashion & Clothing', image: '/images/73582.jpg' },
  { category: 'Kitchen Materials', image: '/image%205/photo_2026-11-25_15-02-45.jpg' },
  { category: 'Furniture', image: '/images3/photo_2026-11-25_15-03-47.jpg' },
  { category: 'Electronics', image: '/catalog-electronics.svg' },
  { category: 'Beauty & Personal Care', image: '/p1/photo_2026-11-30_14-17-25.jpg' },
  { category: 'Home Decoration', image: '/images1/photo_2026-11-25_15-04-39.jpg' },
  { category: 'Sports & Fitness', image: '/p/photo_2026-11-30_14-18-22.jpg' },
]

function Products() {
  const { t } = useTranslation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const search = searchParams.get('search') ?? ''
  const category = searchParams.get('category') ?? 'All'
  const sort = searchParams.get('sort') ?? 'default'

  async function loadCatalog() {
    setLoading(true)
    setError('')
    try { setProducts(await getProducts()) }
    catch (cause) { setError(cause instanceof Error ? cause.message : t('databaseProducts.loadError')) }
    finally { setLoading(false) }
  }

  useEffect(() => { void loadCatalog() }, [])

  const categories = useMemo(() => [...new Set(products.map((product) => product.category))].sort(), [products])
  useEffect(() => {
    if (loading || category === 'All' || !categories.includes(category)) return
    document.getElementById('catalog-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [category, loading, categories])

  const filtered = useMemo(() => products.filter((product) => {
    const matchesSearch = `${product.name} ${product.category} ${product.description ?? ''}`.toLocaleLowerCase().includes(search.trim().toLocaleLowerCase())
    return matchesSearch && (category === 'All' || !categories.includes(category) || product.category === category)
  }).sort((a, b) => {
    if (sort === 'price-low') return a.price - b.price
    if (sort === 'price-high') return b.price - a.price
    if (sort === 'name-az') return a.name.localeCompare(b.name)
    if (sort === 'name-za') return b.name.localeCompare(a.name)
    return a.id - b.id
  }), [products, search, category, categories, sort])

  function updateFilter(key: 'search' | 'category' | 'sort', value: string) {
    const next = new URLSearchParams(searchParams)
    if (value && value !== 'All' && value !== 'default') next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  function selectCollection(name: string) {
    updateFilter('category', name)
    window.setTimeout(() => document.getElementById('catalog-results')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  return <main className="min-h-screen bg-brand-ivory text-brand-black">
    <Navbar />
    <section className="mx-auto max-w-7xl px-6 py-12">
      <header className="mb-10">
        <p className="font-semibold text-brand-gold-strong">{t('products.collectionEyebrow')}</p>
        <h1 className="mt-2 text-4xl font-bold text-brand-navy">{category !== 'All' && categories.includes(category) ? getCategoryName(category as ProductCategory) : t('products.title')}</h1>
        <p className="mt-3 text-gray-700">{t('products.description')}</p>
        <p className="mt-2 text-sm text-gray-600">{t('products.catalogCurrencyNotice')}</p>
      </header>
      {(category === 'All' || !categories.includes(category)) && <section className="mb-12">
        <h2 className="mb-7 text-2xl font-bold text-brand-navy">{t('products.shopByCollection')}</h2>
        <div className="grid grid-cols-1 gap-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {collectionCards.map((collection) => (
            <article key={collection.category} className="group flex h-full flex-col overflow-hidden rounded-2xl border border-brand-gold-strong/30 bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-lg">
              <img src={collection.image} alt={getCategoryName(collection.category as ProductCategory)} onError={(event) => { event.currentTarget.src = '/catalog-image-placeholder.svg' }} className="h-64 w-full bg-gray-100 object-cover object-top" />
              <div className="flex flex-1 flex-col p-5">
                <p className="font-semibold tracking-widest text-brand-gold-strong">{t('products.collectionBadge')}</p>
                <h3 className="mt-2 text-xl font-bold text-brand-navy group-hover:text-brand-gold-strong">{getCategoryName(collection.category as ProductCategory)}</h3>
                <p className="mt-2 text-sm text-gray-700">{t('products.collectionDescription', { category: getCategoryName(collection.category as ProductCategory) })}</p>
                <button type="button" onClick={() => selectCollection(collection.category)} className="mt-5 inline-block rounded-lg bg-brand-navy px-5 py-3 text-center font-semibold text-white group-hover:bg-brand-black">{t('products.viewCollection')}</button>
              </div>
            </article>
          ))}
        </div>
      </section>}
      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <input value={search} onChange={(event) => updateFilter('search', event.target.value)} placeholder={t('products.searchPlaceholder')} className="rounded-lg border border-gray-300 bg-white px-4 py-3" />
        <select value={categories.includes(category) ? category : 'All'} onChange={(event) => updateFilter('category', event.target.value)} className="rounded-lg border border-gray-300 bg-white px-4 py-3">
          <option value="All">{t('products.allCategories')}</option>{categories.map((name) => <option key={name} value={name}>{getCategoryName(name as ProductCategory)}</option>)}
        </select>
        <select value={sort} onChange={(event) => updateFilter('sort', event.target.value)} className="rounded-lg border border-gray-300 bg-white px-4 py-3">
          <option value="default">{t('products.defaultSorting')}</option><option value="price-low">{t('products.priceLow')}</option><option value="price-high">{t('products.priceHigh')}</option><option value="name-az">{t('products.nameAz')}</option><option value="name-za">{t('products.nameZa')}</option>
        </select>
      </div>
      {loading ? <p role="status" className="py-12 text-center">Loading current catalog…</p> : error ? <div role="alert" className="rounded-xl bg-white p-8 text-center"><p>{error}</p><button onClick={() => void loadCatalog()} className="mt-4 rounded-lg bg-brand-navy px-5 py-3 font-semibold text-white">Try again</button></div> : <>
        <div id="catalog-results" className="scroll-mt-24">
        <p className="mb-5 text-sm text-gray-700">{t('products.resultsCount', { count: filtered.length })}</p>
        {!filtered.length ? <div className="rounded-xl bg-white p-10 text-center"><h2 className="text-xl font-bold">{t('products.noProducts')}</h2><p className="mt-2">{t('products.tryAnother')}</p><button onClick={() => setSearchParams(new URLSearchParams(), { replace: true })} className="mt-5 rounded-lg bg-brand-navy px-6 py-3 font-semibold text-white">{t('products.resetFilters')}</button></div> : <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {filtered.map((product) => <article key={product.id} className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <img src={getCatalogProductImage(product)} alt={product.name} loading="lazy" onError={(event) => { event.currentTarget.src = '/catalog-image-placeholder.svg' }} className="h-52 w-full bg-gray-100 object-cover" />
            <div className="p-5"><p className="text-sm font-medium text-brand-gold-strong">{getCategoryName(product.category as ProductCategory)}</p><h2 className="mt-2 text-lg font-bold">{product.name}</h2><p className="mt-3 text-xl font-bold text-brand-gold-strong">{money(product.price * (1 - product.discount / 100))}</p>{product.discount > 0 && <p className="text-sm text-gray-500 line-through">{money(product.price)}</p>}<p className="mt-2 text-sm text-gray-600">{product.stock > 0 ? t('products.stockCount', { count: product.stock }) : t('products.outOfStock')}</p><Link to={`/products/${product.id}`} className="mt-5 block rounded-lg bg-brand-navy px-4 py-3 text-center font-semibold text-white">{t('common.viewProduct')}</Link></div>
          </article>)}
        </div>}
        </div>
      </>}
    </section>
    <Footer />
  </main>
}

export default Products
