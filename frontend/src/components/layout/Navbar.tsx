
import { Link, NavLink, useLocation } from 'react-router-dom'
import { useEffect, useState } from 'react'
import {
  ShoppingCart,
  User,
  Globe,
  Languages,
  ChevronDown,
  Menu,
  X,
  Home,
  Package,
  CalendarDays,
  ScanLine,
  Store,
} from 'lucide-react'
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

  const items = useCartStore((state) => state.items)
  const cartCount = items.reduce(
    (total, item) => total + item.quantity,
    0,
  )

  const currency = useCurrencyStore((state) => state.currency)
  const setCurrency = useCurrencyStore((state) => state.setCurrency)

  useEffect(() => {
    setMobileMenuOpen(false)
    setShoppingMenuOpen(false)
  }, [location.pathname])

  const navClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
      isActive
        ? 'bg-brand-gold/15 text-brand-gold'
        : 'text-white hover:bg-white/10 hover:text-brand-gold'
    }`

  return (
    <header className="sticky top-0 z-50 border-b border-gray-700 bg-brand-navy shadow-lg">
      <nav className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-3 py-3 sm:px-6">

        {/* Logo */}
        <Link
          to="/"
          className="flex min-w-0 shrink-0 items-center"
          aria-label="HabeshaMart Home"
        >
          <img
            src="/image8/habesha-mart-logo.jpg"
            alt="HabeshaMart"
            className="h-10 w-auto object-contain sm:h-12 md:h-14"
          />
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden items-center gap-3 lg:flex xl:gap-5">
          <NavLink to="/" className={navClass}>
            {t('navigation.home')}
          </NavLink>

          <NavLink to="/products" className={navClass}>
            {t('navigation.products')}
          </NavLink>

          <div className="relative">
            <button
              type="button"
              aria-expanded={shoppingMenuOpen}
              aria-haspopup="menu"
              onClick={() => setShoppingMenuOpen((open) => !open)}
              className="flex items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium text-white transition hover:bg-white/10 hover:text-brand-gold"
            >
              {t('navigation.cart')}
              <ChevronDown
                size={16}
                className={`transition-transform ${shoppingMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {shoppingMenuOpen && (
              <div
                role="menu"
                className="absolute left-0 top-full z-50 mt-2 w-60 rounded-xl border border-slate-200 bg-white p-2 text-slate-800 shadow-xl"
              >
                <NavLink role="menuitem" to="/cart" className="block rounded-lg px-4 py-3 hover:bg-amber-50">
                  Shopping Cart
                </NavLink>
                <NavLink role="menuitem" to="/scanner" className="block rounded-lg px-4 py-3 hover:bg-amber-50">
                  QR Scanner
                </NavLink>
                <NavLink role="menuitem" to="/booking" className="block rounded-lg px-4 py-3 hover:bg-amber-50">
                  Booking & Calculator
                </NavLink>
                <NavLink role="menuitem" to="/smart-shop" className="block rounded-lg px-4 py-3 hover:bg-amber-50">
                  {t('navigation.smartShop')}
                </NavLink>
                {superAppUrl && (
                  <a
                    role="menuitem"
                    href={superAppUrl}
                    className="block rounded-lg px-4 py-3 hover:bg-amber-50"
                  >
                    Super App
                  </a>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Right Side Controls */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">

          {/* Language */}
          <label className="flex items-center gap-1 text-white">
            <Languages size={18} className="shrink-0 text-brand-gold" />

            <span className="sr-only">
              {t('navigation.language')}
            </span>

            <select
              aria-label={t('navigation.language')}
              value={i18n.resolvedLanguage ?? 'en'}
              onChange={(event) => {
                void i18n.changeLanguage(event.target.value)
              }}
              className="w-[76px] rounded-md border border-brand-gold bg-brand-navy px-1 py-2 text-xs text-white outline-none sm:w-auto sm:px-2 sm:text-sm"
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

          {/* Currency */}
          <label className="hidden items-center gap-1 text-white sm:flex">
            <Globe size={18} className="shrink-0 text-brand-gold" />

            <span className="sr-only">
              {t('navigation.currency')}
            </span>

            <select
              aria-label={t('navigation.currency')}
              value={currency}
              onChange={(event) => setCurrency(event.target.value as Currency)}
              className="max-w-24 rounded-md border border-brand-gold bg-brand-navy px-2 py-2 text-xs text-white outline-none sm:max-w-none sm:text-sm"
            >
              <option value="ETB">ETB - Birr</option>
              <option value="USD">USD - Dollar</option>
              <option value="GBP">GBP - Pound</option>
              <option value="EUR">EUR - Euro</option>
              <option value="KES">KES - Kenyan Shilling</option>
            </select>
          </label>

          {/* Account */}
          <Link
            to="/account"
            aria-label="My account"
            title="My account"
            className="hidden text-brand-gold transition hover:text-white sm:block"
          >
            <User size={22} />
          </Link>

          {/* Cart */}
          <Link
            to="/cart"
            aria-label={t('navigation.cartLabel', { count: cartCount })}
            className="relative shrink-0 text-brand-gold transition hover:text-white"
          >
            <ShoppingCart size={22} />

            {cartCount > 0 && (
              <span className="absolute -right-2 -top-2 flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-yellow px-1 text-xs font-bold text-brand-black">
                {cartCount}
              </span>
            )}
          </Link>

          {/* Sign Up */}
          <Link
            to="/register"
            className="hidden rounded-lg border border-brand-gold px-3 py-2 text-sm font-semibold text-white transition hover:bg-brand-gold hover:text-brand-black md:block"
          >
            {t('navigation.signUp')}
          </Link>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((open) => !open)}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-navigation"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-brand-gold text-brand-gold transition hover:bg-brand-gold hover:text-brand-black lg:hidden"
          >
            {mobileMenuOpen ? <X size={23} /> : <Menu size={23} />}
          </button>
        </div>
      </nav>

      {/* Mobile Navigation */}
      {mobileMenuOpen && (
        <div
          id="mobile-navigation"
          className="border-t border-gray-700 bg-brand-navy px-4 py-4 shadow-xl lg:hidden"
        >
          <div className="mx-auto flex max-w-7xl flex-col gap-2">

            <NavLink to="/" className={navClass}>
              <Home size={19} />
              {t('navigation.home')}
            </NavLink>

            <NavLink to="/products" className={navClass}>
              <Package size={19} />
              {t('navigation.products')}
            </NavLink>

            <NavLink to="/cart" className={navClass}>
              <ShoppingCart size={19} />
              Shopping Cart ({cartCount})
            </NavLink>

            <NavLink to="/scanner" className={navClass}>
              <ScanLine size={19} />
              QR Scanner
            </NavLink>

            <NavLink to="/booking" className={navClass}>
              <CalendarDays size={19} />
              Booking & Calculator
            </NavLink>

            <NavLink to="/smart-shop" className={navClass}>
              <Store size={19} />
              {t('navigation.smartShop')}
            </NavLink>

            {superAppUrl && (
              <a
                href={superAppUrl}
                className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-white hover:bg-white/10 hover:text-brand-gold"
              >
                <Globe size={19} />
                Super App
              </a>
            )}

            <NavLink to="/account" className={navClass}>
              <User size={19} />
              My Account
            </NavLink>

            <NavLink
              to="/register"
              className="mt-2 rounded-lg bg-brand-gold px-4 py-3 text-center text-sm font-bold text-brand-black transition hover:bg-brand-yellow"
            >
              {t('navigation.signUp')}
            </NavLink>

            {/* Mobile Currency Selector */}
            <label className="mt-2 flex items-center justify-between gap-3 rounded-lg border border-gray-600 px-3 py-3 text-sm text-white sm:hidden">
              <span className="flex items-center gap-2">
                <Globe size={18} className="text-brand-gold" />
                Currency
              </span>

              <select
                aria-label={t('navigation.currency')}
                value={currency}
                onChange={(event) => setCurrency(event.target.value as Currency)}
                className="max-w-32 rounded-md border border-brand-gold bg-brand-navy px-2 py-2 text-white outline-none"
              >
                <option value="ETB">ETB - Birr</option>
                <option value="USD">USD - Dollar</option>
                <option value="GBP">GBP - Pound</option>
                <option value="EUR">EUR - Euro</option>
                <option value="KES">KES - Kenyan Shilling</option>
              </select>
            </label>
          </div>
        </div>
      )}
    </header>
  )
}

export default Navbar
