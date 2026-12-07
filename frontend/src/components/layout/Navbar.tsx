
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { ShoppingCart, User, Globe, Languages, ScanLine, ChevronDown, Menu, X } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { supportedLanguages, type SupportedLanguage } from '../../i18n'
import useCartStore from '../../features/cart/cartStore'
import useCurrencyStore, { type Currency } from '../../features/currency/currencyStore'

const languageNames: Record<SupportedLanguage, string> = {
  en: 'English',
  ar: 'Arabic',
  am: 'Amharic',
  de: 'German',
  fr: 'French',
  es: 'Spanish',
  hi: 'Hindi',
  pt: 'Portuguese',
  zh: 'Chinese (Simplified)',
  ru: 'Russian',
  it: 'Italian',
  tr: 'Turkish',
  ja: 'Japanese',
}

const languageFlags: Partial<Record<SupportedLanguage, string>> = {
  ar: '🇸🇦',
  am: '🇪🇹',
  de: '🇩🇪',
  fr: '🇫🇷',
  es: '🇪🇸',
  hi: '🇮🇳',
  pt: '🇵🇹',
  zh: '🇨🇳',
  ru: '🇷🇺',
  it: '🇮🇹',
  tr: '🇹🇷',
  ja: '🇯🇵',
}

const superAppUrl = import.meta.env.VITE_SUPERAPP_URL?.trim() || ''

function Navbar() {
  const [shoppingMenuOpen, setShoppingMenuOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const location = useLocation()
  const { t, i18n } = useTranslation()
  useEffect(() => {
    setMobileMenuOpen(false)
    setShoppingMenuOpen(false)
  }, [location.pathname])
  const items = useCartStore((state) => state.items)
  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0,
  )
  const currency = useCurrencyStore((state) => state.currency)
  const setCurrency = useCurrencyStore((state) => state.setCurrency)


  return (
    <header className="sticky top-0 z-50 border-b border-gray-700 bg-brand-navy">
         <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6">

        <Link to="/" className="flex shrink-0 items-center">
          <img
            src="/image8/habesha-mart-logo.jpg"
            alt="HabeshaMart"
            className="h-12 w-auto object-contain sm:h-14"
          />
        </Link>

         <div className="hidden items-center gap-8 md:flex">
          <NavLink to="/" className="text-white hover:text-brand-gold">
            {t('navigation.home')}
          </NavLink>

          <NavLink to="/products" className="text-white hover:text-brand-gold">
            {t('navigation.products')}
          </NavLink>

          <div className="relative">
            <button
              type="button"
              aria-expanded={shoppingMenuOpen}
              aria-haspopup="menu"
              onClick={() => setShoppingMenuOpen((open) => !open)}
              className="flex items-center gap-1 text-white hover:text-brand-gold"
            >
              {t('navigation.cart')} <ChevronDown size={16} />
            </button>
            {shoppingMenuOpen && (
              <div role="menu" className="absolute left-0 top-full z-50 mt-3 min-w-56 rounded-xl border border-slate-200 bg-white p-2 text-slate-800 shadow-xl">
                <NavLink role="menuitem" to="/cart" onClick={() => setShoppingMenuOpen(false)} className="block rounded-lg px-4 py-3 hover:bg-amber-50 hover:text-amber-800">
                  {t('navigation.cart')}
                </NavLink>
                <NavLink role="menuitem" to="/scanner" onClick={() => setShoppingMenuOpen(false)} className="block rounded-lg px-4 py-3 hover:bg-amber-50 hover:text-amber-800">
                  QR Scanner
                </NavLink>
                <NavLink role="menuitem" to="/booking" onClick={() => setShoppingMenuOpen(false)} className="block rounded-lg px-4 py-3 hover:bg-amber-50 hover:text-amber-800">
                  Booking &amp; calculator
                </NavLink>
                <NavLink role="menuitem" to="/smart-shop" onClick={() => setShoppingMenuOpen(false)} className="block rounded-lg px-4 py-3 hover:bg-amber-50 hover:text-amber-800">
                  {t('navigation.smartShop')}
                </NavLink>
                {superAppUrl && <a role="menuitem" href={superAppUrl} onClick={() => setShoppingMenuOpen(false)} className="block rounded-lg px-4 py-3 hover:bg-amber-50 hover:text-amber-800">Super App</a>}
              </div>
            )}
          </div>
        </div>

         <div className="flex items-center gap-2 sm:gap-3">
          <Link
            to="/account"
            aria-label="My account"
            title="My account"
            className="p-2 text-brand-gold hover:text-white md:hidden"
          >
            <User size={22} />
          </Link>

          <NavLink
            to="/smart-shop"
            className="text-sm font-semibold text-white hover:text-brand-gold md:hidden"
          >
            {t('navigation.smartShop')}
          </NavLink>

          <label className="flex items-center gap-2 text-white">
            <Languages size={18} className="text-brand-gold" />
            <span className="sr-only">{t('navigation.language')}</span>
            <select
              aria-label={t('navigation.language')}
              value={i18n.resolvedLanguage ?? 'en'}
              onChange={(event) => {
                void i18n.changeLanguage(event.target.value)
              }}
              className="rounded-md border border-brand-gold bg-brand-navy px-2 py-2 text-sm text-white outline-none"
            >
              {supportedLanguages.map((language) => {
                const nativeName = t(`languages.${language}`)
                const englishName = languageNames[language]

                return (
                  <option key={language} value={language}>
                    {languageFlags[language] ? `${languageFlags[language]} ` : ''}
                    {englishName}
                    {language !== 'en' && nativeName !== englishName
                      ? ` ${nativeName}`
                      : ''}
                  </option>
                )
              })}
            </select>
          </label>

          <label className="flex items-center gap-2 text-white">
            <Globe size={18} className="text-brand-gold" />
            <span className="sr-only">{t('navigation.currency')}</span>
            <select
              aria-label={t('navigation.currency')}
              value={currency}
              onChange={(event) => setCurrency(event.target.value as Currency)}
              className="rounded-md border border-brand-gold bg-brand-navy px-2 py-2 text-sm text-white outline-none"
            >
              <option value="ETB">ETB - Birr</option>
              <option value="USD">USD - Dollar</option>
              <option value="GBP">GBP - Pound</option>
              <option value="EUR">EUR - Euro</option>
              <option value="KES">KES - Kenyan Shilling</option>
            </select>
          </label>

          <Link
            to="/account"
            aria-label="My account"
            title="My account"
            className="text-brand-gold hover:text-white"
          >
            <User size={22} />
          </Link>

          <Link
            to="/cart"
            aria-label={t('navigation.cartLabel', { count: cartCount })}
            className="relative text-brand-gold hover:text-white"
          >
            <ShoppingCart size={22} />

            {cartCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-yellow px-1 text-xs font-bold text-brand-black">
                {cartCount}
              </span>
            )}
          </Link>

          <Link
            to="/register"
            className="rounded-lg border border-brand-gold px-4 py-2 text-sm font-semibold text-white hover:bg-brand-black"
          >
            {t('navigation.signUp')}
          </Link>

        </div>
      </nav>
    </header>
  )
}

export default Navbar
