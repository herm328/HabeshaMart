
import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { Product } from '../../services/productApi'
import { getCatalogProductImage } from '../../services/catalogProductView'
import type { Currency } from '../currency/currencyStore'

export interface CartItem {
  id: string
  name: string
  price: number
  image: string
  quantity: number
  maxStock?: number
  source?: 'catalog' | 'preview'
  currency?: Currency
}

interface CartState {
  items: CartItem[]
  deliveryFeeEtb: number | null
  addToCart: (product: Omit<CartItem, 'quantity'>) => void
  removeFromCart: (id: string) => void
  increaseQuantity: (id: string) => void
  decreaseQuantity: (id: string) => void
  setDeliveryFeeEtb: (fee: number | null) => void
  syncCatalog: (products: Product[]) => void
  clearCart: () => void
}

const useCartStore = create<CartState>()(
  persist(
    (set) => ({
      items: [],
      deliveryFeeEtb: null,

  addToCart: (product) =>
    set((state) => {
      const existingItem = state.items.find(
        (item) => item.id === product.id
      )

      if (existingItem) {
        if (existingItem.maxStock !== undefined && existingItem.quantity >= existingItem.maxStock) return state
        return {
          items: state.items.map((item) =>
            item.id === product.id
              ? { ...item, ...product, quantity: item.quantity + 1, currency: product.currency ?? item.currency ?? 'ETB' }
              : item
          ),
        }
      }

      return {
        items: [...state.items, { ...product, quantity: 1, currency: product.currency ?? (product.source === 'preview' ? 'USD' as Currency : 'ETB' as Currency) }],
      }
    }),

  removeFromCart: (id) =>
    set((state) => ({
      items: state.items.filter((item) => item.id !== id),
    })),

  increaseQuantity: (id) =>
    set((state) => ({
      items: state.items.map((item) =>
        item.id === id && (item.maxStock === undefined || item.quantity < item.maxStock)
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ),
    })),

  decreaseQuantity: (id) =>
    set((state) => ({
      items: state.items
        .map((item) =>
          item.id === id
            ? { ...item, quantity: item.quantity - 1 }
            : item
        )
        .filter((item) => item.quantity > 0),
    })),

  setDeliveryFeeEtb: (fee) => set({ deliveryFeeEtb: fee }),

      syncCatalog: (products) => set((state) => {
        const currentCatalog = new Map(products.map((product) => [String(product.id), product]))
        const items: CartItem[] = state.items.flatMap((item): CartItem[] => {
          if (item.source === 'preview') return [item]
          const product = currentCatalog.get(item.id)
          if (!product || product.stock <= 0) return []
          return [{
            ...item,
            source: 'catalog',
            name: product.name,
            price: product.price * (1 - product.discount / 100),
            image: getCatalogProductImage(product),
            currency: 'ETB' as Currency,
            quantity: Math.min(item.quantity, product.stock),
            maxStock: product.stock,
          }]
        })
        return { items }
      }),

      clearCart: () => set({ items: [], deliveryFeeEtb: null }),
    }),
    {
      // v2 clears old demo USD items so they cannot be mistaken for live ETB stock.
      name: 'habeshamart-cart-v2',
      // Persist the cart, but re-quote delivery after a reload so a stale
      // delivery price cannot be carried into checkout.
      partialize: (state) => ({ items: state.items }),
    },
  ),
)

export default useCartStore
