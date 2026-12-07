import type { Currency } from './currencyStore'

// NBE indicative rates applicable 2026-12-07, quoted as ETB per unit.
// These are reference display rates, not payment or settlement quotes.
export const exchangeRateDate = '2026-12-07'
export const etbPerUnit: Record<Currency, number> = {
  ETB: 1,
  USD: 161.4425,
  GBP: 210.7137,
  EUR: 175.8138,
  KES: 1.2581,
}

export function convertCurrency(amount: number, from: Currency, to: Currency): number {
  return (amount * etbPerUnit[from]) / etbPerUnit[to]
}

export function convertPrice(priceInEtb: number, currency: Currency): number {
  return convertCurrency(priceInEtb, 'ETB', currency)
}

export function convertUsdPrice(priceInUsd: number, currency: Currency): number {
  return convertCurrency(priceInUsd, 'USD', currency)
}

export function formatCurrency(amount: number, currency: Currency): string {
  return new Intl.NumberFormat(undefined, { style: 'currency', currency, maximumFractionDigits: 2 }).format(amount)
}

export function formatEtbPrice(priceInEtb: number, currency: Currency): string {
  return formatCurrency(convertPrice(priceInEtb, currency), currency)
}

export function formatUsdPrice(priceInUsd: number, currency: Currency): string {
  return formatCurrency(convertUsdPrice(priceInUsd, currency), currency)
}
