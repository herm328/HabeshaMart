export interface DeliveryLocation {
  latitude: number
  longitude: number
  address: string
  countryCode: string
}

export interface DeliveryQuote {
  status: 'quoted' | 'manual_quote'
  countryCode: string | null
  formattedAddress?: string | null
  distanceKm: number | null
  feeEtb: number | null
  currency?: 'ETB'
  message?: string
}

const API_URL = import.meta.env.VITE_DELIVERY_API_URL?.trim() || '/api'

export async function getDeliveryQuote(
  location: DeliveryLocation,
  signal?: AbortSignal
): Promise<DeliveryQuote> {
  const response = await fetch(`${API_URL}/delivery-quote.php`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      latitude: location.latitude,
      longitude: location.longitude,
      countryCode: location.countryCode,
    }),
    signal,
  })

  const result = (await response.json()) as DeliveryQuote & {
    message?: string
  }

  if (!response.ok) {
    throw new Error(result.message || 'Could not calculate the delivery fee.')
  }

  if (
    (result.status !== 'quoted' && result.status !== 'manual_quote') ||
    (result.status === 'quoted' &&
      (typeof result.feeEtb !== 'number' ||
        typeof result.distanceKm !== 'number'))
  ) {
    throw new Error('The delivery service returned an invalid quote.')
  }

  return result
}
