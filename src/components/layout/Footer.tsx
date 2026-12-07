
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'

function Footer() {
  const { t } = useTranslation()

  return (
    <footer className="border-t border-gray-700 bg-brand-black">
      <div className="mx-auto grid max-w-7xl gap-10 px-6 py-12 md:grid-cols-3">

        <div>
          <Link to="/" className="flex items-center">
            <img
              src="/image8/habesha-mart-logo.jpg"
              alt="HabeshaMart"
              className="h-14 w-auto object-contain"
            />
          </Link>

          <p className="mt-4 max-w-xs text-sm leading-6 text-white">
            {t('footer.description')}
          </p>
        </div>

        <div>
          <h2 className="font-bold text-brand-gold">
            {t('footer.quickLinks')}
          </h2>

          <div className="mt-4 flex flex-col gap-3 text-sm text-white">
            <Link to="/" className="hover:text-brand-yellow">
              {t('navigation.home')}
            </Link>

            <Link to="/products" className="hover:text-brand-yellow">
              {t('navigation.products')}
            </Link>

            <Link to="/cart" className="hover:text-brand-yellow">
              {t('navigation.cart')}
            </Link>

          </div>
        </div>

        <div>
          <h2 className="font-bold text-brand-gold">
            {t('footer.account')}
          </h2>

          <div className="mt-4 flex flex-col gap-3 text-sm text-white">
            <Link to="/login" className="hover:text-brand-yellow">
              {t('navigation.login')}
            </Link>

            <Link to="/register" className="hover:text-brand-yellow">
              {t('footer.createAccount')}
            </Link>
          </div>
        </div>

      </div>

      <div className="border-t border-gray-700 px-6 py-5 text-center">
        <p className="text-sm text-white">
          {t('footer.copyright', { year: new Date().getFullYear() })}
        </p>
      </div>
    </footer>
  )
}

export default Footer
