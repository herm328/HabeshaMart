import { useEffect, useState } from 'react'
import useCartStore from './cartStore'
import { getProducts } from '../../services/productApi'

export function useCatalogCartSync() {
  const syncCatalog = useCartStore((state) => state.syncCatalog)
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [error, setError] = useState('')

  useEffect(() => {
    let active = true
    getProducts()
      .then((products) => {
        if (!active) return
        syncCatalog(products)
        setStatus('ready')
      })
      .catch((cause: unknown) => {
        if (!active) return
        setError(cause instanceof Error ? cause.message : 'Could not refresh the catalog.')
        setStatus('error')
      })
    return () => { active = false }
  }, [syncCatalog])

  return { status, error }
}
