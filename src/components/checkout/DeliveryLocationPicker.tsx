import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import type { DeliveryLocation } from '../../services/deliveryApi'

interface DeliveryLocationPickerProps {
  initialCountryCode: string
  onLocationSelected: (location: DeliveryLocation) => void
}

interface PhotonFeature {
  geometry: {
    coordinates: [number, number]
  }
  properties: {
    name?: string
    housenumber?: string
    street?: string
    district?: string
    city?: string
    state?: string
    country?: string
    countrycode?: string
  }
}

interface PhotonResponse {
  features: PhotonFeature[]
}

const countryCenters: Record<string, L.LatLngExpression> = {
  ET: [9.03, 38.74],
  KE: [-0.0236, 37.9062],
  GB: [55.3781, -3.436],
  US: [39.8283, -98.5795],
  DK: [56.2639, 9.5018],
}

function formatAddress(properties: PhotonFeature['properties']) {
  return [
    properties.name,
    properties.housenumber,
    properties.street,
    properties.district,
    properties.city,
    properties.state,
    properties.country,
  ]
    .filter(Boolean)
    .filter((value, index, array) => array.indexOf(value) === index)
    .join(', ')
}

function DeliveryLocationPicker({
  initialCountryCode,
  onLocationSelected,
}: DeliveryLocationPickerProps) {
  const { t } = useTranslation()
  const mapElement = useRef<HTMLDivElement>(null)
  const mapRef = useRef<L.Map | null>(null)
  const markerRef = useRef<L.Marker | null>(null)
  const onLocationSelectedRef = useRef(onLocationSelected)
  const selectLocationRef = useRef<
    (latitude: number, longitude: number) => void
  >(() => undefined)
  const hasSelectedLocation = useRef(false)

  const [addressQuery, setAddressQuery] = useState('')
  const [suggestions, setSuggestions] = useState<PhotonFeature[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mapReady, setMapReady] = useState(false)

  useEffect(() => {
    onLocationSelectedRef.current = onLocationSelected
  }, [onLocationSelected])

  const selectLocation = useCallback(
    async (latitude: number, longitude: number) => {
      setLoading(true)
      setError('')
      setSuggestions([])

      try {
        const response = await fetch(
          `https://photon.komoot.io/reverse?lat=${latitude}&lon=${longitude}`
        )

        if (!response.ok) {
          throw new Error('address lookup')
        }

        const data: PhotonResponse = await response.json()
        const feature = data.features[0]

        if (!feature?.properties?.countrycode) {
          throw new Error('country identification')
        }

        const address =
          formatAddress(feature.properties) ||
          `Selected location (${latitude.toFixed(5)}, ${longitude.toFixed(5)})`

        const markerPosition: L.LatLngExpression = [latitude, longitude]

        if (mapRef.current) {
          if (markerRef.current) {
            markerRef.current.setLatLng(markerPosition)
          } else {
            markerRef.current = L.marker(markerPosition, {
              draggable: true,
            }).addTo(mapRef.current)

            markerRef.current.on('dragend', () => {
              const position = markerRef.current?.getLatLng()

              if (position) {
                selectLocationRef.current(position.lat, position.lng)
              }
            })
          }

          mapRef.current.setView(markerPosition, 16)
        }

        hasSelectedLocation.current = true
        setAddressQuery(address)

        onLocationSelectedRef.current({
          latitude,
          longitude,
          address,
          countryCode: feature.properties.countrycode.toUpperCase(),
        })
      } catch (err) {
        console.error('Could not resolve the selected delivery location.', err)
        setError(
          err instanceof Error && err.message === 'address lookup'
            ? 'deliveryPicker.addressLookupFailed'
            : err instanceof Error && err.message === 'country identification'
              ? 'deliveryPicker.identifyCountryFailed'
              : 'deliveryPicker.identifyLocationFailed'
        )
      } finally {
        setLoading(false)
      }
    },
    []
  )

  useEffect(() => {
    selectLocationRef.current = selectLocation
  }, [selectLocation])

  useEffect(() => {
    if (!mapElement.current || mapRef.current) return

    const center = countryCenters[initialCountryCode] ?? countryCenters.ET

    const map = L.map(mapElement.current).setView(
      center,
      initialCountryCode === 'ET' ? 12 : 5
    )

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
      maxZoom: 19,
    }).addTo(map)

    map.on('click', (event: L.LeafletMouseEvent) => {
      void selectLocation(event.latlng.lat, event.latlng.lng)
    })

    mapRef.current = map
    setMapReady(true)

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
  }, [initialCountryCode, selectLocation])

  useEffect(() => {
    if (!mapRef.current || hasSelectedLocation.current) return

    const center = countryCenters[initialCountryCode] ?? countryCenters.ET

    mapRef.current.setView(
      center,
      initialCountryCode === 'ET' ? 12 : 5
    )
  }, [initialCountryCode])

  useEffect(() => {
    const query = addressQuery.trim()

    if (query.length < 3) return

    const controller = new AbortController()

    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(query)}&limit=5`,
          { signal: controller.signal }
        )

        if (!response.ok) {
          throw new Error('address search')
        }

        const data: PhotonResponse = await response.json()
        setSuggestions(data.features)
      } catch (err) {
        if (err instanceof Error && err.name !== 'AbortError') {
          console.error('Delivery address search failed.', err)
          setError('deliveryPicker.addressSearchUnavailable')
        }
      }
    }, 500)

    return () => {
      window.clearTimeout(timer)
      controller.abort()
    }
  }, [addressQuery, t])

  function chooseSuggestion(feature: PhotonFeature) {
    const [longitude, latitude] = feature.geometry.coordinates

    void selectLocation(latitude, longitude)
  }

  function useCurrentLocation() {
    if (!navigator.geolocation) {
      setError('deliveryPicker.locationUnsupported')
      return
    }

    setError('')

    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        void selectLocation(coords.latitude, coords.longitude)
      },
      (positionError) => {
        console.error('Could not access the current delivery location.', positionError)
        setError('deliveryPicker.currentLocationFailed')
      },
      {
        enableHighAccuracy: true,
        timeout: 15000,
      }
    )
  }

  return (
    <section className="space-y-3">
      <label
        htmlFor="deliveryAddressSearch"
        className="block font-medium text-gray-700"
      >
        {t('deliveryPicker.findAddress')}
      </label>

      <div className="relative">
        <input
          id="deliveryAddressSearch"
          value={addressQuery}
          onChange={(event) => {
            const value = event.target.value
            setAddressQuery(value)
            if (value.trim().length < 3) setSuggestions([])
          }}
          placeholder={t('deliveryPicker.searchPlaceholder')}
          autoComplete="off"
          className="w-full rounded-lg border border-gray-300 bg-white px-4 py-3 outline-none focus:border-brand-gold-strong"
        />

        {suggestions.length > 0 && (
          <ul className="absolute z-[1000] mt-1 max-h-60 w-full overflow-y-auto rounded-lg border border-gray-200 bg-white shadow-lg">
            {suggestions.map((feature, index) => (
              <li key={`${feature.geometry.coordinates.join(',')}-${index}`}>
                <button
                  type="button"
                  onClick={() => chooseSuggestion(feature)}
                  className="w-full border-b border-gray-100 px-4 py-3 text-left text-sm hover:bg-gray-50"
                >
                  {formatAddress(feature.properties) || t('deliveryPicker.unnamedLocation')}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      <button
        type="button"
        onClick={useCurrentLocation}
        disabled={!mapReady || loading}
        className="rounded-lg bg-brand-navy px-4 py-3 font-semibold text-white disabled:opacity-50"
      >
        {t('deliveryPicker.useCurrentLocation')}
      </button>

      <div
        ref={mapElement}
        className="relative z-0 h-80 w-full overflow-hidden rounded-xl border border-gray-300 bg-gray-100"
        aria-label={t('deliveryPicker.mapLabel')}
      />

      <p className="text-sm text-gray-600">
        {t('deliveryPicker.mapInstructions')}
      </p>

      {loading && (
        <p className="text-sm text-gray-600">{t('deliveryPicker.findingAddress')}</p>
      )}

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {t(error)}
        </p>
      )}
    </section>
  )
}

export default DeliveryLocationPicker
