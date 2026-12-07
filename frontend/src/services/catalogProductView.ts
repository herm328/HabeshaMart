import type { Product as DisplayProduct, ProductCategory } from '../data/products'
import type { Product as StoreProduct } from './productApi'

const databaseImageFixes: Record<string, string> = {
  'dress-1.jpg': '/images/73582.jpg',
  'kitchen-set.jpg': '/image%205/photo_2026-11-25_15-02-45.jpg',
  'skincare.jpg': '/p1/photo_2026-11-30_14-17-19.jpg',
  'yoga-mat.jpg': '/p/photo_2026-11-30_14-18-22.jpg',
}

export function getCatalogProductImage(product: StoreProduct): string {
  const filename = product.image_url?.split('/').pop()?.toLowerCase()
  return (filename && databaseImageFixes[filename]) || product.image_url || '/catalog-image-placeholder.svg'
}

export function toCatalogDisplayProduct(product: StoreProduct): DisplayProduct {
  return {
    id: product.id,
    name: product.name,
    category: product.category as ProductCategory,
    price: product.price * (1 - product.discount / 100),
    image: getCatalogProductImage(product),
    colorImages: {},
    description: product.description ?? '',
    colors: product.color ? product.color.split(',').map((value) => value.trim()).filter(Boolean) : [],
    ...(product.sizes ? { sizes: product.sizes.split(',').map((value) => value.trim()).filter(Boolean) } : {}),
    materials: [],
    specifications: [],
  }
}
