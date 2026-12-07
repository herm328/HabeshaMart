import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { MessageCircle, Send, X } from 'lucide-react'
import type { Product } from '../../data/products'
import { getProducts } from '../../services/productApi'
import { toCatalogDisplayProduct } from '../../services/catalogProductView'
import { getRecentlyViewedIds } from '../../features/discovery/recentProducts'

interface ChatMessage {
  id: number
  role: 'assistant' | 'user'
  text?: string
  textKey?: string
  textOptions?: Record<string, string | number>
  recommendations?: Product[]
  showSupportLink?: boolean
}

const quickPrompts = [
  'assistant.quickFind',
  'assistant.quickDelivery',
  'assistant.quickPayment',
  'assistant.quickInternational',
]

const stopWords = new Set([
  'a',
  'an',
  'and',
  'for',
  'find',
  'help',
  'i',
  'looking',
  'me',
  'need',
  'of',
  'please',
  'product',
  'products',
  'recommend',
  'show',
  'some',
  'the',
  'want',
])

const productSynonyms = [
  { words: ['shoe', 'shoes', 'sneaker', 'sneakers', 'footwear'], terms: ['sneaker'] },
  { words: ['dress', 'gown', 'habesha', 'traditional'], terms: ['gown', 'dress', 'traditional'] },
  { words: ['couch', 'sofa', 'furniture'], terms: ['sofa', 'furniture'] },
  { words: ['chair', 'seating'], terms: ['chair', 'seating'] },
  { words: ['cook', 'cooking', 'kitchen', 'pot', 'pans', 'utensils'], terms: ['cookware', 'kitchen', 'utensil'] },
  { words: ['skin', 'skincare', 'beauty', 'makeup'], terms: ['skincare', 'beauty', 'makeup'] },
  { words: ['lamp', 'lighting', 'light'], terms: ['lamp', 'lighting', 'light'] },
  { words: ['exercise', 'fitness', 'workout', 'yoga'], terms: ['fitness', 'exercise', 'yoga'] },
]

function findRecommendedProducts(query: string, products: Product[]) {
  const words: string[] = Array.from(
    query.toLowerCase().match(/[a-z0-9]+/g) ?? []
  )
  const searchTerms = new Set<string>(
    words.filter((word) => !stopWords.has(word))
  )

  for (const group of productSynonyms) {
    if (group.words.some((word) => words.includes(word))) {
      group.terms.forEach((term) => searchTerms.add(term))
    }
  }

  const budgetMatch = query.match(
    /\b(?:under|below|less than|up to|budget(?: of)?|max(?:imum)?)\s*\$?\s*(\d+(?:\.\d+)?)/i
  )
  const budget = budgetMatch ? Number(budgetMatch[1]) : null

  return products
    .map((product) => {
      const searchableText =
        `${product.name} ${product.category} ${product.description}`.toLowerCase()
      const score = Array.from(searchTerms).reduce(
        (total, term) => total + (searchableText.includes(term) ? 1 : 0),
        0
      )

      return { product, score }
    })
    .filter(({ product, score }) => score > 0 && (budget === null || product.price <= budget))
    .sort((first, second) => second.score - first.score)
    .slice(0, 3)
    .map(({ product }) => product)
}

