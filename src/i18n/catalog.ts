import i18n from './index'
import type { Product, ProductCategory } from '../data/products'

const categoryKeys: Record<ProductCategory, string> = {
  'Fashion & Clothing': 'fashion',
  'Traditional Elegance': 'traditionalElegance',
  'Classic White Sneakers': 'sneakers',
  'Classic Casual Jacket': 'jackets',
  'Modern Cookware Set': 'cookware',
  'Kitchen Utensil Set': 'kitchenTools',
  'Modern Living Room Sofa': 'sofas',
  'Minimalist Wooden Chair': 'chairs',
  'Modern Wall Decoration': 'wallDecor',
  'Kitchen Materials': 'kitchen',
  Furniture: 'furniture',
  Electronics: 'electronics',
  'Beauty & Personal Care': 'beauty',
  'Home Decoration': 'homeDecor',
  'Sports & Fitness': 'sports',
}

export function getProductName(product: Pick<Product, 'id' | 'name'>) {
  return i18n.t(`catalog.${product.id}.name`, {
    defaultValue: product.name,
  })
}

export function getProductDescription(
  product: Pick<Product, 'id' | 'description'>,
) {
  return i18n.t(`catalog.${product.id}.description`, {
    defaultValue: product.description,
  })
}

export function getCategoryName(category: ProductCategory) {
  return i18n.t(`categories.${categoryKeys[category]}`, {
    defaultValue: category,
  })
}

export function getSpecialCatalogText(
  collection: 'lighting' | 'beauty',
  slug: string,
  field: 'name' | 'description' | 'type' | 'visibleFeatures',
  fallback: string,
) {
  return i18n.t(`specialCatalog.${collection}.${slug}.${field}`, {
    defaultValue: fallback,
  })
}
