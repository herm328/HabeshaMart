import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { ShoppingCart, ArrowLeft, Minus, Plus, Check } from 'lucide-react'
import Navbar from '../../components/layout/Navbar'
import Footer from '../../components/layout/Footer'
import useCartStore from '../../features/cart/cartStore'
import useCurrencyStore from '../../features/currency/currencyStore'
import { formatUsdPrice } from '../../features/currency/currency'
import { products } from '../../data/products'
import { getCategoryName, getProductDescription, getProductName } from '../../i18n/catalog'

function ProductDetails() {
  const { t } = useTranslation()
  const { id } = useParams()
  const product = products.find((item) => item.id === Number(id))
  const addToCart = useCartStore((state) => state.addToCart)
  const currency = useCurrencyStore((state) => state.currency)
  const [quantity, setQuantity] = useState(1)
  const [selectedColor, setSelectedColor] = useState('')
  const [selectedSize, setSelectedSize] = useState('')
  const [selectedMaterial, setSelectedMaterial] = useState('')
  const [added, setAdded] = useState(false)

  if (!product) {
    return <><Navbar /><main className="min-h-screen bg-brand-ivory px-6 py-20 text-center"><h1 className="text-3xl font-bold text-brand-navy">{t('common.productNotFound')}</h1><p className="mt-3 text-gray-600">{t('productDetails.missingDescription')}</p><Link to="/products" className="mt-6 inline-block rounded-lg bg-brand-navy px-6 py-3 text-white">{t('common.backToProducts')}</Link></main><Footer /></>
  }
  const selectedProduct = product

  function handleAddToCart() {
    for (let count = 0; count < quantity; count += 1) {
      addToCart({ id: String(selectedProduct.id), name: getProductName(selectedProduct), price: selectedProduct.price, image: selectedProduct.image, source: 'preview' })
    }
    setAdded(true)
  }

  return <>
    <Navbar />
    <main className="min-h-screen bg-brand-ivory px-4 py-10 sm:px-8 lg:px-16">
      <Link to="/products" className="mb-8 inline-flex items-center gap-2 text-sm font-semibold text-brand-navy hover:text-brand-gold-strong"><ArrowLeft size={18} />{t('common.backToProducts')}</Link>
      <div className="mx-auto grid max-w-7xl gap-10 lg:grid-cols-2">
        <div className="overflow-hidden rounded-2xl bg-white"><img src={product.image} alt={getProductName(product)} className="h-[350px] w-full object-cover sm:h-[500px]" /></div>
        <div className="py-2">
          <p className="text-sm font-bold uppercase tracking-widest text-brand-gold-strong">{getCategoryName(product.category)}</p>
          <h1 className="mt-3 text-3xl font-bold text-brand-navy sm:text-4xl">{getProductName(product)}</h1>
          <p className="mt-5 text-2xl font-bold text-brand-gold-strong">{formatUsdPrice(product.price, currency)}</p>
          <p className="mt-5 leading-7 text-gray-600">{getProductDescription(product)}</p>
          <div className="mt-7">
            <label className="font-semibold text-gray-800">{t('common.selectColor')}</label>
            <div className="mt-3 flex flex-wrap gap-3">{product.colors.map((color) => <button key={color} type="button" onClick={() => setSelectedColor(color)} className={`rounded-lg border-2 px-4 py-2 text-sm font-semibold transition ${selectedColor === color ? 'border-[#1B4332] bg-[#1B4332] text-white ring-2 ring-[#C6A15B] ring-offset-2' : 'border-gray-300 bg-white text-gray-800 hover:border-[#1B4332]'}`}>{t(`values.${color.toLowerCase()}`, { defaultValue: color })}{selectedColor === color && <span className="ml-2">✓ {t('productDetails.selected')}</span>}</button>)}</div>
            <p className="mt-3 text-sm text-gray-600">{t('productDetails.selectedColor')}: <strong>{selectedColor ? t(`values.${selectedColor.toLowerCase()}`, { defaultValue: selectedColor }) : t('productDetails.pleaseChooseColor')}</strong></p>
          </div>
          {product.sizes && <div className="mt-7"><p className="font-semibold text-gray-800">{t('common.selectSize')}</p><div className="mt-3 flex gap-3">{product.sizes.map((size) => <button key={size} type="button" onClick={() => setSelectedSize(size)} className={`rounded-lg border px-4 py-2 ${selectedSize === size ? 'border-brand-navy bg-brand-navy text-white' : 'border-gray-300 bg-white text-gray-800'}`}>{size}</button>)}</div></div>}
          <div className="mt-7"><label htmlFor="material" className="font-semibold text-gray-800">{t('common.selectMaterial')}</label><select id="material" value={selectedMaterial} onChange={(event) => setSelectedMaterial(event.target.value)} className="mt-3 w-full rounded-lg border border-gray-300 bg-white px-4 py-3 text-brand-black outline-none focus:border-brand-gold-strong"><option value="">{t('common.chooseMaterial')}</option>{product.materials.map((material) => <option key={material} value={material}>{material}</option>)}</select></div>
          <div className="mt-7"><h2 className="font-semibold text-gray-800">{t('common.productSpecifications')}</h2><ul className="mt-3 space-y-2">{product.specifications.map((specification) => <li key={specification} className="flex items-center gap-2 text-sm text-gray-600"><Check size={16} className="text-brand-gold-strong" />{specification}</li>)}</ul></div>
          <div className="mt-8"><p className="font-semibold text-gray-800">{t('common.quantity')}</p><div className="mt-3 flex w-fit items-center overflow-hidden rounded-lg border border-gray-300 bg-white"><button type="button" onClick={() => setQuantity((current) => Math.max(1, current - 1))} className="p-3 text-brand-navy hover:bg-gray-100" aria-label={t('common.decreaseQuantity')}><Minus size={18} /></button><span className="min-w-12 text-center font-semibold">{quantity}</span><button type="button" onClick={() => setQuantity((current) => current + 1)} className="p-3 text-brand-navy hover:bg-gray-100" aria-label={t('common.increaseQuantity')}><Plus size={18} /></button></div></div>
          <div className="mt-7 rounded-xl border border-[#C6A15B] bg-white p-4"><h3 className="font-bold text-[#14213D]">{t('common.selectedOptions')}</h3><p className="mt-2 text-sm text-gray-600">{t('common.color')}: <strong>{selectedColor || t('common.notSelected')}</strong></p>{product.sizes && <p className="mt-2 text-sm text-gray-600">{t('common.size')}: <strong>{selectedSize || t('common.notSelected')}</strong></p>}<p className="mt-2 text-sm text-gray-600">{t('common.material')}: <strong>{selectedMaterial || t('common.notSelected')}</strong></p><p className="mt-2 text-sm text-gray-600">{t('common.quantity')}: <strong>{quantity}</strong></p></div>
          <p className="mt-5 text-lg font-semibold text-brand-gold-strong">{t('common.subtotal')}: {formatUsdPrice(product.price * quantity, currency)}</p>
          <button type="button" onClick={handleAddToCart} className="mt-8 flex w-full items-center justify-center gap-3 rounded-xl bg-brand-navy px-6 py-4 font-bold text-white transition hover:bg-brand-black"><ShoppingCart size={20} />{t('common.addToCart')}</button>
          {added && <p role="status" className="mt-4 text-center font-semibold text-brand-gold-strong">{t('productDetails.addedMessage')}</p>}
          <p className="mt-4 text-center text-xs text-gray-500">{t('common.sampleData')}</p>
        </div>
      </div>
    </main>
    <Footer />
  </>
}

export default ProductDetails