function createReply(query: string, products: Product[]): Omit<ChatMessage, 'id' | 'role'> {
  const normalizedQuery = query.toLowerCase()
  const isInternational =
    /\b(?:international|abroad|overseas|kenya|denmark|usa|us|uk|gb)\b/.test(
      normalizedQuery
    ) ||
    normalizedQuery.includes('outside ethiopia') ||
    normalizedQuery.includes('united kingdom') ||
    normalizedQuery.includes('united states')

  if (isInternational) {
    return {
      textKey: 'assistant.internationalHelp',
      showSupportLink: true,
    }
  }

  if (/\b(payment|pay|telebirr|cbe|bank|card|qr|checkout)\b/.test(normalizedQuery)) {
    return {
      textKey: 'assistant.paymentHelp',
      showSupportLink: true,
    }
  }

  if (/\b(delivery|shipping|ship|deliver|destination)\b/.test(normalizedQuery)) {
    return {
      textKey: 'assistant.deliveryHelp',
      showSupportLink: true,
    }
  }

  if (/\b(return|refund|order|support|person|human)\b/.test(normalizedQuery)) {
    return {
      textKey: 'assistant.supportHelp',
      showSupportLink: true,
    }
  }

  const recommendations = findRecommendedProducts(query, products)

  if (recommendations.length > 0) {
    return {
      textKey: 'assistant.recommendationIntro',
      recommendations,
    }
  }

  if (/\b(recommend|recommendation|suggest|something|personalized)\b/.test(normalizedQuery)) {
    const mostRecentId = getRecentlyViewedIds()[0]
    const mostRecentProduct = products.find(
      (product) => product.id === mostRecentId,
    )
    const personalizedProducts = mostRecentProduct
      ? products
          .filter(
            (product) =>
              product.id !== mostRecentProduct.id &&
              product.category === mostRecentProduct.category,
          )
          .slice(0, 3)
      : []

    if (personalizedProducts.length > 0 && mostRecentProduct) {
      return {
        textKey: 'assistant.recentRecommendation',
        textOptions: { product: mostRecentProduct.name },
        recommendations: personalizedProducts,
      }
    }
  }

  if (
    /\b(find|looking|recommend|suggest|product|products|buy|want|need|dress|gown|habesha|sneaker|shoes|sofa|chair|cookware|kitchen|skincare|beauty|fitness|lamp|lighting|under|below|budget)\b/.test(
      normalizedQuery
    )
  ) {
    const budgetMatch = normalizedQuery.match(
      /\b(?:under|below|less than|up to|budget(?: of)?|max(?:imum)?)\s*\$?\s*(\d+(?:\.\d+)?)/i
    )

    if (budgetMatch) {
      return {
        textKey: 'assistant.budgetNoMatch',
        textOptions: { budget: budgetMatch[1] },
      }
    }

    return {
      textKey: 'assistant.catalogNoMatch',
    }
  }

  return {
    textKey: 'assistant.defaultHelp',
  }
}

