import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'
import { getCustomerSession, logoutCustomer, type Customer } from '../services/customerAuthApi'
import { getCustomerOrders, type CustomerOrder } from '../services/customerOrdersApi'
import useCurrencyStore from '../features/currency/currencyStore'
import { convertCurrency, formatCurrency } from '../features/currency/currency'

export default function Account() {
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const [orders, setOrders] = useState<CustomerOrder[]>([])
  const [ordersLoading, setOrdersLoading] = useState(false)
  const currency = useCurrencyStore((state) => state.currency)
  const navigate = useNavigate()

  useEffect(() => {
    let active = true
    void getCustomerSession()
      .then(async (session) => {
        if (!active) return
        setCustomer(session.user)
        if (session.user) {
          setOrdersLoading(true)
          try {
            const customerOrders = await getCustomerOrders()
            if (active) setOrders(customerOrders)
          } catch (cause) {
            if (active) setError(cause instanceof Error ? cause.message : 'Order history could not be loaded.')
          } finally {
            if (active) setOrdersLoading(false)
          }
        }
      })
      .catch((cause: unknown) => { if (active) setError(cause instanceof Error ? cause.message : 'Account could not be loaded.') })
      .finally(() => { if (active) setLoading(false) })
    return () => { active = false }
  }, [])

  async function signOut() {
    setSigningOut(true)
    setError('')
    try {
      await logoutCustomer()
      setCustomer(null)
      navigate('/', { replace: true })
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Sign out could not be completed.')
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <>
      <Navbar />
      <main className="min-h-[70vh] bg-brand-ivory px-4 py-12 text-brand-black sm:px-6">
        <div className="mx-auto max-w-3xl rounded-2xl bg-white p-6 shadow-sm sm:p-9">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-brand-gold-strong">Customer account</p>
          <h1 className="mt-2 text-3xl font-bold text-brand-navy">My account</h1>
          {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-900">{error}</p>}
          {loading ? <p role="status" className="mt-6 text-sm text-gray-600">Loading account…</p> : customer ? (
            <>
              <section className="mt-6 rounded-xl border border-gray-200 p-5">
                <h2 className="font-bold text-brand-navy">{customer.fullName}</h2>
                <p className="mt-1 text-sm text-gray-600">{customer.email}</p>
                <button type="button" onClick={() => void signOut()} disabled={signingOut} className="mt-5 rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold hover:bg-gray-50 disabled:opacity-60">
                  {signingOut ? 'Signing out…' : 'Sign out'}
                </button>
              </section>
              <section className="mt-5 rounded-xl bg-amber-50 p-5">
                <h2 className="font-bold text-brand-navy">Orders</h2>
                {ordersLoading ? <p role="status" className="mt-2 text-sm text-gray-700">Loading your order history…</p> : orders.length ? (
                  <div className="mt-4 space-y-4">
                    {orders.map((order) => (
                      <article key={order.id} className="rounded-lg border border-amber-200 bg-white p-4">
                        <div className="flex flex-wrap justify-between gap-2">
                          <h3 className="font-semibold text-brand-navy">{order.orderNumber}</h3>
                          <span className="text-sm capitalize text-gray-600">{order.status.replaceAll('_', ' ')} · {order.paymentStatus === 'not_configured' ? 'Payment not configured' : order.paymentStatus}</span>
                        </div>
                        <p className="mt-1 text-sm text-gray-600">{new Date(order.createdAt).toLocaleString()}</p>
                        <ul className="mt-3 space-y-1 text-sm text-gray-700">{order.items.map((item) => <li key={`${order.id}-${item.productId}`}>{item.name} × {item.quantity}</li>)}</ul>
                        <p className="mt-3 font-semibold">Products: {formatCurrency(convertCurrency(order.subtotalEtb, 'ETB', currency), currency)}</p>
                        <p className="mt-1 text-xs text-gray-600">Delivery and final total need store confirmation. No payment has been taken.</p>
                      </article>
                    ))}
                  </div>
                ) : <p className="mt-2 text-sm leading-6 text-gray-700">No order requests yet. Order prices and availability are checked against the store catalog when you submit.</p>}
                <Link to="/products" className="mt-4 inline-block font-semibold text-brand-navy underline">Browse products</Link>
              </section>
            </>
          ) : !error ? (
            <section className="mt-6 rounded-xl border border-gray-200 p-5">
              <p className="text-sm text-gray-700">Sign in to manage your customer account.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link to="/login" className="rounded-lg bg-brand-navy px-5 py-3 text-sm font-semibold text-white">Sign in</Link>
                <Link to="/register" className="rounded-lg border border-brand-navy px-5 py-3 text-sm font-semibold text-brand-navy">Create account</Link>
              </div>
            </section>
          ) : null}
        </div>
      </main>
      <Footer />
    </>
  )
}
