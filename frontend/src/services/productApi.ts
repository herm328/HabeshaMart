export interface Product {
  id: number
  name: string
  category: string
  description: string | null
  price: number
  discount: number
  stock: number
  image_url: string | null
  color: string | null
  sizes: string | null
}

interface ProductsResponse {
  success: boolean
  count: number
  products: Product[]
}

async function readProducts(url: string): Promise<Product[]> {
  const response = await fetch(url, { headers: { Accept: 'application/json' } })
  if (!response.ok) throw new Error('Could not load the store catalog. Please try again.')
  const data: ProductsResponse = await response.json()
  if (!data.success || !Array.isArray(data.products)) throw new Error('The store catalog returned an invalid response.')
  return data.products.map((product) => ({ ...product, id: Number(product.id), price: Number(product.price), discount: Number(product.discount), stock: Number(product.stock) }))
}

export function getProducts(): Promise<Product[]> {
  return readProducts('/api/products.php')
}

export async function getProduct(id: number): Promise<Product | null> {
  const products = await readProducts(`/api/products.php?id=${encodeURIComponent(id)}`)
  return products[0] ?? null
}
