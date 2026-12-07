import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock3,
  Download,
  Gift,
  Globe2,
  Mail,
  MessageSquare,
  Search,
  ShoppingBag,
  Sparkles,
  UsersRound,
  X,
} from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'

type Period = '7' | '30' | '90'
type CampaignChannel = 'email' | 'sms' | 'both'

const periodData: Record<
  Period,
  {
    sales: number
    orders: number
    averageOrder: number
    repeatRate: number
    chart: number[]
  }
> = {
  '7': {
    sales: 12840,
    orders: 184,
    averageOrder: 69.78,
    repeatRate: 31.4,
    chart: [42, 58, 46, 75, 64, 86, 70],
  },
  '30': {
    sales: 48294,
    orders: 682,
    averageOrder: 70.75,
    repeatRate: 34.6,
    chart: [44, 60, 52, 72, 58, 82, 68, 91, 73, 62, 84, 76],
  },
  '90': {
    sales: 134820,
    orders: 1920,
    averageOrder: 70.22,
    repeatRate: 36.2,
    chart: [40, 55, 48, 68, 62, 78, 70, 88, 75, 68, 90, 82],
  },
}

const abandonedCarts = [
  { initials: 'AM', name: 'A. M.', items: 2, total: 124.5, time: '18 min' },
  { initials: 'SK', name: 'S. K.', items: 1, total: 86, time: '42 min' },
  { initials: 'TG', name: 'T. G.', items: 3, total: 215.75, time: '1 hr' },
]

