import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import {
  ArrowRight,
  Camera,
  Check,
  Heart,
  ImagePlus,
  Mic,
  MicOff,
  PackageCheck,
  Sparkles,
  WandSparkles,
  X,
} from 'lucide-react'
import { type Product, type ProductCategory } from '../../data/products'
import { getProducts } from '../../services/productApi'
import { toCatalogDisplayProduct } from '../../services/catalogProductView'
import { getRecentlyViewedIds } from '../../features/discovery/recentProducts'
import {
  getCategoryName,
} from '../../i18n/catalog'

const complementaryCategories: Partial<
  Record<ProductCategory, ProductCategory[]>
> = {
  'Fashion & Clothing': ['Beauty & Personal Care', 'Classic White Sneakers'],
  'Traditional Elegance': ['Beauty & Personal Care', 'Classic White Sneakers'],
  'Classic White Sneakers': ['Fashion & Clothing', 'Classic Casual Jacket'],
  'Classic Casual Jacket': ['Classic White Sneakers', 'Fashion & Clothing'],
  'Modern Cookware Set': ['Kitchen Utensil Set', 'Kitchen Materials'],
  'Kitchen Utensil Set': ['Modern Cookware Set', 'Kitchen Materials'],
  'Modern Living Room Sofa': ['Home Decoration', 'Modern Wall Decoration'],
  'Minimalist Wooden Chair': ['Home Decoration', 'Modern Wall Decoration'],
  'Modern Wall Decoration': ['Furniture', 'Home Decoration'],
  Furniture: ['Home Decoration', 'Modern Wall Decoration'],
  'Beauty & Personal Care': ['Fashion & Clothing', 'Traditional Elegance'],
  'Home Decoration': ['Furniture', 'Modern Wall Decoration'],
}

interface RecognitionResult {
  readonly 0: { readonly transcript: string }
}

interface RecognitionEvent {
  readonly results: ArrayLike<RecognitionResult>
}

