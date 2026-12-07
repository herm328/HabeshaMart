
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { getProducts, type Product } from './productApi'

function TestProducts() {
  const { t } = useTranslation()
  const [products, setProducts] = useState<Product[]>([])
  const [error, setError] = useState('')

  useEffect(() => {
    getProducts()
      .then(setProducts)
      .catch((err: unknown) => {
        console.error('Could not load database products.', err)
        setError('databaseProducts.loadError')
      })
  }, [t])

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold">{t('databaseProducts.title')}</h1>

      {error && <p className="text-red-600">{t(error)}</p>}

      {products.map((product) => (
        <div key={product.id} className="border-b py-3">
          <h2 className="font-semibold">{product.name}</h2>
          <p>{t('databaseProducts.category')}: {product.category}</p>
          <p>{t('databaseProducts.price')}: {Number(product.price).toFixed(2)} ETB</p>
        </div>
      ))}
    </div>
  )
}

export default TestProducts
