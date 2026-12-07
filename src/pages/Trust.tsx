
import Navbar from '../components/layout/Navbar'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ShieldCheck,
  BadgeCheck,
  RefreshCcw,
  Headphones,
  Star,
  MessageCircle,
  Phone,
  Send,
  CreditCard,
  PackageCheck,
  ChevronRight,
} from 'lucide-react'

function Trust() {
  const { t } = useTranslation()
  const contact = {
    phone: import.meta.env.VITE_SUPPORT_PHONE?.trim() || '',
    whatsapp: import.meta.env.VITE_SUPPORT_WHATSAPP?.trim() || '',
    telegram: import.meta.env.VITE_SUPPORT_TELEGRAM?.trim() || '',
  }

  // Add only genuine customer reviews after receiving permission.
  const reviews: {
    name: string
    rating: number
    comment: string
    product: string
    date: string
    verified: boolean
  }[] = []

  // Update this policy to match your actual business operations.
  const returnPolicy = [
    {
      title: t('trust.returnRequests'),
      description: t('trust.returnRequestsDescription'),
    },
    {
      title: t('trust.productCondition'),
      description: t('trust.productConditionDescription'),
    },
    {
      title: t('trust.damagedOrders'),
      description: t('trust.damagedOrdersDescription'),
    },
    {
      title: t('trust.refunds'),
      description: t('trust.refundsDescription'),
    },
  ]

  const configuredContacts = [
    ...(contact.phone ? [{ href: `tel:${contact.phone}`, label: t('trust.callUs'), value: contact.phone, icon: Phone }] : []),
    ...(contact.whatsapp ? [{ href: `https://wa.me/${contact.whatsapp.replace(/\D/g, '')}`, label: 'WhatsApp', value: t('trust.chatTeam'), icon: MessageCircle }] : []),
    ...(contact.telegram ? [{ href: `https://t.me/${contact.telegram.replace('@', '')}`, label: 'Telegram', value: t('trust.messageTeam'), icon: Send }] : []),
  ]

  return (
    <main className="min-h-screen bg-brand-ivory text-brand-black">
      <Navbar />

      {/* Hero */}
      <section className="bg-brand-navy px-5 py-16 text-white sm:py-20">
        <div className="mx-auto max-w-6xl text-center">
          <p className="mb-4 text-xs font-bold uppercase tracking-[0.3em] text-brand-gold-strong">
            {t('cart.brand')}
          </p>

          <h1 className="text-4xl font-bold sm:text-5xl">
            {t('trust.headline')}
          </h1>

          <p className="mx-auto mt-5 max-w-2xl leading-7 text-gray-300">
            {t('trust.intro')}
          </p>

          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <a
              href="#contact"
              className="rounded-lg bg-brand-gold-strong px-6 py-3 font-semibold text-brand-black transition hover:opacity-90"
            >
              {t('trust.contactTeam')}
            </a>

            <a
              href="#reviews"
              className="rounded-lg border border-white/40 px-6 py-3 font-semibold text-white transition hover:bg-white/10"
            >
              {t('home.customerReviews')}
            </a>
          </div>
        </div>
      </section>

      {/* Trust badges */}
      <section className="mx-auto max-w-6xl px-5 py-14">
        <div className="mb-8 text-center">
          <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-gold-strong">
            {t('trust.whyShop')}
          </p>

          <h2 className="mt-3 text-3xl font-bold text-brand-navy">
            {t('trust.betterExperience')}
          </h2>

          <p className="mt-3 text-sm text-gray-500">
            {t('trust.clearInformation')}
          </p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: ShieldCheck,
              title: t('trust.secureShopping'),
              description: t('trust.secureShoppingDescription'),
            },
            {
              icon: PackageCheck,
              title: t('trust.orderInformation'),
              description: t('trust.orderInformationDescription'),
            },
            {
              icon: RefreshCcw,
              title: t('trust.returnGuidance'),
              description: t('trust.returnGuidanceDescription'),
            },
            {
              icon: Headphones,
              title: t('trust.customerSupport'),
              description: t('trust.customerSupportDescription'),
            },
          ].map((badge) => {
            const Icon = badge.icon

            return (
              <article
                key={badge.title}
                className="rounded-2xl border border-gray-100 bg-white p-6 text-center shadow-sm"
              >
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-brand-ivory">
                  <Icon
                    size={27}
                    className="text-brand-gold-strong"
                  />
                </div>

                <h3 className="mt-5 font-bold text-brand-navy">
                  {badge.title}
                </h3>

                <p className="mt-2 text-sm leading-6 text-gray-500">
                  {badge.description}
                </p>
              </article>
            )
          })}
        </div>
      </section>

      {/* Reviews */}
      <section
        id="reviews"
        className="border-y border-gray-100 bg-white px-5 py-16"
      >
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-gold-strong">
              {t('home.customerFeedback')}
            </p>

            <h2 className="mt-3 text-3xl font-bold text-brand-navy">
              {t('trust.whatCustomersSay')}
            </h2>

            <p className="mt-3 text-sm text-gray-500">
              {t('trust.genuineFeedback')}
            </p>
          </div>

          {reviews.length === 0 ? (
            <div className="mx-auto mt-10 max-w-2xl rounded-2xl border border-dashed border-gray-300 bg-brand-ivory p-8 text-center">
              <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-white">
                <Star
                  size={28}
                  className="text-brand-gold-strong"
                />
              </div>

              <h3 className="mt-5 text-xl font-bold text-brand-navy">
                {t('trust.firstReviewer')}
              </h3>

              <p className="mt-3 text-sm leading-7 text-gray-500">
                {t('trust.reviewInvitation')}
              </p>

              <p className="mt-5 text-xs font-semibold uppercase tracking-wider text-gray-400">
                {t('trust.noVerifiedReviews')}
              </p>
            </div>
          ) : (
            <div className="mt-10 grid gap-5 md:grid-cols-2">
              {reviews.map((review, index) => (
                <article
                  key={`${review.name}-${index}`}
                  className="rounded-2xl border border-gray-100 p-6 shadow-sm"
                >
                  <div className="flex items-center gap-1">
                    {Array.from({ length: review.rating }).map((_, i) => (
                      <Star
                        key={i}
                        size={16}
                        className="fill-brand-gold-strong text-brand-gold-strong"
                      />
                    ))}
                  </div>

                  <p className="mt-4 leading-7 text-gray-600">
                    "{review.comment}"
                  </p>

                  <div className="mt-5 flex items-center justify-between gap-3 border-t border-gray-100 pt-4">
                    <div>
                      <p className="font-bold text-brand-navy">
                        {review.name}
                      </p>
                      <p className="mt-1 text-xs text-gray-400">
                        {review.product} · {review.date}
                      </p>
                    </div>

                    {review.verified && (
                      <span className="flex items-center gap-1 text-xs font-semibold text-green-700">
                        <BadgeCheck size={15} />
                        {t('trust.verifiedBuyer')}
                      </span>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Return policy */}
      <section className="mx-auto max-w-6xl px-5 py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-gold-strong">
              {t('trust.shopWithClarity')}
            </p>

            <h2 className="mt-3 text-3xl font-bold text-brand-navy">
              {t('trust.returnPolicy')}
            </h2>

            <p className="mt-4 leading-7 text-gray-500">
              {t('trust.returnIntro')}
            </p>

            <div className="mt-7 flex items-center gap-3 rounded-xl bg-white p-4">
              <RefreshCcw
                size={25}
                className="shrink-0 text-brand-gold-strong"
              />
              <p className="text-sm text-gray-600">
                {t('trust.contactBeforeReturn')}
              </p>
            </div>
          </div>

          <div className="space-y-4">
            {returnPolicy.map((policy, index) => (
              <article
                key={policy.title}
                className="flex gap-4 rounded-xl border border-gray-100 bg-white p-5 shadow-sm"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-brand-ivory text-sm font-bold text-brand-gold-strong">
                  {index + 1}
                </div>

                <div>
                  <h3 className="font-bold text-brand-navy">
                    {policy.title}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {policy.description}
                  </p>
                </div>
              </article>
            ))}
          </div>
        </div>

        <p className="mt-8 text-xs leading-6 text-gray-400">
          {t('trust.policyDisclaimer')}
        </p>
      </section>

      {/* Payment information */}
      <section className="bg-white px-5 py-14">
        <div className="mx-auto max-w-6xl">
          <div className="text-center">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-gold-strong">
              {t('trust.paymentInformation')}
            </p>

            <h2 className="mt-3 text-3xl font-bold text-brand-navy">
              {t('trust.paymentOptions')}
            </h2>

            <p className="mt-3 text-sm text-gray-500">
              {t('trust.paymentProviderNotice')}
            </p>
          </div>

          <div className="mt-8 grid gap-4 sm:grid-cols-3">
            {[
              {
                name: t('trust.ethiopianPayments'),
                description: t('trust.localPaymentsDescription'),
                icon: CreditCard,
              },
              {
                name: t('trust.internationalCards'),
                description: t('trust.internationalCardsDescription'),
                icon: ShieldCheck,
              },
              {
                name: t('trust.paymentAssistance'),
                description: t('trust.paymentAssistanceDescription'),
                icon: Headphones,
              },
            ].map((method) => {
              const Icon = method.icon

              return (
                <div
                  key={method.name}
                  className="rounded-xl border border-gray-100 p-6 text-center"
                >
                  <Icon
                    size={28}
                    className="mx-auto text-brand-gold-strong"
                  />

                  <h3 className="mt-4 font-bold text-brand-navy">
                    {method.name}
                  </h3>

                  <p className="mt-2 text-sm leading-6 text-gray-500">
                    {method.description}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Contact */}
      <section
        id="contact"
        className="mx-auto max-w-6xl px-5 py-16"
      >
        <div className="rounded-3xl bg-brand-navy px-6 py-12 text-white sm:px-10">
          <div className="mx-auto max-w-2xl text-center">
            <p className="text-xs font-bold uppercase tracking-[0.25em] text-brand-gold-strong">
              {t('trust.hereToHelp')}
            </p>

            <h2 className="mt-3 text-3xl font-bold">
              {t('trust.needAssistance')}
            </h2>

            <p className="mt-4 leading-7 text-gray-300">
              {t('trust.contactDescription')}
            </p>
          </div>

          {configuredContacts.length ? (
            <div className="mx-auto mt-10 grid max-w-4xl gap-4 sm:grid-cols-3">
              {configuredContacts.map(({ href, label, value, icon: Icon }) => (
                <a key={label} href={href} target={href.startsWith('https:') ? '_blank' : undefined} rel={href.startsWith('https:') ? 'noreferrer' : undefined} className="rounded-xl border border-white/20 p-5 text-center transition hover:bg-white/10">
                  <Icon size={27} className="mx-auto text-brand-gold-strong" />
                  <h3 className="mt-3 font-bold">{label}</h3>
                  <p className="mt-2 text-sm text-gray-300">{value}</p>
                </a>
              ))}
            </div>
          ) : (
            <p role="status" className="mx-auto mt-8 max-w-2xl rounded-xl border border-white/20 p-5 text-center text-sm text-gray-200">{t('trust.contactNotConfigured')}</p>
          )}

          <p className="mt-8 text-center text-xs text-gray-400">
            {configuredContacts.length ? t('trust.contactDisclaimer') : t('trust.contactNotConfigured')}
          </p>
        </div>
      </section>

      {/* Bottom link */}
      <section className="pb-12 text-center">
        <Link
          to="/products"
          className="inline-flex items-center gap-2 text-sm font-semibold text-brand-navy hover:text-brand-gold-strong"
        >
          {t('cart.continueShopping')}
          <ChevronRight size={16} />
        </Link>
      </section>
    </main>
  )
}

export default Trust
