import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export type Currency = 'ETB' | 'USD' | 'GBP' | 'EUR' | 'KES'

interface CurrencyState {
  currency: Currency
  setCurrency: (currency: Currency) => void
}

const useCurrencyStore = create<CurrencyState>()(persist(
  (set) => ({ currency: 'ETB', setCurrency: (currency) => set({ currency }) }),
  { name: 'habeshamart-currency-v2' },
))

export default useCurrencyStore
