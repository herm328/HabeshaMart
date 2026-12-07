const RECENT_PRODUCTS_KEY = 'habeshamart.recentlyViewed.catalog-v2'
const MAX_RECENT_PRODUCTS = 8

export function getRecentlyViewedIds(): number[] {
  try {
    const storedValue = window.localStorage.getItem(RECENT_PRODUCTS_KEY)
    if (!storedValue) return []
    const parsedValue: unknown = JSON.parse(storedValue)
    if (!Array.isArray(parsedValue)) return []
    return parsedValue.filter((id): id is number => typeof id === 'number' && Number.isSafeInteger(id) && id > 0)
  } catch (error) {
    console.error('Could not read recently viewed products.', error)
    return []
  }
}

export function recordRecentlyViewedProduct(pathname: string) {
  const productPath = pathname.match(/^\/products\/(\d+)\/?$/)?.[1]
  const productId = productPath ? Number(productPath) : null
  if (!productId || !Number.isSafeInteger(productId)) return

  const updatedIds = [productId, ...getRecentlyViewedIds().filter((id) => id !== productId)].slice(0, MAX_RECENT_PRODUCTS)
  try {
    window.localStorage.setItem(RECENT_PRODUCTS_KEY, JSON.stringify(updatedIds))
  } catch (error) {
    console.error('Could not save recently viewed products.', error)
  }
}
