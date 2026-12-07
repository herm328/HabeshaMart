import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowUpRight,
  Banknote,
  Building2,
  CalendarDays,
  CheckCircle2,
  CircleAlert,
  CircleDollarSign,
  Clock3,
  PackageCheck,
  Plus,
  ShieldCheck,
  Store,
  X,
} from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'

type SellerProduct = {
  name: string
  category: string
  price: number
  inventory: number
  status: 'Active' | 'Pending review'
}

const initialProducts: SellerProduct[] = [
  {
    name: 'Handwoven Cotton Throw',
    category: 'Home & Living',
    price: 64,
    inventory: 28,
    status: 'Active',
  },
  {
    name: 'Traditional Woven Basket',
    category: 'Home & Living',
    price: 38,
    inventory: 16,
    status: 'Active',
  },
  {
    name: 'Artisan Coffee Set',
    category: 'Kitchen',
    price: 52,
    inventory: 0,
    status: 'Pending review',
  },
]

const payoutRows = [
  { date: 'Nov 28, 2026', reference: 'PO-2048', amount: 2480, status: 'Paid' },
  { date: 'Nov 21, 2026', reference: 'PO-2017', amount: 1850, status: 'Paid' },
  {
    date: 'Nov 14, 2026',
    reference: 'PO-1986',
    amount: 920,
    status: 'Processing',
  },
]

const commissionRows = [
  { category: 'Fashion & accessories', rate: 12 },
  { category: 'Home & living', rate: 10 },
  { category: 'Electronics', rate: 8 },
  { category: 'Beauty & personal care', rate: 14 },
]