function MarketingDashboard() {
  const { t, i18n } = useTranslation()
  const [period, setPeriod] = useState<Period>('30')
  const [emailEnabled, setEmailEnabled] = useState(true)
  const [smsEnabled, setSmsEnabled] = useState(false)
  const [pointsPerDollar, setPointsPerDollar] = useState('5')
  const [settingsSaved, setSettingsSaved] = useState(false)
  const [campaignModalOpen, setCampaignModalOpen] = useState(false)
  const [campaignName, setCampaignName] = useState('')
  const [campaignChannel, setCampaignChannel] =
    useState<CampaignChannel>('email')
  const [campaignDrafts, setCampaignDrafts] = useState<string[]>([])
  const [campaignNotice, setCampaignNotice] = useState('')

  const metrics = periodData[period]
  const currency = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  })
  const preciseCurrency = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  })
  const number = new Intl.NumberFormat(i18n.resolvedLanguage)

  const exportReport = () => {
    const csv = [
      'Metric,Value',
      `Sales,${metrics.sales}`,
      `Orders,${metrics.orders}`,
      `Average order value,${metrics.averageOrder}`,
      `Repeat purchase rate,${metrics.repeatRate}%`,
    ].join('\n')
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }))
    const link = document.createElement('a')
    link.href = url
    link.download = `growth-report-${period}-days.csv`
    link.click()
    URL.revokeObjectURL(url)
  }

  const createCampaignDraft = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const name = campaignName.trim()
    if (!name) return

    setCampaignDrafts((drafts) => [name, ...drafts])
    setCampaignName('')
    setCampaignModalOpen(false)
    setCampaignNotice(t('marketingDashboard.campaignCreated'))
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#F6F7F9] px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <Sparkles size={17} className="shrink-0 text-amber-700" />
            <span className="font-semibold">
              {t('marketingDashboard.previewNotice')}
            </span>
          </div>

          <section className="mb-8 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="mb-2 text-sm font-bold uppercase tracking-[0.16em] text-[#92713B]">
                {t('marketingDashboard.eyebrow')}
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
                {t('marketingDashboard.title')}
              </h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-600">
                {t('marketingDashboard.description')}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <label className="sr-only" htmlFor="growth-period">
                {t('marketingDashboard.period')}
              </label>
              <select
                id="growth-period"
                value={period}
                onChange={(event) => setPeriod(event.target.value as Period)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm font-medium outline-none focus:border-[#92713B] focus:ring-2 focus:ring-amber-100"
              >
                <option value="7">{t('marketingDashboard.last7Days')}</option>
                <option value="30">{t('marketingDashboard.last30Days')}</option>
                <option value="90">{t('marketingDashboard.last90Days')}</option>
              </select>
              <button
                type="button"
                onClick={exportReport}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
              >
                <Download size={16} />
                {t('marketingDashboard.exportReport')}
              </button>
              <button
                type="button"
                onClick={() => {
                  setCampaignNotice('')
                  setCampaignModalOpen(true)
                }}
                className="inline-flex items-center gap-2 rounded-lg bg-[#172B45] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#263E5D]"
              >
                <Sparkles size={16} />
                {t('marketingDashboard.createCampaign')}
              </button>
            </div>
          </section>

          {campaignNotice && (
            <div
              role="status"
              className="mb-5 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
            >
              {campaignNotice}
            </div>
          )}

          <section
            aria-label={t('marketingDashboard.salesOverview')}
            className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              label={t('marketingDashboard.totalSales')}
              value={currency.format(metrics.sales)}
              change="+12.8%"
              positive
              icon={<Activity size={19} />}
              note={t('marketingDashboard.vsPreviousPeriod')}
            />
            <MetricCard
              label={t('marketingDashboard.completedOrders')}
              value={number.format(metrics.orders)}
              change="+8.2%"
              positive
              icon={<ShoppingBag size={19} />}
              note={t('marketingDashboard.vsPreviousPeriod')}
            />
            <MetricCard
              label={t('marketingDashboard.averageOrder')}
              value={preciseCurrency.format(metrics.averageOrder)}
              change="+2.1%"
              positive
              icon={<ArrowUpRight size={19} />}
              note={t('marketingDashboard.vsPreviousPeriod')}
            />
            <MetricCard
              label={t('marketingDashboard.repeatRate')}
              value={`${metrics.repeatRate}%`}
              change="+3.4%"
              positive
              icon={<UsersRound size={19} />}
              note={t('marketingDashboard.vsPreviousPeriod')}
            />
          </section>

          <section className="mb-6 grid gap-6 lg:grid-cols-[1.65fr_1fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-6 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('marketingDashboard.salesTrend')}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {t('marketingDashboard.salesTrendDescription')}
                  </p>
                </div>
                <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
                  +12.8% {t('marketingDashboard.vsPreviousPeriod')}
                </span>
              </div>
              <div
                role="img"
                aria-label={t('marketingDashboard.salesChartLabel')}
                className="relative flex h-56 items-end gap-2 border-b border-l border-slate-200 px-3 pb-0 pt-3 sm:gap-3"
              >
                <div className="pointer-events-none absolute inset-0 flex flex-col justify-between pb-px pl-3">
                  {[0, 1, 2, 3].map((line) => (
                    <div
                      key={line}
                      className="border-t border-dashed border-slate-100"
                    />
                  ))}
                </div>
                {metrics.chart.map((height, index) => (
                  <div
                    key={`${period}-${index}`}
                    className="relative z-10 flex h-full flex-1 items-end"
                  >
                    <div
                      title={`${height}%`}
                      className={`w-full rounded-t-md transition-all ${
                        index === metrics.chart.length - 2
                          ? 'bg-[#C6A15B]'
                          : 'bg-[#DCE5EF] hover:bg-[#B4C4D7]'
                      }`}
                      style={{ height: `${height}%` }}
                    />
                  </div>
                ))}
              </div>
              <div className="mt-3 flex justify-between text-xs text-slate-400">
                <span>{t('marketingDashboard.periodStart')}</span>
                <span>{t('marketingDashboard.periodEnd')}</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                  <Globe2 size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('marketingDashboard.revenueSources')}
                  </h2>
                  <p className="text-sm text-slate-500">
                    {t('marketingDashboard.revenueSourcesDescription')}
                  </p>
                </div>
              </div>
              <div className="space-y-5">
                <SourceBar
                  label={t('marketingDashboard.organicSearch')}
                  amount={currency.format(Math.round(metrics.sales * 0.38))}
                  percent={38}
                  color="bg-[#263E5D]"
                />
                <SourceBar
                  label={t('marketingDashboard.directTraffic')}
                  amount={currency.format(Math.round(metrics.sales * 0.3))}
                  percent={30}
                  color="bg-[#C6A15B]"
                />
                <SourceBar
                  label={t('marketingDashboard.emailCampaigns')}
                  amount={currency.format(Math.round(metrics.sales * 0.22))}
                  percent={22}
                  color="bg-[#638A78]"
                />
                <SourceBar
                  label={t('marketingDashboard.otherSources')}
                  amount={currency.format(Math.round(metrics.sales * 0.1))}
                  percent={10}
                  color="bg-slate-300"
                />
              </div>
              <p className="mt-5 border-t border-slate-100 pt-4 text-xs leading-5 text-slate-500">
                {t('marketingDashboard.sampleAttributionNote')}
              </p>
            </div>
          </section>

          <section className="mb-6 grid gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                    <Mail size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {t('marketingDashboard.cartRecovery')}
                    </h2>
                    <p className="text-sm text-slate-500">
                      {t('marketingDashboard.cartRecoveryDescription')}
                    </p>
                  </div>
                </div>
                <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                  {t('marketingDashboard.previewMode')}
                </span>
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <RecoveryFlow
                  icon={<Mail size={18} />}
                  title={t('marketingDashboard.emailRecovery')}
                  description={t('marketingDashboard.emailRecoveryDescription')}
                  enabled={emailEnabled}
                  onToggle={() => setEmailEnabled((enabled) => !enabled)}
                  enabledLabel={t('marketingDashboard.enabledInPreview')}
                  pausedLabel={t('marketingDashboard.pausedInPreview')}
                  buttonLabel={
                    emailEnabled
                      ? t('marketingDashboard.pauseFlow')
                      : t('marketingDashboard.enableFlow')
                  }
                />
                <RecoveryFlow
                  icon={<MessageSquare size={18} />}
                  title={t('marketingDashboard.smsRecovery')}
                  description={t('marketingDashboard.smsRecoveryDescription')}
                  enabled={smsEnabled}
                  onToggle={() => setSmsEnabled((enabled) => !enabled)}
                  enabledLabel={t('marketingDashboard.enabledInPreview')}
                  pausedLabel={t('marketingDashboard.pausedInPreview')}
                  buttonLabel={
                    smsEnabled
                      ? t('marketingDashboard.pauseFlow')
                      : t('marketingDashboard.enableFlow')
                  }
                />
              </div>
              <p className="mt-4 rounded-lg bg-slate-50 px-3 py-2.5 text-xs leading-5 text-slate-600">
                {t('marketingDashboard.providerRequired')}
              </p>
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    {t('marketingDashboard.potentialRecovery')}
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    {t('marketingDashboard.sampleCartCount', { count: 24 })}
                  </p>
                </div>
                <p className="text-xl font-bold text-[#172B45]">
                  {currency.format(1840)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                    <Search size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {t('marketingDashboard.seoHealth')}
                    </h2>
                    <p className="text-sm text-slate-500">
                      {t('marketingDashboard.seoDescription')}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold text-slate-900">82</span>
                  <span className="ml-1 text-sm text-slate-500">/100</span>
                </div>
              </div>
              <div className="mb-5 h-2 overflow-hidden rounded-full bg-slate-100">
                <div className="h-full w-[82%] rounded-full bg-emerald-500" />
              </div>
              <div className="space-y-3">
                <SeoCheck
                  status="warning"
                  text={t('marketingDashboard.seoMissingDescriptions')}
                />
                <SeoCheck
                  status="warning"
                  text={t('marketingDashboard.seoMissingTitles')}
                />
                <SeoCheck
                  status="good"
                  text={t('marketingDashboard.seoSitemap')}
                />
              </div>
              <Link
                to="/products"
                className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-[#263E5D] hover:text-[#92713B]"
              >
                {t('marketingDashboard.reviewProducts')}
                <ArrowUpRight size={15} />
              </Link>
              <p className="mt-3 text-xs leading-5 text-slate-500">
                {t('marketingDashboard.sampleSeoNote')}
              </p>
            </div>
          </section>

          <section className="mb-8 grid gap-6 lg:grid-cols-[1.4fr_1fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('marketingDashboard.recentCarts')}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {t('marketingDashboard.recentCartsDescription')}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {t('marketingDashboard.sampleData')}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[460px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                      <th className="pb-3 font-semibold">{t('marketingDashboard.customer')}</th>
                      <th className="pb-3 font-semibold">{t('marketingDashboard.items')}</th>
                      <th className="pb-3 font-semibold">{t('marketingDashboard.cartValue')}</th>
                      <th className="pb-3 font-semibold">{t('marketingDashboard.lastActive')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {abandonedCarts.map((cart) => (
                      <tr
                        key={cart.initials}
                        className="border-b border-slate-50 last:border-0"
                      >
                        <td className="py-3">
                          <div className="flex items-center gap-2.5">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#EDF1F5] text-xs font-bold text-[#263E5D]">
                              {cart.initials}
                            </span>
                            <span className="font-medium text-slate-800">
                              {cart.name}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 text-slate-600">{cart.items}</td>
                        <td className="py-3 font-semibold text-slate-800">
                          {preciseCurrency.format(cart.total)}
                        </td>
                        <td className="py-3 text-slate-500">
                          <span className="inline-flex items-center gap-1">
                            <Clock3 size={13} />
                            {cart.time}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
                  <Gift size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('marketingDashboard.loyaltyProgram')}
                  </h2>
                  <p className="text-sm text-slate-500">
                    {t('marketingDashboard.loyaltyDescription')}
                  </p>
                </div>
              </div>
              <div className="mb-5 grid grid-cols-2 gap-3">
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">
                    {t('marketingDashboard.members')}
                  </p>
                  <p className="mt-1 text-xl font-bold text-slate-900">1,248</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3.5">
                  <p className="text-xs text-slate-500">
                    {t('marketingDashboard.pointsRedeemed')}
                  </p>
                  <p className="mt-1 text-xl font-bold text-slate-900">8,420</p>
                </div>
              </div>
              <form
                onSubmit={(event) => {
                  event.preventDefault()
                  setSettingsSaved(true)
                }}
                className="flex flex-wrap items-end gap-3"
              >
                <label className="flex-1 text-sm font-medium text-slate-700">
                  {t('marketingDashboard.earnRate')}
                  <span className="mt-1.5 flex items-center rounded-lg border border-slate-300 bg-white px-3 focus-within:border-[#92713B] focus-within:ring-2 focus-within:ring-amber-100">
                    <input
                      type="number"
                      min="1"
                      max="100"
                      value={pointsPerDollar}
                      onChange={(event) => {
                        setPointsPerDollar(event.target.value)
                        setSettingsSaved(false)
                      }}
                      className="w-16 py-2.5 text-sm outline-none"
                      aria-label={t('marketingDashboard.earnRate')}
                    />
                    <span className="text-sm text-slate-500">
                      {t('marketingDashboard.pointsPerDollar')}
                    </span>
                  </span>
                </label>
                <button
                  type="submit"
                  className="rounded-lg bg-[#172B45] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#263E5D]"
                >
                  {t('marketingDashboard.saveSettings')}
                </button>
              </form>
              {settingsSaved && (
                <p role="status" className="mt-3 text-xs font-medium text-emerald-700">
                  {t('marketingDashboard.settingsSaved')}
                </p>
              )}
              <p className="mt-3 text-xs leading-5 text-slate-500">
                {t('marketingDashboard.sampleLoyaltyNote')}
              </p>
            </div>
          </section>

          <section className="rounded-2xl bg-[#172B45] p-5 text-white sm:p-6">
            <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
              <div>
                <div className="flex items-center gap-2 text-sm font-semibold text-[#E6C77F]">
                  <Sparkles size={16} />
                  {t('marketingDashboard.campaigns')}
                </div>
                <p className="mt-2 text-lg font-bold">
                  {t('marketingDashboard.campaignDraftCount', {
                    count: campaignDrafts.length,
                  })}
                </p>
                <p className="mt-1 text-sm text-slate-300">
                  {campaignDrafts.length
                    ? campaignDrafts.join(' · ')
                    : t('marketingDashboard.noCampaigns')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setCampaignNotice('')
                  setCampaignModalOpen(true)
                }}
                className="rounded-lg bg-[#D9B66F] px-4 py-2.5 text-sm font-bold text-[#172B45] transition hover:bg-white"
              >
                {t('marketingDashboard.createCampaign')}
              </button>
            </div>
          </section>
        </div>
      </main>
      <Footer />

      {campaignModalOpen && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/50 p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) {
              setCampaignModalOpen(false)
            }
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="campaign-dialog-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="mb-5 flex items-start justify-between gap-4">
              <div>
                <h2
                  id="campaign-dialog-title"
                  className="text-xl font-bold text-slate-900"
                >
                  {t('marketingDashboard.createCampaign')}
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  {t('marketingDashboard.campaignDraftDescription')}
                </p>
              </div>
              <button
                type="button"
                aria-label={t('marketingDashboard.close')}
                onClick={() => setCampaignModalOpen(false)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>
            <form onSubmit={createCampaignDraft} className="space-y-4">
              <label className="block text-sm font-semibold text-slate-700">
                {t('marketingDashboard.campaignName')}
                <input
                  autoFocus
                  required
                  maxLength={80}
                  value={campaignName}
                  onChange={(event) => setCampaignName(event.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#92713B] focus:ring-2 focus:ring-amber-100"
                  placeholder={t('marketingDashboard.campaignNamePlaceholder')}
                />
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                {t('marketingDashboard.channel')}
                <select
                  value={campaignChannel}
                  onChange={(event) =>
                    setCampaignChannel(event.target.value as CampaignChannel)
                  }
                  className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-[#92713B] focus:ring-2 focus:ring-amber-100"
                >
                  <option value="email">{t('marketingDashboard.email')}</option>
                  <option value="sms">{t('marketingDashboard.sms')}</option>
                  <option value="both">{t('marketingDashboard.bothChannels')}</option>
                </select>
              </label>
              <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-900">
                {t('marketingDashboard.campaignDraftNotice', {
                  channel: t(`marketingDashboard.${campaignChannel}`),
                })}
              </p>
              <div className="flex justify-end gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setCampaignModalOpen(false)}
                  className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {t('marketingDashboard.cancel')}
                </button>
                <button
                  type="submit"
                  className="rounded-lg bg-[#172B45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#263E5D]"
                >
                  {t('marketingDashboard.saveDraft')}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </>
  )
}

function MetricCard({
  label,
  value,
  change,
  positive,
  icon,
  note,
}: {
  label: string
  value: string
  change: string
  positive: boolean
  icon: ReactNode
  note: string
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
      <div className="mt-2 flex items-center gap-1.5 text-xs">
        <span
          className={`inline-flex items-center font-semibold ${
            positive ? 'text-emerald-700' : 'text-rose-700'
          }`}
        >
          {positive ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
          {change}
        </span>
        <span className="text-slate-400">{note}</span>
      </div>
    </article>
  )
}

function SourceBar({
  label,
  amount,
  percent,
  color,
}: {
  label: string
  amount: string
  percent: number
  color: string
}) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-slate-700">{label}</span>
        <span className="text-slate-500">
          {amount} <span className="ml-1 text-xs">({percent}%)</span>
        </span>
      </div>
      <div className="h-2 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${color}`} style={{ width: `${percent}%` }} />
      </div>
    </div>
  )
}

function RecoveryFlow({
  icon,
  title,
  description,
  enabled,
  onToggle,
  enabledLabel,
  pausedLabel,
  buttonLabel,
}: {
  icon: ReactNode
  title: string
  description: string
  enabled: boolean
  onToggle: () => void
  enabledLabel: string
  pausedLabel: string
  buttonLabel: string
}) {
  const { t } = useTranslation()

  return (
    <article className="rounded-xl border border-slate-200 p-4">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[#263E5D]">{icon}</span>
        <span
          className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
            enabled
              ? 'bg-emerald-50 text-emerald-700'
              : 'bg-slate-100 text-slate-600'
          }`}
        >
          {enabled ? enabledLabel : pausedLabel}
        </span>
      </div>
      <h3 className="mt-3 text-sm font-bold text-slate-900">{title}</h3>
      <p className="mt-1 min-h-10 text-xs leading-5 text-slate-500">
        {description}
      </p>
      <button
        type="button"
        aria-pressed={enabled}
        onClick={onToggle}
        className="mt-3 text-xs font-semibold text-[#263E5D] underline-offset-2 hover:underline"
      >
        {buttonLabel}
      </button>
      <span className="sr-only">{t('marketingDashboard.previewOnly')}</span>
    </article>
  )
}

function SeoCheck({ status, text }: { status: 'good' | 'warning'; text: string }) {
  return (
    <div className="flex items-center gap-2.5 text-sm">
      {status === 'good' ? (
        <CheckCircle2 size={17} className="shrink-0 text-emerald-600" />
      ) : (
        <span className="flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-full bg-amber-100 text-[10px] font-bold text-amber-800">
          !
        </span>
      )}
      <span className="text-slate-700">{text}</span>
    </div>
  )
}

export default MarketingDashboard