interface SpeechRecognitionLike {
  lang: string
  interimResults: boolean
  onresult: ((event: RecognitionEvent) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

interface SpeechRecognitionWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike
  webkitSpeechRecognition?: new () => SpeechRecognitionLike
}

const etb = (amount: number) => new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB', maximumFractionDigits: 2 }).format(amount)

function ProductTile({
  product,
  onTryOn,
  badge,
}: {
  product: Product
  onTryOn: (product: Product) => void
  badge?: string
}) {
  const { t } = useTranslation()

  return (
    <article className="group min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white transition hover:-translate-y-1 hover:shadow-lg">
      <Link to={`/products/${product.id}`} className="relative block">
        <img
          src={product.image}
          alt={product.name}
          onError={(event) => { event.currentTarget.src = '/catalog-image-placeholder.svg' }}
          loading="lazy"
          className="h-44 w-full bg-gray-100 object-cover sm:h-52"
        />
        {badge && (
          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-xs font-semibold text-[#14243A]">
            {t(`discovery.${badge}`)}
          </span>
        )}
      </Link>
      <div className="p-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-[#A47D3D]">
          {getCategoryName(product.category)}
        </p>
        <Link
          to={`/products/${product.id}`}
          className="mt-1 block truncate font-bold text-[#14243A] hover:text-[#A47D3D]"
        >
          {product.name}
        </Link>
        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="font-bold text-[#14243A]">
            {etb(product.price)}
          </span>
          <button
            type="button"
            onClick={() => onTryOn(product)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#14243A]/15 px-2.5 py-2 text-xs font-semibold text-[#14243A] hover:border-[#A47D3D] hover:text-[#A47D3D]"
          >
            <Camera size={14} />
            {t('discovery.preview')}
          </button>
        </div>
      </div>
    </article>
  )
}

function ShoppingDiscovery() {
  const { t, i18n } = useTranslation()
  const [products, setProducts] = useState<Product[]>([])
  const [catalogError, setCatalogError] = useState(false)
  const [recentIds] = useState<number[]>(getRecentlyViewedIds)
  const [visualCategory, setVisualCategory] =
    useState<ProductCategory>('Fashion & Clothing')
  const [photoPreview, setPhotoPreview] = useState('')
  const [photoError, setPhotoError] = useState('')
  const [visualSearchDone, setVisualSearchDone] = useState(false)
  const [voiceQuery, setVoiceQuery] = useState('')
  const [voiceResults, setVoiceResults] = useState<Product[] | null>(null)
  const [voiceError, setVoiceError] = useState('')
  const [isListening, setIsListening] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [cameraError, setCameraError] = useState('')
  const [cameraReady, setCameraReady] = useState(false)
  const [overlayOpacity, setOverlayOpacity] = useState(75)
  const [overlaySize, setOverlaySize] = useState(50)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)

  useEffect(() => {
    let active = true
    getProducts().then((items) => {
      if (active) setProducts(items.filter((item) => item.stock > 0).map(toCatalogDisplayProduct))
    }).catch(() => {
      if (active) setCatalogError(true)
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current
    }
  }, [selectedProduct, cameraReady])

  useEffect(() => {
    return () => {
      streamRef.current?.getTracks().forEach((track) => track.stop())
      recognitionRef.current?.stop()
    }
  }, [])

  useEffect(
    () => () => {
      if (photoPreview) URL.revokeObjectURL(photoPreview)
    },
    [photoPreview],
  )

  const recentProducts = recentIds
    .map((id) => products.find((product) => product.id === id))
    .filter((product): product is Product => product !== undefined)
  const visualCategories = [...new Set(products.map((product) => product.category))]
  const anchorProduct = recentProducts[0]
  const recommendedProducts = anchorProduct
    ? products.filter(
        (product) =>
          product.id !== anchorProduct.id &&
          (product.category === anchorProduct.category ||
            product.category === 'Fashion & Clothing'),
      )
    : products.filter((product) =>
        ['Fashion & Clothing', 'Furniture', 'Beauty & Personal Care'].includes(
          product.category,
        ),
      )
  const pairedProducts = anchorProduct
    ? products.filter(
        (product) =>
          product.id !== anchorProduct.id &&
          complementaryCategories[anchorProduct.category]?.includes(
            product.category,
          ),
      )
    : products.filter((product) =>
        ['Modern Cookware Set', 'Kitchen Utensil Set', 'Furniture'].includes(
          product.category,
        ),
      )
  const visualMatches = products
    .filter((product) => product.category === visualCategory)
    .slice(0, 3)

  function handlePhotoChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    if (!file.type.startsWith('image/')) {
      setPhotoError('discovery.imageError')
      return
    }

    if (photoPreview) URL.revokeObjectURL(photoPreview)
    setPhotoPreview(URL.createObjectURL(file))
    setPhotoError('')
    setVisualSearchDone(false)
  }

  function startVoiceSearch() {
    const speechWindow = window as SpeechRecognitionWindow
    const Recognition =
      speechWindow.SpeechRecognition ?? speechWindow.webkitSpeechRecognition
    if (!Recognition) {
      setVoiceError('discovery.voiceNotSupported')
      return
    }

    setVoiceError('')
    const recognition = new Recognition()
    recognition.lang = i18n.resolvedLanguage ?? 'en'
    recognition.interimResults = false
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript
      if (transcript) setVoiceQuery(transcript)
      setIsListening(false)
    }
    recognition.onerror = () => {
      setVoiceError('discovery.voiceNoHear')
      setIsListening(false)
    }
    recognition.onend = () => setIsListening(false)
    recognitionRef.current = recognition
    setIsListening(true)
    try {
      recognition.start()
    } catch (error) {
      console.error('Could not start voice search.', error)
      setVoiceError('discovery.voiceStartFailed')
      setIsListening(false)
    }
  }

  function stopCamera() {
    streamRef.current?.getTracks().forEach((track) => track.stop())
    streamRef.current = null
    setCameraReady(false)
  }

  function searchCatalog(query: string) {
    const stopWords = new Set([
      'a',
      'an',
      'and',
      'for',
      'find',
      'i',
      'me',
      'my',
      'of',
      'please',
      'show',
      'the',
      'to',
      'want',
      'with',
    ])
    const synonyms: Record<string, string[]> = {
      couch: ['sofa'],
      couches: ['sofa'],
      makeup: ['beauty'],
      shoes: ['sneaker', 'footwear'],
      sneakers: ['sneaker'],
    }
    const terms = (query.toLowerCase().match(/[a-z0-9]+/g) ?? []).filter(
      (term) => !stopWords.has(term),
    )
    const expandedTerms = new Set(
      terms.flatMap((term) => [term, ...(synonyms[term] ?? [])]),
    )
    const matches = products
      .map((product) => {
        const searchableText =
          `${product.name} ${product.category} ${product.description}`.toLowerCase()
        const score = Array.from(expandedTerms).reduce(
          (total, term) => total + (searchableText.includes(term) ? 1 : 0),
          0,
        )
        return { product, score }
      })
      .filter(({ score }) => score > 0)
      .sort((first, second) => second.score - first.score)
      .slice(0, 4)
      .map(({ product }) => product)

    setVoiceResults(matches)
  }

  async function openPreview(product: Product) {
    setSelectedProduct(product)
    setCameraError('')
    setCameraReady(false)
    try {
      if (!navigator.mediaDevices?.getUserMedia) {
        setCameraError('discovery.cameraUnavailable')
        return
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: false,
        video: { facingMode: 'user' },
      })
      streamRef.current = stream
      setCameraReady(true)
    } catch (error) {
      console.error('Could not start camera preview.', error)
      setCameraError('discovery.cameraPermission')
    }
  }

