import { useState, type FormEvent } from 'react'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  BellRing,
  Check,
  CheckCircle2,
  MapPin,
  Package,
  Printer,
  Radio,
  Truck,
} from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'

type CarrierOption = {
  id: string
  name: string
  service: string
  deliveryDays: number
  baseRate: number
  perKgRate: number
}

type Shipment = {
  trackingNumber: string
  carrier: string
  origin: string
  destination: string
  statusKey: 'labelCreated' | 'inTransit' | 'outForDelivery' | 'delivered'
  stage: number
  eta: string
}

const carriers: CarrierOption[] = [
  {
    id: 'dhl-express',
    name: 'DHL Express',
    service: 'International priority',
    deliveryDays: 2,
    baseRate: 22,
    perKgRate: 8.5,
  },
  {
    id: 'ups-worldwide',
    name: 'UPS Worldwide',
    service: 'Worldwide saver',
    deliveryDays: 3,
    baseRate: 18,
    perKgRate: 7.25,
  },
  {
    id: 'fedex-connect',
    name: 'FedEx',
    service: 'International connect',
    deliveryDays: 4,
    baseRate: 15,
    perKgRate: 6.5,
  },
  {
    id: 'habesha-local',
    name: 'Habesha Delivery',
    service: 'Local last-mile',
    deliveryDays: 1,
    baseRate: 6,
    perKgRate: 2.75,
  },
]

const initialShipments: Shipment[] = [
  {
    trackingNumber: 'HM-DEMO-10421',
    carrier: 'DHL Express',
    origin: 'Addis Ababa, Ethiopia',
    destination: 'Addis Ababa, ET',
    statusKey: 'inTransit',
    stage: 3,
    eta: 'Dec 04, 2026',
  },
  {
    trackingNumber: 'HM-DEMO-10422',
    carrier: 'UPS Worldwide',
    origin: 'Addis Ababa, Ethiopia',
    destination: 'Nairobi, KE',
    statusKey: 'outForDelivery',
    stage: 4,
    eta: 'Today',
  },
  {
    trackingNumber: 'HM-DEMO-10423',
    carrier: 'FedEx',
    origin: 'Addis Ababa, Ethiopia',
    destination: 'London, GB',
    statusKey: 'delivered',
    stage: 5,
    eta: 'Delivered',
  },
]

const trackingSteps = [
  'orderConfirmed',
  'labelCreated',
  'pickedUp',
  'inTransit',
  'outForDelivery',
  'delivered',
] as const

