import { create } from 'zustand'
import type {
  DeliveryLocation,
  DeliveryQuote,
} from '../../services/deliveryApi'

interface DeliveryLocationState {
  deliveryLocation: DeliveryLocation | null
  deliveryQuote: DeliveryQuote | null
  quoteLoading: boolean
  quoteError: string
  setDeliveryLocation: (location: DeliveryLocation | null) => void
  setDeliveryQuote: (quote: DeliveryQuote) => void
  setDeliveryQuoteError: (message: string) => void
}

const useDeliveryLocationStore = create<DeliveryLocationState>((set) => ({
  deliveryLocation: null,
  deliveryQuote: null,
  quoteLoading: false,
  quoteError: '',
  setDeliveryLocation: (location) =>
    set({
      deliveryLocation: location,
      deliveryQuote: null,
      quoteLoading: location !== null,
      quoteError: '',
    }),
  setDeliveryQuote: (quote) =>
    set({ deliveryQuote: quote, quoteLoading: false, quoteError: '' }),
  setDeliveryQuoteError: (quoteError) =>
    set({ deliveryQuote: null, quoteLoading: false, quoteError }),
}))

export default useDeliveryLocationStore