function ShoppingAssistant() {
  const { t } = useTranslation()
  const [products, setProducts] = useState<Product[]>([])
  const [isOpen, setIsOpen] = useState(false)
  const [input, setInput] = useState('')
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 1,
      role: 'assistant',
      textKey: 'assistant.greeting',
    },
  ])
  const messageEndRef = useRef<HTMLDivElement>(null)
  const nextMessageId = useRef(2)

  useEffect(() => {
    let active = true
    getProducts().then((items) => {
      if (active) setProducts(items.filter((item) => item.stock > 0).map(toCatalogDisplayProduct))
    }).catch(() => {
      if (active) setProducts([])
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (isOpen) {
      messageEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [isOpen, messages])

  function sendMessage(text: string) {
    const trimmedText = text.trim()
    if (!trimmedText) return

    const reply = createReply(trimmedText, products)
    const userMessageId = nextMessageId.current
    nextMessageId.current += 2

    setMessages((currentMessages) => [
      ...currentMessages,
      {
        id: userMessageId,
        role: 'user',
        text: trimmedText,
      },
      {
        id: userMessageId + 1,
        role: 'assistant',
        ...reply,
      },
    ])
    setInput('')
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    sendMessage(input)
  }

  return (
    <div className="fixed bottom-5 right-5 z-[70] flex flex-col items-end gap-3">
      {isOpen && (
        <section
          aria-label={t('assistant.title')}
          className="flex h-[min(36rem,calc(100dvh-7rem))] w-[min(24rem,calc(100vw-2.5rem))] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl"
        >
          <header className="flex items-center justify-between bg-brand-navy px-4 py-3 text-white">
            <div>
              <h2 className="font-semibold">{t('assistant.title')}</h2>
              <p className="text-xs text-gray-200">{t('assistant.subtitle')}</p>
            </div>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label={t('assistant.close')}
              className="rounded-full p-2 hover:bg-white/10"
            >
              <X size={18} />
            </button>
          </header>

          <div
            className="flex-1 space-y-3 overflow-y-auto p-4"
            aria-live="polite"
          >
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[90%] rounded-2xl px-3 py-2 text-sm ${
                    message.role === 'user'
                      ? 'bg-brand-navy text-white'
                      : 'bg-gray-100 text-brand-black'
                  }`}
                >
                  <p className="whitespace-pre-wrap">
                    {message.textKey
                      ? message.textOptions
                        ? t(message.textKey, message.textOptions)
                        : t(message.textKey)
                      : message.text}
                  </p>

                  {message.recommendations && (
                    <div className="mt-3 space-y-2">
                      {message.recommendations.map((product) => (
                        <Link
                          key={product.id}
                          to={`/products/${product.id}`}
                          onClick={() => setIsOpen(false)}
                          className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-2 text-brand-black hover:border-brand-gold-strong"
                        >
                          <img
                            src={product.image}
                            alt=""
                            onError={(event) => { event.currentTarget.src = '/catalog-image-placeholder.svg' }}
                            className="h-12 w-12 rounded-lg object-cover"
                          />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-xs font-semibold">
                              {product.name}
                            </span>
                            <span className="mt-1 block text-xs text-gray-500">
                              {new Intl.NumberFormat('en-ET', { style: 'currency', currency: 'ETB', maximumFractionDigits: 2 }).format(product.price)}
                            </span>
                          </span>
                          <span aria-hidden="true" className="text-lg">›</span>
                        </Link>
                      ))}
                    </div>
                  )}

                  {message.showSupportLink && (
                    <Link
                      to="/trust"
                      onClick={() => setIsOpen(false)}
                      className="mt-2 inline-block font-semibold text-brand-navy underline"
                    >
                      {t('assistant.supportLink')}
                    </Link>
                  )}
                </div>
              </div>
            ))}
            <div ref={messageEndRef} />
          </div>

          <div className="border-t border-gray-100 p-3">
            <div className="mb-2 flex flex-wrap gap-2">
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => sendMessage(prompt)}
                  className="rounded-full border border-gray-200 px-2.5 py-1 text-left text-xs text-gray-600 hover:border-brand-gold-strong hover:text-brand-navy"
                >
                  {t(prompt)}
                </button>
              ))}
            </div>
            <form onSubmit={handleSubmit} className="flex items-center gap-2">
              <label htmlFor="shoppingAssistantMessage" className="sr-only">
                {t('assistant.askLabel')}
              </label>
              <input
                id="shoppingAssistantMessage"
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={t('assistant.placeholder')}
                className="min-w-0 flex-1 rounded-full border border-gray-300 px-4 py-2 text-sm outline-none focus:border-brand-gold-strong"
              />
              <button
                type="submit"
                aria-label={t('assistant.send')}
                disabled={!input.trim()}
                className="rounded-full bg-brand-navy p-2 text-white hover:bg-brand-black disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send size={17} />
              </button>
            </form>
          </div>
        </section>
      )}

      <button
        type="button"
        aria-label={isOpen ? t('assistant.close') : t('assistant.open')}
        aria-expanded={isOpen}
        onClick={() => setIsOpen((open) => !open)}
        className="flex items-center gap-2 rounded-full bg-brand-navy px-4 py-3 font-semibold text-white shadow-lg transition hover:bg-brand-black focus:outline-none focus:ring-2 focus:ring-brand-gold-strong focus:ring-offset-2"
      >
        {isOpen ? <X size={20} /> : <MessageCircle size={20} />}
        <span>{isOpen ? t('assistant.closeChat') : t('assistant.chatWithUs')}</span>
      </button>
    </div>
  )
}

export default ShoppingAssistant