function ShippingDashboard() {
  const { t, i18n } = useTranslation()
  const [origin, setOrigin] = useState('Addis Ababa, Ethiopia')
  const [destination, setDestination] = useState('Nairobi, Kenya')
  const [weightKg, setWeightKg] = useState('1.5')
  const [lengthCm, setLengthCm] = useState('30')
  const [widthCm, setWidthCm] = useState('20')
  const [heightCm, setHeightCm] = useState('12')
  const [selectedCarrierId, setSelectedCarrierId] = useState('ups-worldwide')
  const [shipments, setShipments] = useState(initialShipments)
  const [trackingQuery, setTrackingQuery] = useState(initialShipments[0].trackingNumber)
  const [activeTracking, setActiveTracking] = useState(initialShipments[0].trackingNumber)
  const [trackingError, setTrackingError] = useState('')
  const [labelPreview, setLabelPreview] = useState<Shipment | null>(null)

  const currency = new Intl.NumberFormat(i18n.resolvedLanguage, {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 2,
  })

  const actualWeight = Number(weightKg) || 0
  const volumetricWeight =
    ((Number(lengthCm) || 0) * (Number(widthCm) || 0) * (Number(heightCm) || 0)) /
    5000
  const billableWeight = Math.max(actualWeight, volumetricWeight)
  const selectedShipment = shipments.find(
    (shipment) => shipment.trackingNumber === activeTracking,
  )

  const getRate = (carrier: CarrierOption) =>
    carrier.baseRate + billableWeight * carrier.perKgRate

  const trackShipment = () => {
    const trackingNumber = trackingQuery.trim().toUpperCase()
    const shipment = shipments.find(
      (entry) => entry.trackingNumber.toUpperCase() === trackingNumber,
    )

    if (!shipment) {
      setTrackingError(t('shippingDashboard.trackingNotFound'))
      return
    }

    setTrackingError('')
    setActiveTracking(shipment.trackingNumber)
    setTrackingQuery(shipment.trackingNumber)
  }

  const createLabelPreview = () => {
    const carrier = carriers.find((option) => option.id === selectedCarrierId)
    if (!carrier || !origin.trim() || !destination.trim() || billableWeight <= 0) {
      return
    }

    const previewNumber = `PREVIEW-${String(shipments.length + 1001).padStart(5, '0')}`
    const shipment: Shipment = {
      trackingNumber: previewNumber,
      carrier: carrier.name,
      origin: origin.trim(),
      destination: destination.trim(),
      statusKey: 'labelCreated',
      stage: 1,
      eta: t('shippingDashboard.estimatedDays', {
        count: carrier.deliveryDays,
      }),
    }

    setShipments((current) => [shipment, ...current])
    setLabelPreview(shipment)
    setTrackingQuery(shipment.trackingNumber)
    setActiveTracking(shipment.trackingNumber)
    setTrackingError('')
  }

  const searchTracking = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    trackShipment()
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#F6F7F9] px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <Radio size={17} className="mt-0.5 shrink-0 text-amber-700" />
            <p className="font-semibold">{t('shippingDashboard.previewNotice')}</p>
          </div>

          <section className="mb-7">
            <p className="mb-2 text-sm font-bold uppercase tracking-[0.16em] text-[#92713B]">
              {t('shippingDashboard.eyebrow')}
            </p>
            <h1 className="text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
              {t('shippingDashboard.title')}
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              {t('shippingDashboard.description')}
            </p>
          </section>

          <section className="mb-6 grid gap-6 xl:grid-cols-[1.2fr_0.8fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                  <Package size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('shippingDashboard.rateCalculator')}
                  </h2>
                  <p className="text-sm text-slate-500">
                    {t('shippingDashboard.rateDescription')}
                  </p>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <TextField
                  label={t('shippingDashboard.origin')}
                  value={origin}
                  onChange={setOrigin}
                />
                <TextField
                  label={t('shippingDashboard.destination')}
                  value={destination}
                  onChange={setDestination}
                />
              </div>

              <div className="mt-5">
                <h3 className="mb-3 text-sm font-bold text-slate-800">
                  {t('shippingDashboard.packageDetails')}
                </h3>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <NumberField
                    label={t('shippingDashboard.weight')}
                    suffix="kg"
                    value={weightKg}
                    onChange={setWeightKg}
                    min="0.1"
                    step="0.1"
                  />
                  <NumberField
                    label={t('shippingDashboard.length')}
                    suffix="cm"
                    value={lengthCm}
                    onChange={setLengthCm}
                    min="1"
                  />
                  <NumberField
                    label={t('shippingDashboard.width')}
                    suffix="cm"
                    value={widthCm}
                    onChange={setWidthCm}
                    min="1"
                  />
                  <NumberField
                    label={t('shippingDashboard.height')}
                    suffix="cm"
                    value={heightCm}
                    onChange={setHeightCm}
                    min="1"
                  />
                </div>
                <p className="mt-2 text-xs text-slate-500">
                  {t('shippingDashboard.billableWeight', {
                    weight: billableWeight.toFixed(2),
                  })}
                  {' · '}
                  {t('shippingDashboard.volumetricNote')}
                </p>
              </div>

              <div className="mt-6 border-t border-slate-100 pt-5">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-bold text-slate-800">
                      {t('shippingDashboard.carrierRates')}
                    </h3>
                    <p className="mt-1 text-xs text-slate-500">
                      {t('shippingDashboard.exampleRatesOnly')}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">
                    {t('shippingDashboard.quoteCurrency')}
                  </span>
                </div>
                <div className="space-y-3">
                  {carriers.map((carrier) => {
                    const selected = selectedCarrierId === carrier.id

                    return (
                      <button
                        key={carrier.id}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setSelectedCarrierId(carrier.id)}
                        className={`flex w-full flex-wrap items-center justify-between gap-4 rounded-xl border p-4 text-left transition ${
                          selected
                            ? 'border-[#263E5D] bg-[#F4F7FA] ring-1 ring-[#263E5D]'
                            : 'border-slate-200 hover:border-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-lg ${
                              selected
                                ? 'bg-[#263E5D] text-white'
                                : 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <Truck size={18} />
                          </span>
                          <span>
                            <span className="block text-sm font-bold text-slate-900">
                              {carrier.name}
                            </span>
                            <span className="mt-0.5 block text-xs text-slate-500">
                              {carrier.service}
                            </span>
                          </span>
                        </div>
                        <span className="ml-auto flex items-center gap-5">
                          <span className="text-right">
                            <span className="block text-sm font-bold text-slate-900">
                              {currency.format(getRate(carrier))}
                            </span>
                            <span className="mt-0.5 block text-xs text-slate-500">
                              {t('shippingDashboard.estimatedDays', {
                                count: carrier.deliveryDays,
                              })}
                            </span>
                          </span>
                          <span
                            className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                              selected
                                ? 'border-[#263E5D] bg-[#263E5D] text-white'
                                : 'border-slate-300'
                            }`}
                          >
                            {selected && <Check size={13} />}
                          </span>
                        </span>
                      </button>
                    )
                  })}
                </div>
                <button
                  type="button"
                  onClick={createLabelPreview}
                  disabled={
                    !origin.trim() || !destination.trim() || billableWeight <= 0
                  }
                  className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-[#172B45] px-4 py-3 text-sm font-semibold text-white transition hover:bg-[#263E5D] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Printer size={16} />
                  {t('shippingDashboard.createLabelPreview')}
                </button>
              </div>
            </div>

            <div className="space-y-6">
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-5 flex items-center gap-3">
                  <div className="rounded-xl bg-amber-50 p-2.5 text-amber-700">
                    <Printer size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {t('shippingDashboard.labelPreview')}
                    </h2>
                    <p className="text-sm text-slate-500">
                      {t('shippingDashboard.labelPreviewDescription')}
                    </p>
                  </div>
                </div>
                {labelPreview ? (
                  <div className="relative overflow-hidden rounded-xl border-2 border-dashed border-slate-300 bg-white p-5">
                    <span className="absolute right-2 top-3 rotate-12 border-2 border-rose-500 px-2 py-1 text-[10px] font-black uppercase tracking-wider text-rose-600">
                      {t('shippingDashboard.notValidLabel')}
                    </span>
                    <p className="text-xs font-bold uppercase tracking-widest text-slate-500">
                      {labelPreview.carrier}
                    </p>
                    <p className="mt-6 text-xs font-semibold uppercase text-slate-500">
                      {t('shippingDashboard.shipFrom')}
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      {labelPreview.origin}
                    </p>
                    <ArrowRight size={18} className="my-3 text-slate-400" />
                    <p className="text-xs font-semibold uppercase text-slate-500">
                      {t('shippingDashboard.shipTo')}
                    </p>
                    <p className="text-sm font-bold text-slate-900">
                      {labelPreview.destination}
                    </p>
                    <div className="mt-5 border-t border-dashed border-slate-300 pt-3">
                      <p className="text-xs text-slate-500">
                        {t('shippingDashboard.previewTrackingNumber')}
                      </p>
                      <p className="font-mono text-lg font-bold tracking-wide text-slate-900">
                        {labelPreview.trackingNumber}
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="flex min-h-52 flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 px-5 text-center">
                    <Printer size={26} className="text-slate-400" />
                    <p className="mt-3 text-sm font-semibold text-slate-700">
                      {t('shippingDashboard.noLabelYet')}
                    </p>
                    <p className="mt-1 max-w-xs text-xs leading-5 text-slate-500">
                      {t('shippingDashboard.labelPreviewHint')}
                    </p>
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-4 flex items-center gap-3">
                  <div className="rounded-xl bg-violet-50 p-2.5 text-violet-700">
                    <BellRing size={20} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      {t('shippingDashboard.customerUpdates')}
                    </h2>
                    <p className="text-sm text-slate-500">
                      {t('shippingDashboard.customerUpdatesDescription')}
                    </p>
                  </div>
                </div>
                <div className="flex items-start gap-3 rounded-lg bg-slate-50 p-3">
                  <CheckCircle2 size={17} className="mt-0.5 shrink-0 text-emerald-600" />
                  <p className="text-xs leading-5 text-slate-600">
                    {t('shippingDashboard.webhookNotice')}
                  </p>
                </div>
              </section>
            </div>
          </section>

          <section className="mb-8 grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('shippingDashboard.shipments')}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {t('shippingDashboard.shipmentsDescription')}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {t('shippingDashboard.sampleData')}
                </span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                      <th className="pb-3 font-semibold">{t('shippingDashboard.trackingNumber')}</th>
                      <th className="pb-3 font-semibold">{t('shippingDashboard.carrier')}</th>
                      <th className="pb-3 font-semibold">{t('shippingDashboard.destination')}</th>
                      <th className="pb-3 font-semibold">{t('shippingDashboard.status')}</th>
                      <th className="pb-3 font-semibold">{t('shippingDashboard.eta')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {shipments.map((shipment) => (
                      <tr
                        key={shipment.trackingNumber}
                        className={`border-b border-slate-50 last:border-0 ${
                          activeTracking === shipment.trackingNumber
                            ? 'bg-blue-50/50'
                            : ''
                        }`}
                      >
                        <td className="py-3">
                          <button
                            type="button"
                            onClick={() => {
                              setActiveTracking(shipment.trackingNumber)
                              setTrackingQuery(shipment.trackingNumber)
                              setTrackingError('')
                            }}
                            className="font-mono text-xs font-semibold text-[#263E5D] hover:underline"
                          >
                            {shipment.trackingNumber}
                          </button>
                        </td>
                        <td className="py-3 text-slate-700">{shipment.carrier}</td>
                        <td className="py-3 text-slate-600">{shipment.destination}</td>
                        <td className="py-3 text-slate-700">
                          {t(`shippingDashboard.${shipment.statusKey}`)}
                        </td>
                        <td className="py-3 text-slate-600">{shipment.eta}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex items-center gap-3">
                <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">
                  <MapPin size={20} />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('shippingDashboard.liveTracking')}
                  </h2>
                  <p className="text-sm text-slate-500">
                    {t('shippingDashboard.trackingDescription')}
                  </p>
                </div>
              </div>
              <form onSubmit={searchTracking} className="flex gap-2">
                <label className="sr-only" htmlFor="shipment-tracking">
                  {t('shippingDashboard.trackingNumber')}
                </label>
                <input
                  id="shipment-tracking"
                  value={trackingQuery}
                  onChange={(event) => {
                    setTrackingQuery(event.target.value)
                    setTrackingError('')
                  }}
                  placeholder={t('shippingDashboard.trackingPlaceholder')}
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2.5 font-mono text-sm outline-none focus:border-[#92713B] focus:ring-2 focus:ring-amber-100"
                />
                <button
                  type="submit"
                  className="rounded-lg bg-[#172B45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#263E5D]"
                >
                  {t('shippingDashboard.track')}
                </button>
              </form>
              {trackingError && (
                <p role="alert" className="mt-3 text-sm text-rose-700">
                  {trackingError}
                </p>
              )}
              {selectedShipment && (
                <>
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2.5">
                    <span className="font-mono text-xs font-semibold text-slate-700">
                      {selectedShipment.trackingNumber}
                    </span>
                    <span className="text-xs font-semibold text-[#263E5D]">
                      {t(`shippingDashboard.${selectedShipment.statusKey}`)}
                    </span>
                  </div>
                  <ol className="mt-5 space-y-0">
                    {trackingSteps.map((step, index) => {
                      const complete = index <= selectedShipment.stage
                      const current = index === selectedShipment.stage
                      const time = trackingTimes[index]

                      return (
                        <li key={step} className="flex gap-3">
                          <div className="flex flex-col items-center">
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${
                                current
                                  ? 'bg-[#263E5D] text-white'
                                  : complete
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : 'bg-slate-100 text-slate-400'
                              }`}
                            >
                              {complete ? (
                                <Check size={14} />
                              ) : (
                                <span className="h-2 w-2 rounded-full bg-current" />
                              )}
                            </span>
                            {index < trackingSteps.length - 1 && (
                              <span
                                className={`my-1 min-h-5 w-px flex-1 ${
                                  complete ? 'bg-emerald-200' : 'bg-slate-200'
                                }`}
                              />
                            )}
                          </div>
                          <div className="pb-4">
                            <p
                              className={`text-sm ${
                                complete
                                  ? 'font-semibold text-slate-800'
                                  : 'text-slate-400'
                              }`}
                            >
                              {t(`shippingDashboard.${step}`)}
                            </p>
                            {complete && (
                              <p className="mt-0.5 text-xs text-slate-500">{time}</p>
                            )}
                          </div>
                        </li>
                      )
                    })}
                  </ol>
                </>
              )}
              <p className="mt-1 text-xs leading-5 text-slate-500">
                {t('shippingDashboard.trackingPreviewNote')}
              </p>
            </div>
          </section>
        </div>
      </main>
      <Footer />
    </>
  )
}

const trackingTimes = [
  'Dec 01 · 9:15 AM',
  'Dec 01 · 9:42 AM',
  'Dec 02 · 8:10 AM',
  'Dec 02 · 11:35 AM',
  'Dec 03 · 9:00 AM',
  'Dec 04 · 2:30 PM',
]

function TextField({
  label,
  value,
  onChange,
}: {
  label: string
  value: string
  onChange: (value: string) => void
}) {
  return (
    <label className="block text-sm font-semibold text-slate-700">
      {label}
      <span className="mt-1.5 flex items-center gap-2 rounded-lg border border-slate-300 px-3 focus-within:border-[#92713B] focus-within:ring-2 focus-within:ring-amber-100">
        <MapPin size={15} className="shrink-0 text-slate-400" />
        <input
          required
          maxLength={120}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full py-2.5 text-sm font-normal text-slate-800 outline-none"
        />
      </span>
    </label>
  )
}

function NumberField({
  label,
  suffix,
  value,
  onChange,
  min,
  step,
}: {
  label: string
  suffix: string
  value: string
  onChange: (value: string) => void
  min: string
  step?: string
}) {
  return (
    <label className="block text-xs font-semibold text-slate-600">
      {label}
      <span className="mt-1 flex items-center rounded-lg border border-slate-300 px-2 focus-within:border-[#92713B] focus-within:ring-2 focus-within:ring-amber-100">
        <input
          type="number"
          min={min}
          step={step}
          required
          value={value}
          onChange={(event) => onChange(event.target.value)}
          className="w-full min-w-0 py-2.5 text-sm font-normal text-slate-800 outline-none"
        />
        <span className="text-xs text-slate-400">{suffix}</span>
      </span>
    </label>
  )
}

export default ShippingDashboard
