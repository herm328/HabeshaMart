
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import {
  ArrowRight,
  Search,
  ShieldCheck,
  Truck,
  Headphones,
  Star,
  ShoppingBag,
  Sparkles,
} from 'lucide-react'

const categories = [
  {
    key: 'fashion',
    name: 'Fashion & Clothing',
    image: '/images/73582.jpg',
  },
  {
    key: 'kitchen',
    name: 'Kitchen Materials',
    image: '/image%205/photo_2026-11-25_15-02-45.jpg',
  },
  {
    key: 'furniture',
    name: 'Furniture',
    image: '/images3/photo_2026-11-25_15-03-47.jpg',
  },
  {
    key: 'electronics',
    name: 'Electronics',
    image: '/catalog-electronics.svg',
  },
  {
    key: 'beauty',
    name: 'Beauty & Personal Care',
    image: '/p1/photo_2026-11-30_14-17-25.jpg',
  },
  {
    key: 'homeDecor',
    name: 'Home Decoration',
    image: '/images1/photo_2026-11-25_15-04-39.jpg',
  },
  {
    key: 'sports',
    name: 'Sports & Fitness',
    image: '/p/photo_2026-11-30_14-18-22.jpg',
  },
]

function Home() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [heroVideoReady, setHeroVideoReady] = useState(false)
  const [search, setSearch] = useState('')

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    const keyword = search.trim()

    if (!keyword) return

    navigate(`/products?search=${encodeURIComponent(keyword)}`)
  }

  const handleCategory = (category: string) => {
    navigate(`/products?category=${encodeURIComponent(category)}`)
  }

  return (
    <main className="min-h-screen bg-[#F7F7F5] text-[#172033]">
      <Navbar />

      {/* HERO */}
      <section className="px-4 pb-10 pt-5 sm:px-6 lg:px-10">
        <div className="relative mx-auto grid max-w-7xl overflow-hidden rounded-2xl bg-[#14243A] lg:min-h-[570px] lg:grid-cols-2">

          <div className="relative z-10 flex flex-col justify-center px-6 py-14 sm:px-12 lg:px-16 lg:py-20">

            <div className="mb-6 flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em] text-[#D9B66F]">
              <Sparkles size={17} />
              {t('home.welcome')}
            </div>

            <h1 className="max-w-xl text-4xl font-bold leading-tight text-white sm:text-5xl lg:text-[58px]">
              {t('home.heroLineOne')}
              <span className="mt-2 block text-[#D9B66F]">
                {t('home.heroLineTwo')}
              </span>
            </h1>

            <p className="mt-6 max-w-lg text-base leading-8 text-gray-300">
              {t('home.description')}
            </p>

            {/* WORKING SEARCH FORM */}
            <form
              onSubmit={handleSearch}
              className="mt-8 flex max-w-xl overflow-hidden rounded-lg bg-white p-1.5 shadow-lg"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3 px-3">
                <Search size={20} className="shrink-0 text-gray-400" />

                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={t('home.searchPlaceholder')}
                  className="w-full min-w-0 py-3 text-sm text-gray-800 outline-none placeholder:text-gray-400"
                  aria-label={t('home.search')}
                />
              </div>

              <button
                type="submit"
                className="rounded-md bg-[#D9B66F] px-5 py-3 font-bold text-[#14243A] transition hover:bg-[#E9CB8D]"
              >
                {t('home.search')}
              </button>
            </form>

            <div className="mt-7 flex flex-wrap gap-4">
              <Link
                to="/products"
                className="inline-flex items-center gap-3 rounded-md bg-[#D9B66F] px-7 py-4 font-bold text-[#14243A] transition hover:bg-white"
              >
                {t('home.exploreProducts')}
                <ArrowRight size={19} />
              </Link>

              <Link
                to="/trust"
                className="inline-flex items-center rounded-md border border-white/40 px-7 py-4 font-semibold text-white transition hover:bg-white hover:text-[#14243A]"
              >
                {t('home.aboutStore')}
              </Link>
            </div>

            <div className="mt-8 flex items-center gap-2 text-sm text-gray-300">
              <ShoppingBag size={18} className="text-[#D9B66F]" />
              {t('home.tagline')}
            </div>
          </div>

          {/* HERO VIDEO */}
          <div className="relative aspect-video overflow-hidden lg:self-center">
            <img src="/images/73579.jpg" alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-cover" />
            <video
              autoPlay
              muted
              loop
              playsInline
              preload="metadata"
              poster="/images/73579.jpg"
              onPlaying={() => setHeroVideoReady(true)}
              aria-label={t('home.videoAlt')}
              className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${heroVideoReady ? 'opacity-100' : 'opacity-0'}`}
            >
              <source src="/videos/habesham-banner.mp4" type="video/mp4" />
              {t('common.videoUnsupported')}
            </video>
            <div className="absolute inset-0 bg-gradient-to-r from-[#14243A]/50 via-transparent to-transparent" />
          </div>
        </div>
      </section>

      {/* STORE INFORMATION */}
      <section className="mx-auto grid max-w-7xl grid-cols-1 gap-4 px-5 py-5 sm:grid-cols-3 sm:px-8">

        <Link
          to="/trust"
          className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 transition hover:border-[#C7A35D] hover:shadow-md"
        >
          <ShieldCheck size={32} className="shrink-0 text-[#B18A42]" />
          <div>
            <h3 className="font-bold">{t('home.shoppingInfo')}</h3>
            <p className="mt-1 text-sm text-gray-500">
              {t('home.shoppingInfoDescription')}
            </p>
          </div>
          <ArrowRight size={17} className="ml-auto text-gray-400" />
        </Link>

        <Link
          to="/trust"
          className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 transition hover:border-[#C7A35D] hover:shadow-md"
        >
          <Truck size={32} className="shrink-0 text-[#B18A42]" />
          <div>
            <h3 className="font-bold">{t('home.deliveryInfo')}</h3>
            <p className="mt-1 text-sm text-gray-500">
              {t('home.deliveryInfoDescription')}
            </p>
          </div>
          <ArrowRight size={17} className="ml-auto text-gray-400" />
        </Link>

        <Link
          to="/reviews"
          className="flex items-center gap-4 rounded-xl border border-gray-200 bg-white p-5 transition hover:border-[#C7A35D] hover:shadow-md"
        >
          <Headphones size={32} className="shrink-0 text-[#B18A42]" />
          <div>
            <h3 className="font-bold">{t('home.customerFeedback')}</h3>
            <p className="mt-1 text-sm text-gray-500">
              {t('home.customerFeedbackDescription')}
            </p>
          </div>
          <ArrowRight size={17} className="ml-auto text-gray-400" />
        </Link>
      </section>

      {/* CATEGORY COLLECTIONS */}
      <section className="mx-auto max-w-7xl px-5 py-16 sm:px-8 lg:py-20">

        <div className="mb-10 flex flex-wrap items-end justify-between gap-5">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-[#A47D3D]">
              {t('home.collectionsLabel')}
            </p>

            <h2 className="text-3xl font-bold text-[#14243A] sm:text-4xl">
              {t('home.categoriesTitle')}
            </h2>

            <p className="mt-3 max-w-xl leading-7 text-gray-500">
              {t('home.categoriesDescription')}
            </p>
          </div>

          <Link
            to="/products"
            className="inline-flex items-center gap-2 font-bold text-[#A47D3D] transition hover:text-[#14243A]"
          >
            {t('home.viewAllProducts')}
            <ArrowRight size={18} />
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {categories.map((category) => (
            <button
              type="button"
              key={category.key}
              onClick={() => handleCategory(category.name)}
              className="group overflow-hidden rounded-xl border border-gray-200 bg-white text-left transition duration-300 hover:-translate-y-1 hover:border-[#C7A35D] hover:shadow-xl"
            >
              <div className="relative h-60 overflow-hidden">
                <img
                  src={category.image}
                  alt={t(`categories.${category.key}`)}
                  loading="lazy"
                  onError={(event) => { event.currentTarget.src = '/catalog-image-placeholder.svg' }}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />

                <div className="absolute inset-0 bg-black/10 transition group-hover:bg-black/30" />

                <span className="absolute bottom-4 left-4 rounded-md bg-white px-4 py-2 text-sm font-bold text-[#14243A]">
                  {t('home.explore')}
                </span>
              </div>

              <div className="p-5">
                <div className="flex items-center justify-between gap-3">
                  <h3 className="font-bold text-[#14243A]">
                    {t(`categories.${category.key}`)}
                  </h3>

                  <ArrowRight
                    size={19}
                    className="shrink-0 text-[#A47D3D] transition group-hover:translate-x-1"
                  />
                </div>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {t(`categories.${category.key}Description`)}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* SHOPPING CALL TO ACTION */}
      <section className="px-5 pb-16 sm:px-8">
        <div className="mx-auto max-w-7xl overflow-hidden rounded-2xl bg-[#14243A] px-6 py-14 text-center sm:px-12">

          <Star size={34} className="mx-auto mb-5 text-[#D9B66F]" />

          <p className="mb-3 text-sm font-bold uppercase tracking-[0.2em] text-[#D9B66F]">
            {t('home.ctaEyebrow')}
          </p>

          <h2 className="text-3xl font-bold text-white sm:text-4xl">
            {t('home.ctaTitle')}
          </h2>

          <p className="mx-auto mt-4 max-w-2xl leading-7 text-gray-300">
            {t('home.ctaDescription')}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link
              to="/products"
              className="rounded-md bg-[#D9B66F] px-7 py-3.5 font-bold text-[#14243A] transition hover:bg-white"
            >
              {t('home.startShopping')}
            </Link>

            <Link
              to="/reviews"
              className="rounded-md border border-white/40 px-7 py-3.5 font-semibold text-white transition hover:bg-white hover:text-[#14243A]"
            >
              {t('home.customerReviews')}
            </Link>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  )
}

export default Home