  function closePreview() {
    stopCamera()
    setSelectedProduct(null)
    setCameraError('')
  }

  return (
    <section className="mx-auto max-w-7xl px-5 py-14 sm:px-8 lg:py-20">
      <div className="mb-9 max-w-2xl">
        <p className="mb-3 inline-flex items-center gap-2 text-sm font-bold uppercase tracking-[0.18em] text-[#A47D3D]">
          <Sparkles size={16} />
          {t('discovery.eyebrow')}
        </p>
        <h2 className="text-3xl font-bold text-[#14243A] sm:text-4xl">
          {t('discovery.headline')}
        </h2>
        <p className="mt-3 leading-7 text-gray-500">
          {t('discovery.description')}
        </p>
      </div>
      {catalogError && <p role="alert" className="mb-6 rounded-lg bg-red-50 p-4 text-sm text-red-800">{t('databaseProducts.loadError')}</p>}
      {!products.length && !catalogError && <p role="status" className="mb-6 rounded-lg bg-slate-50 p-4 text-sm text-slate-700">{t('databaseProducts.refreshing')}</p>}

      <div className="grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#F7F1E5] p-3 text-[#A47D3D]">
              <ImagePlus size={22} />
            </div>
            <div>
              <h3 className="text-xl font-bold text-[#14243A]">{t('discovery.searchPhoto')}</h3>
              <p className="mt-1 text-sm leading-6 text-gray-500">
                {t('discovery.photoDescription')}
              </p>
            </div>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoChange}
            className="sr-only"
            aria-label={t('discovery.uploadLabel')}
          />