function VendorDashboard() {
  const { t, i18n } = useTranslation()
  const [products, setProducts] = useState(initialProducts)
  const [applicationOpen, setApplicationOpen] = useState(false)
  const [applicationSubmitted, setApplicationSubmitted] = useState(false)
  const [productModalOpen, setProductModalOpen] = useState(false)
  const [payoutInfoOpen, setPayoutInfoOpen] = useState(false)
  const [storeName, setStoreName] = useState('')
  const [legalName, setLegalName] = useState('')
  const [businessEmail, setBusinessEmail] = useState('')
  const [country, setCountry] = useState('')
  const [productName, setProductName] = useState('')
  const [productCategory, setProductCategory] = useState('Home & Living')
  const [productPrice, setProductPrice] = useState('')
  const [productInventory, setProductInventory] = useState('')
  const [orderAmount, setOrderAmount] = useState('150')

  const currency = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  })
  const formattedNumber = new Intl.NumberFormat(i18n.resolvedLanguage)
  const commissionRate = 10
  const gross = Number(orderAmount) || 0
  const platformFee = (gross * commissionRate) / 100

  const submitApplication = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setApplicationSubmitted(true)
    setApplicationOpen(false)
  }

  const submitProduct = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = productName.trim()
    const price = Number(productPrice)
    const inventory = Number(productInventory)
    if (!name || !Number.isFinite(price) || price <= 0 || inventory < 0) return

    setProducts((current) => [
      {
        name,
        category: productCategory,
        price,
        inventory,
        status: 'Pending review',
      },
      ...current,
    ])
    setProductName('')
    setProductPrice('')
    setProductInventory('')
    setProductModalOpen(false)
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#F6F7F9] px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <CircleAlert size={17} className="shrink-0 text-amber-700" />
            <span className="font-semibold">{t('vendorDashboard.previewNotice')}</span>
          </div>

          <section className="mb-7 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="mb-2 text-sm font-bold uppercase tracking-[0.16em] text-[#92713B]">
                {t('vendorDashboard.eyebrow')}
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
                {t('vendorDashboard.title')}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                {t('vendorDashboard.description')}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/marketing"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {t('vendorDashboard.marketingDashboard')}
                <ArrowUpRight size={15} />
              </Link>
              <Link
                to="/shipping"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {t('vendorDashboard.shippingDashboard')}
                <ArrowUpRight size={15} />
              </Link>
              <Link
                to="/inventory"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                {t('vendorDashboard.inventoryDashboard')}
                <ArrowUpRight size={15} />
              </Link>
              <button
                type="button"
                onClick={() => setProductModalOpen(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-[#172B45] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#263E5D]"
              >
                <Plus size={16} />
                {t('vendorDashboard.addProduct')}
              </button>
            </div>
          </section>

          <section
            aria-label={t('vendorDashboard.storeOverview')}
            className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              label={t('vendorDashboard.grossSales')}
              value={currency.format(12840)}
              detail={t('vendorDashboard.last30Days')}
              icon={<CircleDollarSign size={19} />}
            />
            <MetricCard
              label={t('vendorDashboard.platformFees')}
              value={currency.format(1284)}
              detail={t('vendorDashboard.commissionDeducted')}
              icon={<Building2 size={19} />}
            />
            <MetricCard
              label={t('vendorDashboard.netEarnings')}
              value={currency.format(11556)}
              detail={t('vendorDashboard.afterFees')}
              icon={<Banknote size={19} />}
            />
            <MetricCard
              label={t('vendorDashboard.nextPayout')}
              value={currency.format(3240)}
              detail={t('vendorDashboard.estimatedPayout')}
              icon={<CalendarDays size={19} />}
            />
          </section>

          <section className="mb-6 grid gap-6 lg:grid-cols-[1.25fr_0.75fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                    <Store size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {applicationSubmitted
                        ? storeName
                        : t('vendorDashboard.yourStore')}
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      {t('vendorDashboard.sellerOnboarding')}
                    </p>
                  </div>
                </div>
                <span
                  className={`rounded-full px-3 py-1 text-xs font-semibold ${
                    applicationSubmitted
                      ? 'bg-amber-50 text-amber-800'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {applicationSubmitted
                    ? t('vendorDashboard.applicationPending')
                    : t('vendorDashboard.notSubmitted')}
                </span>
              </div>
              <div className="mb-5 grid gap-3 sm:grid-cols-3">
                <OnboardingStep
                  number="1"
                  title={t('vendorDashboard.businessProfile')}
                  complete={applicationSubmitted}
                />
                <OnboardingStep
                  number="2"
                  title={t('vendorDashboard.identityReview')}
                  complete={false}
                />
                <OnboardingStep
                  number="3"
                  title={t('vendorDashboard.payoutSetup')}
                  complete={false}
                />
              </div>
              {applicationSubmitted ? (
                <p role="status" className="rounded-lg bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">
                  {t('vendorDashboard.applicationSubmitted')}
                </p>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4">
                  <p className="max-w-lg text-sm leading-6 text-slate-600">
                    {t('vendorDashboard.onboardingDescription')}
                  </p>
                  <button
                    type="button"
                    onClick={() => setApplicationOpen(true)}
                    className="rounded-lg bg-[#172B45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#263E5D]"
                  >
                    {t('vendorDashboard.startApplication')}
                  </button>
                </div>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                  <ShieldCheck size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('vendorDashboard.payoutSetup')}
                  </h2>
                  <p className="text-sm text-slate-500">
                    {t('vendorDashboard.payoutSetupDescription')}
                  </p>
                </div>
              </div>
              <div className="rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-800">
                  {t('vendorDashboard.payoutAccountNotConnected')}
                </p>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  {t('vendorDashboard.payoutProviderNote')}
                </p>
                <button
                  type="button"
                  onClick={() => setPayoutInfoOpen(true)}
                  className="mt-3 text-sm font-semibold text-[#263E5D] underline-offset-2 hover:underline"
                >
                  {t('vendorDashboard.payoutSetupDetails')}
                </button>
              </div>
              <div className="mt-4 flex items-center gap-2 text-xs text-slate-500">
                <CheckCircle2 size={15} className="text-emerald-600" />
                {t('vendorDashboard.payoutSecurity')}
              </div>
            </div>
          </section>

          <section className="mb-6 grid gap-6 lg:grid-cols-[1.3fr_0.7fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('vendorDashboard.productListings')}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {t('vendorDashboard.productListingsDescription')}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {t('vendorDashboard.sampleData')}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                      <th className="pb-3 font-semibold">{t('vendorDashboard.product')}</th>
                      <th className="pb-3 font-semibold">{t('vendorDashboard.category')}</th>
                      <th className="pb-3 font-semibold">{t('vendorDashboard.price')}</th>
                      <th className="pb-3 font-semibold">{t('vendorDashboard.inventory')}</th>
                      <th className="pb-3 font-semibold">{t('vendorDashboard.status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map((product, index) => (
                      <tr
                        key={`${product.name}-${index}`}
                        className="border-b border-slate-50 last:border-0"
                      >
                        <td className="py-3 font-semibold text-slate-800">
                          {product.name}
                        </td>
                        <td className="py-3 text-slate-600">{product.category}</td>
                        <td className="py-3 text-slate-700">
                          {currency.format(product.price)}
                        </td>
                        <td className="py-3 text-slate-600">
                          {formattedNumber.format(product.inventory)}
                        </td>
                        <td className="py-3">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              product.status === 'Active'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-800'
                            }`}
                          >
                            {product.status === 'Active'
                              ? t('vendorDashboard.active')
                              : t('vendorDashboard.pendingReview')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-xs leading-5 text-slate-500">
                {t('vendorDashboard.productPreviewNote')}
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
                  <CircleDollarSign size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('vendorDashboard.commissionRates')}
                  </h2>
                  <p className="text-sm text-slate-500">
                    {t('vendorDashboard.commissionDescription')}
                  </p>
                </div>
              </div>
              <div className="space-y-3">
                {commissionRows.map((row) => (
                  <div
                    key={row.category}
                    className="flex items-center justify-between gap-3 text-sm"
                  >
                    <span className="text-slate-600">{row.category}</span>
                    <span className="font-bold text-slate-900">{row.rate}%</span>
                  </div>
                ))}
              </div>
              <div className="mt-5 border-t border-slate-100 pt-4">
                <h3 className="text-sm font-bold text-slate-800">
                  {t('vendorDashboard.exampleSplit')}
                </h3>
                <label className="mt-3 block text-xs font-medium text-slate-500">
                  {t('vendorDashboard.orderAmount')}
                  <span className="mt-1 flex items-center rounded-lg border border-slate-300 px-3 focus-within:border-[#92713B]">
                    <span className="text-slate-500">$</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={orderAmount}
                      onChange={(event) => setOrderAmount(event.target.value)}
                      className="w-full py-2 text-sm text-slate-800 outline-none"
                      aria-label={t('vendorDashboard.orderAmount')}
                    />
                  </span>
                </label>
                <SplitLine
                  label={t('vendorDashboard.platformCommission', {
                    rate: commissionRate,
                  })}
                  amount={currency.format(platformFee)}
                />
                <SplitLine
                  label={t('vendorDashboard.sellerReceives')}
                  amount={currency.format(Math.max(0, gross - platformFee))}
                  strong
                />
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-500">
                {t('vendorDashboard.commissionPreviewNote')}
              </p>
            </div>
          </section>

          <section className="mb-8 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('vendorDashboard.payoutHistory')}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {t('vendorDashboard.payoutHistoryDescription')}
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                  {t('vendorDashboard.previewMode')}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[430px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                      <th className="pb-3 font-semibold">{t('vendorDashboard.date')}</th>
                      <th className="pb-3 font-semibold">{t('vendorDashboard.reference')}</th>
                      <th className="pb-3 font-semibold">{t('vendorDashboard.amount')}</th>
                      <th className="pb-3 font-semibold">{t('vendorDashboard.status')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payoutRows.map((payout) => (
                      <tr key={payout.reference} className="border-b border-slate-50 last:border-0">
                        <td className="py-3 text-slate-600">{payout.date}</td>
                        <td className="py-3 font-medium text-slate-700">
                          {payout.reference}
                        </td>
                        <td className="py-3 font-semibold text-slate-800">
                          {currency.format(payout.amount)}
                        </td>
                        <td className="py-3">
                          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                            {payout.status === 'Paid' ? (
                              <CheckCircle2 size={14} />
                            ) : (
                              <Clock3 size={14} />
                            )}
                            {payout.status === 'Paid'
                              ? t('vendorDashboard.paid')
                              : t('vendorDashboard.processing')}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl bg-[#172B45] p-5 text-white shadow-sm sm:p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-white/10 p-2.5 text-[#E6C77F]">
                  <PackageCheck size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold">
                    {t('vendorDashboard.sellerSupport')}
                  </h2>
                  <p className="mt-1 text-sm text-slate-300">
                    {t('vendorDashboard.sellerSupportDescription')}
                  </p>
                </div>
              </div>
              <div className="mt-5 grid gap-3 sm:grid-cols-2">
                <SupportStep
                  title={t('vendorDashboard.listProducts')}
                  detail={t('vendorDashboard.listProductsDetail')}
                />
                <SupportStep
                  title={t('vendorDashboard.fulfillOrders')}
                  detail={t('vendorDashboard.fulfillOrdersDetail')}
                />
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer />

      {applicationOpen && (
        <Modal
          title={t('vendorDashboard.startApplication')}
          description={t('vendorDashboard.applicationFormDescription')}
          onClose={() => setApplicationOpen(false)}
          closeLabel={t('vendorDashboard.close')}
        >
          <form onSubmit={submitApplication} className="space-y-4">
            <FormField
              label={t('vendorDashboard.storeName')}
              value={storeName}
              onChange={setStoreName}
              required
              maxLength={80}
            />
            <FormField
              label={t('vendorDashboard.legalBusinessName')}
              value={legalName}
              onChange={setLegalName}
              required
              maxLength={100}
            />
            <FormField
              label={t('vendorDashboard.businessEmail')}
              value={businessEmail}
              onChange={setBusinessEmail}
              type="email"
              required
              maxLength={254}
            />
            <FormField
              label={t('vendorDashboard.country')}
              value={country}
              onChange={setCountry}
              required
              maxLength={80}
            />
            <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-900">
              {t('vendorDashboard.applicationPreviewNote')}
            </p>
            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setApplicationOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t('vendorDashboard.cancel')}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#172B45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#263E5D]"
              >
                {t('vendorDashboard.submitApplication')}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {productModalOpen && (
        <Modal
          title={t('vendorDashboard.addProduct')}
          description={t('vendorDashboard.productFormDescription')}
          onClose={() => setProductModalOpen(false)}
          closeLabel={t('vendorDashboard.close')}
        >
          <form onSubmit={submitProduct} className="space-y-4">
            <FormField
              label={t('vendorDashboard.productName')}
              value={productName}
              onChange={setProductName}
              required
              maxLength={100}
            />
            <label className="block text-sm font-semibold text-slate-700">
              {t('vendorDashboard.category')}
              <select
                value={productCategory}
                onChange={(event) => setProductCategory(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-[#92713B] focus:ring-2 focus:ring-amber-100"
              >
                <option>Home &amp; Living</option>
                <option>Fashion</option>
                <option>Kitchen</option>
                <option>Electronics</option>
                <option>Beauty</option>
              </select>
            </label>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label={t('vendorDashboard.price')}
                value={productPrice}
                onChange={setProductPrice}
                type="number"
                min="0.01"
                step="0.01"
                required
              />
              <FormField
                label={t('vendorDashboard.inventory')}
                value={productInventory}
                onChange={setProductInventory}
                type="number"
                min="0"
                step="1"
                required
              />
            </div>
            <p className="rounded-lg bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-600">
              {t('vendorDashboard.productPreviewNotice')}
            </p>
            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setProductModalOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t('vendorDashboard.cancel')}
              </button>
              <button
                type="submit"
                className="rounded-lg bg-[#172B45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#263E5D]"
              >
                {t('vendorDashboard.saveProduct')}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {payoutInfoOpen && (
        <Modal
          title={t('vendorDashboard.payoutAccountNotConnected')}
          description={t('vendorDashboard.payoutProviderNote')}
          onClose={() => setPayoutInfoOpen(false)}
          closeLabel={t('vendorDashboard.close')}
        >
          <div className="rounded-lg bg-amber-50 p-4 text-sm leading-6 text-amber-950">
            {t('vendorDashboard.payoutPreviewNotice')}
          </div>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => setPayoutInfoOpen(false)}
              className="rounded-lg bg-[#172B45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#263E5D]"
            >
              {t('vendorDashboard.close')}
            </button>
          </div>
        </Modal>
      )}
    </>
  )
}

function MetricCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string
  value: string
  detail: string
  icon: ReactNode
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="rounded-lg bg-slate-50 p-2 text-[#263E5D]">{icon}</span>
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
        {value}
      </p>
      <p className="mt-2 text-xs text-slate-500">{detail}</p>
    </article>
  )
}

function OnboardingStep({
  number,
  title,
  complete,
}: {
  number: string
  title: string
  complete: boolean
}) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
      <span
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-bold ${
          complete ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'
        }`}
      >
        {complete ? <CheckCircle2 size={17} /> : number}
      </span>
      <span className="text-sm font-semibold text-slate-700">{title}</span>
    </div>
  )
}

function SplitLine({
  label,
  amount,
  strong = false,
}: {
  label: string
  amount: string
  strong?: boolean
}) {
  return (
    <div
      className={`mt-3 flex items-center justify-between gap-3 text-sm ${
        strong ? 'font-bold text-slate-900' : 'text-slate-600'
      }`}
    >
      <span>{label}</span>
      <span>{amount}</span>
    </div>
  )
}

function SupportStep({ title, detail }: { title: string; detail: string }) {
  return (
    <div className="rounded-xl bg-white/10 p-4">
      <p className="font-semibold">{title}</p>
      <p className="mt-1 text-xs leading-5 text-slate-300">{detail}</p>
    </div>
  )
}

function FormField({
  label,
  value,
  onChange,
  type = 'text',
  required = false,
  maxLength,
  min,
  step,
}: {
  label: string
  value: string
  onChange: (value: string) => void
  type?: string
  required?: boolean
  maxLength?: number
  min?: string
  step?: string
}) {
  return (
    <label className="block text-sm font-semibold text-slate-700">
      {label}
      <input
        type={type}
        required={required}
        maxLength={maxLength}
        min={min}
        step={step}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#92713B] focus:ring-2 focus:ring-amber-100"
      />
    </label>
  )
}

function Modal({
  title,
  description,
  onClose,
  closeLabel,
  children,
}: {
  title: string
  description: string
  onClose: () => void
  closeLabel: string
  children: ReactNode
}) {
  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="seller-modal-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2 id="seller-modal-title" className="text-xl font-bold text-slate-900">
              {title}
            </h2>
            <p className="mt-1 text-sm leading-5 text-slate-500">{description}</p>
          </div>
          <button
            type="button"
            aria-label={closeLabel}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X size={19} />
          </button>
        </div>
        {children}
      </section>
    </div>
  )
}

export default VendorDashboard
