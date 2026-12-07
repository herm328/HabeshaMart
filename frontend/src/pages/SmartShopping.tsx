import { Camera, MessageCircle, Sparkles } from 'lucide-react'
import ShoppingDiscovery from '../components/discovery/ShoppingDiscovery'
import Footer from '../components/layout/Footer'
import Navbar from '../components/layout/Navbar'
import { useTranslation } from 'react-i18next'

function SmartShopping() {
  const { t } = useTranslation()

  return (
    <main className="min-h-screen bg-[#F7F7F5] text-[#172033]">
      <Navbar />

      <section className="px-5 pb-2 pt-10 sm:px-8 sm:pt-14">
        <div className="mx-auto max-w-7xl rounded-2xl bg-[#14243A] px-6 py-10 text-white sm:px-10 sm:py-14">
          <p className="mb-3 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-[#D9B66F]">
            <Sparkles size={16} />
            {t('smartShop.title')}
          </p>
          <h1 className="max-w-3xl text-3xl font-bold sm:text-5xl">
            {t('smartShop.headline')}
          </h1>
          <p className="mt-4 max-w-2xl leading-7 text-gray-300">
            {t('smartShop.description')}
          </p>
          <div className="mt-6 flex flex-wrap gap-3 text-sm font-semibold text-[#F2D99F]">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2">
              <MessageCircle size={16} /> {t('smartShop.recommendations')}
            </span>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-4 py-2">
              <Camera size={16} /> {t('smartShop.visualSearch')}
            </span>
          </div>
        </div>
      </section>

      <ShoppingDiscovery />
      <Footer />
    </main>
  )
}

export default SmartShopping