          <div className="mt-5 grid gap-4 sm:grid-cols-[150px_1fr]">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex min-h-36 flex-col items-center justify-center overflow-hidden rounded-xl border-2 border-dashed border-gray-300 bg-gray-50 text-center hover:border-[#A47D3D]"
            >
              {photoPreview ? (
                <img
                  src={photoPreview}
                  alt={t('discovery.selectedInspiration')}
                  className="h-36 w-full object-cover"
                />
              ) : (
                <>
                  <ImagePlus size={25} className="mb-2 text-[#A47D3D]" />
                  <span className="text-sm font-semibold text-[#14243A]">
                    {t('discovery.addPhoto')}
                  </span>
                  <span className="mt-1 text-xs text-gray-500">
                    {t('discovery.localStorage')}
                  </span>
                </>
              )}
            </button>
            <div className="flex flex-col justify-center">
              <label
                htmlFor="visual-search-category"
                className="mb-2 text-sm font-semibold text-[#14243A]"
              >
                {t('discovery.itemType')}
              </label>
              <select
                id="visual-search-category"
                value={visualCategory}
                onChange={(event) =>
                  setVisualCategory(event.target.value as ProductCategory)
                }
                className="rounded-lg border border-gray-300 bg-white px-3 py-3 text-sm text-[#14243A] outline-none focus:border-[#A47D3D]"
              >
                {visualCategories.map((category) => (
                  <option key={category} value={category}>
                    {getCategoryName(category)}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!photoPreview}
                onClick={() => setVisualSearchDone(true)}
                className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-[#14243A] px-4 py-3 text-sm font-bold text-white transition hover:bg-[#263b5b] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Sparkles size={16} />
                {t('discovery.findSimilarStyles')}
              </button>
            </div>
          </div>
          {photoError && (
            <p className="mt-2 text-sm text-red-600" role="alert">
              {t(photoError)}
            </p>
          )}

          {visualSearchDone && (
            <div className="mt-5 border-t border-gray-100 pt-5">
              <p className="mb-3 text-sm font-semibold text-[#14243A]">
                {t('discovery.stylePicks', {
                  category: getCategoryName(visualCategory),
                })}
              </p>
              {visualMatches.length ? (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {visualMatches.map((product) => (
                    <Link
                      key={product.id}
                      to={`/products/${product.id}`}
                      className="flex min-w-0 items-center gap-3 rounded-lg border border-gray-200 p-2 hover:border-[#A47D3D]"
                    >
                      <img
                        src={product.image}
                        alt=""
                        onError={(event) => { event.currentTarget.src = '/catalog-image-placeholder.svg' }}
                        className="h-14 w-14 rounded-md object-cover"
                      />
                      <span className="min-w-0">
                        <span className="block truncate text-xs font-semibold text-[#14243A]">
                          {product.name}
                        </span>
                        <span className="mt-1 block text-xs text-gray-500">
                          {etb(product.price)}
                        </span>
                      </span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-gray-500">
                  {t('discovery.noCategoryProducts')}
                </p>
              )}
              <p className="mt-3 text-xs text-gray-500">
                {t('discovery.imageLocal')}
              </p>
            </div>
          )}
        </div>

        <div className="rounded-2xl bg-[#14243A] p-5 text-white shadow-sm sm:p-7">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-white/10 p-3 text-[#D9B66F]">
              <Mic size={22} />
            </div>
            <div>
              <h3 className="text-xl font-bold">{t('discovery.tellUs')}</h3>
              <p className="mt-1 text-sm leading-6 text-gray-300">
                {t('discovery.voiceDescription')}
              </p>
            </div>
          </div>
          <form
            className="mt-6"
            onSubmit={(event) => {
              event.preventDefault()
              if (voiceQuery.trim()) searchCatalog(voiceQuery.trim())
            }}
          >
            <label htmlFor="discovery-voice-query" className="sr-only">
              {t('discovery.describeLabel')}
            </label>
            <input
              id="discovery-voice-query"
              value={voiceQuery}
              onChange={(event) => {
                setVoiceQuery(event.target.value)
                setVoiceResults(null)
              }}
              placeholder={t('discovery.voicePlaceholder')}
              className="w-full rounded-lg border border-white/20 bg-white px-4 py-3 text-sm text-[#14243A] outline-none placeholder:text-gray-400 focus:border-[#D9B66F]"
            />
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                onClick={
                  isListening
                    ? () => recognitionRef.current?.stop()
                    : startVoiceSearch
                }
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border border-white/30 px-3 py-3 text-sm font-semibold transition hover:bg-white/10"
              >
                {isListening ? <MicOff size={17} /> : <Mic size={17} />}
                {isListening ? t('discovery.stopListening') : t('discovery.speak')}
              </button>
              <button
                type="submit"
                disabled={!voiceQuery.trim()}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-[#D9B66F] px-3 py-3 text-sm font-bold text-[#14243A] transition hover:bg-[#E9CB8D] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {t('discovery.search')} <ArrowRight size={16} />
              </button>
            </div>
            {voiceError && (
              <p className="mt-3 text-sm text-amber-200" role="status">
                {t(voiceError)}
              </p>
            )}
          </form>
          <p className="mt-5 text-xs text-gray-300">
            {t('discovery.speechNotice')}
          </p>
          {voiceResults !== null && (
            <div className="mt-5 border-t border-white/15 pt-4">
              <p className="mb-3 text-sm font-semibold text-white">
                {voiceResults.length
                  ? t('discovery.catalogMatches')
                  : t('discovery.noCatalogMatches')}
              </p>
              {voiceResults.length > 0 && (
                <div className="grid grid-cols-1 gap-3">
                  {voiceResults.map((product) => (
                    <Link
                      key={product.id}
                      to={`/products/${product.id}`}
                      className="flex items-center gap-3 rounded-lg bg-white p-2 text-[#14243A] hover:ring-2 hover:ring-[#D9B66F]"
                    >
                      <img
                        src={product.image}
                        alt=""
                        onError={(event) => { event.currentTarget.src = '/catalog-image-placeholder.svg' }}
                        className="h-14 w-14 rounded-md object-cover"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-semibold">
                          {product.name}
                        </span>
                        <span className="mt-1 block text-xs text-gray-500">
                          {etb(product.price)}
                        </span>
                      </span>
                      <ArrowRight
                        size={16}
                        className="shrink-0 text-[#A47D3D]"
                      />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      <div className="mt-12 grid gap-12">
        <section aria-labelledby="personalized-picks-title">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-1 inline-flex items-center gap-2 text-sm font-semibold text-[#A47D3D]">
                <Heart size={15} />
                {anchorProduct ? t('discovery.basedOnBrowsing') : t('discovery.curatedForYou')}
              </p>
              <h3
                id="personalized-picks-title"
                className="text-2xl font-bold text-[#14243A]"
              >
                {anchorProduct
                  ? t('discovery.moreAfter', { product: anchorProduct.name })
                  : t('discovery.popularPicks')}
              </h3>
            </div>
            <Link
              to="/products"
              className="inline-flex items-center gap-2 text-sm font-semibold text-[#A47D3D] hover:text-[#14243A]"
            >
              {t('discovery.browseAll')} <ArrowRight size={16} />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {recommendedProducts.slice(0, 4).map((product) => (
              <ProductTile
                key={product.id}
                product={product}
                onTryOn={openPreview}
                badge="pickedForYou"
              />
            ))}
          </div>
        </section>

        <section aria-labelledby="paired-picks-title">
          <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
            <div>
              <p className="mb-1 inline-flex items-center gap-2 text-sm font-semibold text-[#A47D3D]">
                <PackageCheck size={16} />
                {t('discovery.completeSet')}
              </p>
              <h3
                id="paired-picks-title"
                className="text-2xl font-bold text-[#14243A]"
              >
                {t('discovery.pairedTogether')}
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                {anchorProduct
                  ? t('discovery.usefulAdditions', { product: anchorProduct.name })
                  : t('discovery.thoughtfulPairs')}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {pairedProducts.slice(0, 4).map((product) => (
              <ProductTile
                key={product.id}
                product={product}
                onTryOn={openPreview}
                badge="pairsWell"
              />
            ))}
          </div>
        </section>

        {recentProducts.length > 0 && (
          <section aria-labelledby="recently-viewed-title">
            <div className="mb-5">
              <p className="mb-1 inline-flex items-center gap-2 text-sm font-semibold text-[#A47D3D]">
                <Check size={15} />
                {t('discovery.pickUp')}
              </p>
              <h3
                id="recently-viewed-title"
                className="text-2xl font-bold text-[#14243A]"
              >
                {t('discovery.recentlyViewed')}
              </h3>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
              {recentProducts.slice(0, 4).map((product) => (
                <ProductTile
                  key={product.id}
                  product={product}
                  onTryOn={openPreview}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      {selectedProduct && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-[#101827]/80 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closePreview()
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="preview-title"
            className="w-full max-w-3xl overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <header className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#A47D3D]">
                  {t('discovery.previewStudio')}
                </p>
                <h2 id="preview-title" className="mt-1 font-bold text-[#14243A]">
                  {t('discovery.previewProduct', {
                    product: selectedProduct.name,
                  })}
                </h2>
              </div>
              <button
                type="button"
                onClick={closePreview}
                aria-label={t('discovery.closePreview')}
                className="rounded-full p-2 text-gray-500 hover:bg-gray-100"
              >
                <X size={20} />
              </button>
            </header>
            <div className="grid gap-5 p-5 md:grid-cols-[1fr_240px]">
              <div className="relative flex min-h-64 items-center justify-center overflow-hidden rounded-xl bg-[#14243A]">
                {cameraReady ? (
                  <>
                    <video
                      ref={videoRef}
                      autoPlay
                      muted
                      playsInline
                      aria-label={t('discovery.livePreview')}
                      className="absolute inset-0 h-full w-full object-cover"
                    />
                    <img
                      src={selectedProduct.image}
                      alt={t('discovery.previewOverlayAlt', {
                        product: selectedProduct.name,
                      })}
                      onError={(event) => { event.currentTarget.src = '/catalog-image-placeholder.svg' }}
                      className="relative z-10 max-h-52 max-w-[75%] rounded-lg object-contain drop-shadow-xl"
                      style={{
                        opacity: overlayOpacity / 100,
                        transform: `scale(${overlaySize / 50})`,
                      }}
                    />
                    <span className="absolute bottom-3 left-3 z-20 rounded-full bg-black/55 px-3 py-1 text-xs text-white">
                      {t('discovery.cameraOverlay')}
                    </span>
                  </>
                ) : (
                  <div className="px-6 text-center text-white">
                    <Camera size={32} className="mx-auto mb-3 text-[#D9B66F]" />
                    <p className="font-semibold">
                      {cameraError
                        ? t('discovery.cameraUnavailable')
                        : t('discovery.startingCamera')}
                    </p>
                    {cameraError && (
                      <p className="mt-2 text-sm text-gray-300">{t(cameraError)}</p>
                    )}
                  </div>
                )}
              </div>
              <div className="flex flex-col">
                <div className="flex items-center gap-3">
                  <img
                    src={selectedProduct.image}
                    alt=""
                    onError={(event) => { event.currentTarget.src = '/catalog-image-placeholder.svg' }}
                    className="h-14 w-14 rounded-lg object-cover"
                  />
                  <div>
                    <p className="font-semibold text-[#14243A]">
                      {selectedProduct.name}
                    </p>
                    <p className="text-sm text-gray-500">
                      {etb(selectedProduct.price)}
                    </p>
                  </div>
                </div>
                {cameraReady ? (
                  <div className="mt-5 space-y-4">
                    <label className="block text-sm text-gray-600">
                      {t('discovery.overlaySize')}
                      <input
                        type="range"
                        min="30"
                        max="70"
                        value={overlaySize}
                        onChange={(event) =>
                          setOverlaySize(Number(event.target.value))
                        }
                        className="mt-2 w-full accent-[#A47D3D]"
                      />
                    </label>
                    <label className="block text-sm text-gray-600">
                      {t('discovery.overlayOpacity')}
                      <input
                        type="range"
                        min="30"
                        max="100"
                        value={overlayOpacity}
                        onChange={(event) =>
                          setOverlayOpacity(Number(event.target.value))
                        }
                        className="mt-2 w-full accent-[#A47D3D]"
                      />
                    </label>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => void openPreview(selectedProduct)}
                    className="mt-5 inline-flex items-center justify-center gap-2 rounded-lg bg-[#14243A] px-4 py-3 text-sm font-bold text-white hover:bg-[#263b5b] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <WandSparkles size={16} />
                    {t('discovery.startPreview')}
                  </button>
                )}
                <p className="mt-auto pt-5 text-xs leading-5 text-gray-500">
                  {t('discovery.cameraDisclaimer')}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

export default ShoppingDiscovery
