import { useState, type FormEvent, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { TFunction } from 'i18next'
import {
  ArrowDownToLine,
  ArrowRightLeft,
  BellRing,
  Boxes,
  CheckCircle2,
  CircleAlert,
  Clock3,
  PackageCheck,
  Search,
  ShieldCheck,
  Truck,
  Warehouse as WarehouseIcon,
  X,
} from 'lucide-react'
import Navbar from '../components/layout/Navbar'
import Footer from '../components/layout/Footer'

type WarehouseStock = {
  onHand: number
  reserved: number
}

type InventoryProduct = {
  id: string
  sku: string
  name: string
  category: string
  warehouses: Record<string, WarehouseStock>
}

type InventoryAllocation = {
  productId: string
  warehouseId: string
  quantity: number
}

type OrderLine = {
  productId: string
  quantity: number
}

type InventoryOrder = {
  id: string
  customer: string
  placed: string
  lines: OrderLine[]
  status: 'awaiting' | 'reserved' | 'backorder' | 'dispatched'
  allocations?: InventoryAllocation[]
}

type Movement = {
  label: string
  detail: string
  kind: 'receive' | 'transfer'
}

type MovementMode = 'receive' | 'transfer' | null

const warehouses = [
  { id: 'addis', name: 'Addis Ababa FC', location: 'Addis Ababa, ET' },
  { id: 'nairobi', name: 'Nairobi Hub', location: 'Nairobi, KE' },
  { id: 'london', name: 'London Warehouse', location: 'London, GB' },
]

const initialProducts: InventoryProduct[] = [
  {
    id: 'throw',
    sku: 'HM-HOME-001',
    name: 'Handwoven Cotton Throw',
    category: 'Home & Living',
    warehouses: {
      addis: { onHand: 14, reserved: 2 },
      nairobi: { onHand: 5, reserved: 1 },
      london: { onHand: 3, reserved: 0 },
    },
  },
  {
    id: 'basket',
    sku: 'HM-HOME-014',
    name: 'Traditional Woven Basket',
    category: 'Home & Living',
    warehouses: {
      addis: { onHand: 3, reserved: 1 },
      nairobi: { onHand: 2, reserved: 1 },
      london: { onHand: 0, reserved: 0 },
    },
  },
  {
    id: 'coffee',
    sku: 'HM-KIT-008',
    name: 'Artisan Coffee Set',
    category: 'Kitchen',
    warehouses: {
      addis: { onHand: 0, reserved: 0 },
      nairobi: { onHand: 0, reserved: 0 },
      london: { onHand: 0, reserved: 0 },
    },
  },
  {
    id: 'sneakers',
    sku: 'HM-FASH-022',
    name: 'Classic White Sneakers',
    category: 'Fashion',
    warehouses: {
      addis: { onHand: 8, reserved: 1 },
      nairobi: { onHand: 5, reserved: 1 },
      london: { onHand: 6, reserved: 2 },
    },
  },
]

const initialOrders: InventoryOrder[] = [
  {
    id: 'HM-2058',
    customer: 'M. A.',
    placed: 'Today, 9:42 AM',
    lines: [{ productId: 'throw', quantity: 2 }],
    status: 'awaiting',
  },
  {
    id: 'HM-2057',
    customer: 'S. K.',
    placed: 'Today, 8:16 AM',
    lines: [{ productId: 'basket', quantity: 2 }],
    status: 'reserved',
    allocations: [
      { productId: 'basket', warehouseId: 'addis', quantity: 1 },
      { productId: 'basket', warehouseId: 'nairobi', quantity: 1 },
    ],
  },
  {
    id: 'HM-2055',
    customer: 'T. G.',
    placed: 'Yesterday, 4:03 PM',
    lines: [{ productId: 'coffee', quantity: 1 }],
    status: 'backorder',
  },
  {
    id: 'HM-2052',
    customer: 'L. B.',
    placed: 'Yesterday, 1:27 PM',
    lines: [{ productId: 'sneakers', quantity: 1 }],
    status: 'dispatched',
  },
]

const initialMovements: Movement[] = [
  {
    label: 'Stock count synced',
    detail: 'Handwoven Cotton Throw · Addis Ababa FC · 14 units',
    kind: 'receive',
  },
  {
    label: 'Inter-warehouse transfer',
    detail: 'Classic White Sneakers · Nairobi Hub → London Warehouse · 2 units',
    kind: 'transfer',
  },
]

function getStockTotals(product: InventoryProduct) {
  return Object.values(product.warehouses).reduce<{
    onHand: number
    reserved: number
    available: number
  }>(
    (totals, stock) => ({
      onHand: totals.onHand + stock.onHand,
      reserved: totals.reserved + stock.reserved,
      available: totals.available + stock.onHand - stock.reserved,
    }),
    { onHand: 0, reserved: 0, available: 0 },
  )
}

function allocateOrder(
  products: InventoryProduct[],
  order: InventoryOrder,
): { products: InventoryProduct[]; allocations: InventoryAllocation[] } | null {
  const updatedProducts = products.map((product) => ({
    ...product,
    warehouses: Object.fromEntries(
      Object.entries(product.warehouses).map(([warehouseId, stock]) => [
        warehouseId,
        { ...stock },
      ]),
    ),
  }))
  const allocations: InventoryAllocation[] = []

  for (const line of order.lines) {
    const product = updatedProducts.find((entry) => entry.id === line.productId)
    if (!product) return null

    let remaining = line.quantity
    for (const warehouse of warehouses) {
      const stock = product.warehouses[warehouse.id]
      if (!stock) continue

      const available = stock.onHand - stock.reserved
      const reserved = Math.min(available, remaining)
      if (reserved <= 0) continue

      stock.reserved += reserved
      allocations.push({
        productId: product.id,
        warehouseId: warehouse.id,
        quantity: reserved,
      })
      remaining -= reserved
      if (remaining === 0) break
    }

    if (remaining > 0) return null
  }

  return { products: updatedProducts, allocations }
}

function dispatchOrder(
  products: InventoryProduct[],
  order: InventoryOrder,
): InventoryProduct[] | null {
  if (!order.allocations?.length) return null

  const updatedProducts = products.map((product) => ({
    ...product,
    warehouses: Object.fromEntries(
      Object.entries(product.warehouses).map(([warehouseId, stock]) => [
        warehouseId,
        { ...stock },
      ]),
    ),
  }))

  for (const allocation of order.allocations) {
    const product = updatedProducts.find(
      (entry) => entry.id === allocation.productId,
    )
    const stock = product?.warehouses[allocation.warehouseId]
    if (
      !stock ||
      stock.reserved < allocation.quantity ||
      stock.onHand < allocation.quantity
    ) {
      return null
    }
    stock.reserved -= allocation.quantity
    stock.onHand -= allocation.quantity
  }

  return updatedProducts
}

function InventoryDashboard() {
  const { t, i18n } = useTranslation()
  const [products, setProducts] = useState(initialProducts)
  const [orders, setOrders] = useState(initialOrders)
  const [movements, setMovements] = useState(initialMovements)
  const [search, setSearch] = useState('')
  const [lowStockThreshold, setLowStockThreshold] = useState('5')
  const [movementMode, setMovementMode] = useState<MovementMode>(null)
  const [movementProductId, setMovementProductId] = useState(
    initialProducts[0].id,
  )
  const [sourceWarehouse, setSourceWarehouse] = useState(warehouses[0].id)
  const [targetWarehouse, setTargetWarehouse] = useState(warehouses[1].id)
  const [movementQuantity, setMovementQuantity] = useState('1')
  const [movementError, setMovementError] = useState('')
  const [orderNotice, setOrderNotice] = useState('')

  const lowStockLimit = Math.max(0, Number(lowStockThreshold) || 0)
  const totals = products.reduce(
    (summary, product) => {
      const stock = getStockTotals(product)
      return {
        available: summary.available + stock.available,
        reserved: summary.reserved + stock.reserved,
        lowStock: summary.lowStock + (stock.available <= lowStockLimit ? 1 : 0),
      }
    },
    { available: 0, reserved: 0, lowStock: 0 },
  )
  const openOrders = orders.filter(
    (order) => order.status !== 'dispatched',
  ).length
  const filteredProducts = products.filter((product) => {
    const query = search.trim().toLowerCase()
    return (
      !query ||
      product.name.toLowerCase().includes(query) ||
      product.sku.toLowerCase().includes(query)
    )
  })

  const openMovement = (mode: Exclude<MovementMode, null>) => {
    setMovementMode(mode)
    setMovementError('')
    setMovementProductId(products[0]?.id ?? '')
    setMovementQuantity('1')
  }

  const applyMovement = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const quantity = Number(movementQuantity)
    const product = products.find((entry) => entry.id === movementProductId)
    if (!product || !Number.isInteger(quantity) || quantity <= 0) {
      setMovementError(t('inventoryDashboard.validQuantity'))
      return
    }

    if (movementMode === 'receive') {
      setProducts((current) =>
        current.map((entry) =>
          entry.id !== product.id
            ? entry
            : {
                ...entry,
                warehouses: {
                  ...entry.warehouses,
                  [targetWarehouse]: {
                    ...entry.warehouses[targetWarehouse],
                    onHand:
                      entry.warehouses[targetWarehouse].onHand + quantity,
                  },
                },
              },
        ),
      )
      setMovements((current) => [
        {
          kind: 'receive',
          label: t('inventoryDashboard.stockReceived'),
          detail: `${product.name} · ${
            warehouses.find((entry) => entry.id === targetWarehouse)?.name
          } · ${quantity} ${t('inventoryDashboard.units')}`,
        },
        ...current,
      ])
      setMovementMode(null)
      return
    }

    if (movementMode === 'transfer') {
      if (sourceWarehouse === targetWarehouse) {
        setMovementError(t('inventoryDashboard.chooseDifferentWarehouse'))
        return
      }

      const sourceStock = product.warehouses[sourceWarehouse]
      const sourceAvailable = sourceStock.onHand - sourceStock.reserved
      if (quantity > sourceAvailable) {
        setMovementError(
          t('inventoryDashboard.notEnoughTransferable', {
            available: sourceAvailable,
          }),
        )
        return
      }

      setProducts((current) =>
        current.map((entry) => {
          if (entry.id !== product.id) return entry
          return {
            ...entry,
            warehouses: {
              ...entry.warehouses,
              [sourceWarehouse]: {
                ...entry.warehouses[sourceWarehouse],
                onHand: entry.warehouses[sourceWarehouse].onHand - quantity,
              },
              [targetWarehouse]: {
                ...entry.warehouses[targetWarehouse],
                onHand: entry.warehouses[targetWarehouse].onHand + quantity,
              },
            },
          }
        }),
      )
      setMovements((current) => [
        {
          kind: 'transfer',
          label: t('inventoryDashboard.warehouseTransfer'),
          detail: `${product.name} · ${
            warehouses.find((entry) => entry.id === sourceWarehouse)?.name
          } → ${
            warehouses.find((entry) => entry.id === targetWarehouse)?.name
          } · ${quantity} ${t('inventoryDashboard.units')}`,
        },
        ...current,
      ])
      setMovementMode(null)
    }
  }

  const handleOrderAction = (orderId: string) => {
    const order = orders.find((entry) => entry.id === orderId)
    if (!order) return

    setOrderNotice('')
    if (order.status === 'reserved') {
      const dispatchedProducts = dispatchOrder(products, order)
      if (!dispatchedProducts) {
        setOrderNotice(t('inventoryDashboard.dispatchFailed'))
        return
      }
      setProducts(dispatchedProducts)
      setOrders((current) =>
        current.map((entry) =>
          entry.id === orderId
            ? { ...entry, status: 'dispatched', allocations: undefined }
            : entry,
        ),
      )
      setOrderNotice(t('inventoryDashboard.orderDispatched', { orderId }))
      return
    }

    if (order.status === 'dispatched') return

    const reservation = allocateOrder(products, order)
    if (!reservation) {
      setOrders((current) =>
        current.map((entry) =>
          entry.id === orderId ? { ...entry, status: 'backorder' } : entry,
        ),
      )
      setOrderNotice(t('inventoryDashboard.insufficientStock', { orderId }))
      return
    }

    setProducts(reservation.products)
    setOrders((current) =>
      current.map((entry) =>
        entry.id === orderId
          ? {
              ...entry,
              status: 'reserved',
              allocations: reservation.allocations,
            }
          : entry,
      ),
    )
    setOrderNotice(t('inventoryDashboard.stockReserved', { orderId }))
  }

  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#F6F7F9] px-4 py-8 text-slate-900 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-7xl">
          <div className="mb-6 flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
            <CircleAlert size={17} className="mt-0.5 shrink-0 text-amber-700" />
            <p className="font-semibold">{t('inventoryDashboard.previewNotice')}</p>
          </div>

          <section className="mb-7 flex flex-col justify-between gap-5 md:flex-row md:items-end">
            <div>
              <p className="mb-2 text-sm font-bold uppercase tracking-[0.16em] text-[#92713B]">
                {t('inventoryDashboard.eyebrow')}
              </p>
              <h1 className="text-3xl font-bold tracking-tight text-[#172033] sm:text-4xl">
                {t('inventoryDashboard.title')}
              </h1>
              <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
                {t('inventoryDashboard.description')}
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                to="/seller"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                {t('inventoryDashboard.sellerDashboard')}
              </Link>
              <Link
                to="/shipping"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                <Truck size={16} />
                {t('inventoryDashboard.shippingDashboard')}
              </Link>
            </div>
          </section>

          <section
            aria-label={t('inventoryDashboard.inventoryOverview')}
            className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              label={t('inventoryDashboard.availableUnits')}
              value={totals.available.toLocaleString(i18n.resolvedLanguage)}
              detail={t('inventoryDashboard.availableUnitsDetail')}
              icon={<Boxes size={19} />}
            />
            <MetricCard
              label={t('inventoryDashboard.reservedUnits')}
              value={totals.reserved.toLocaleString(i18n.resolvedLanguage)}
              detail={t('inventoryDashboard.reservedUnitsDetail')}
              icon={<PackageCheck size={19} />}
            />
            <MetricCard
              label={t('inventoryDashboard.lowStockProducts')}
              value={String(totals.lowStock)}
              detail={t('inventoryDashboard.lowStockProductsDetail', {
                threshold: lowStockLimit,
              })}
              icon={<BellRing size={19} />}
            />
            <MetricCard
              label={t('inventoryDashboard.openOrders')}
              value={String(openOrders)}
              detail={t('inventoryDashboard.openOrdersDetail')}
              icon={<Truck size={19} />}
            />
          </section>

          <section className="mb-6 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="mb-5 flex flex-wrap items-start justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('inventoryDashboard.warehouseInventory')}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 size={13} />
                    {t('inventoryDashboard.availabilitySyncOn')}
                  </span>
                </div>
                <p className="mt-1 text-sm text-slate-500">
                  {t('inventoryDashboard.warehouseDescription')}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => openMovement('receive')}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <ArrowDownToLine size={15} />
                  {t('inventoryDashboard.receiveStock')}
                </button>
                <button
                  type="button"
                  onClick={() => openMovement('transfer')}
                  className="inline-flex items-center gap-2 rounded-lg bg-[#172B45] px-3 py-2 text-sm font-semibold text-white hover:bg-[#263E5D]"
                >
                  <ArrowRightLeft size={15} />
                  {t('inventoryDashboard.transferStock')}
                </button>
              </div>
            </div>

            <div className="mb-4 grid gap-3 md:grid-cols-3">
              {warehouses.map((warehouse) => {
                const warehouseUnits = products.reduce(
                  (sum, product) =>
                    sum +
                    product.warehouses[warehouse.id].onHand -
                    product.warehouses[warehouse.id].reserved,
                  0,
                )

                return (
                  <div
                    key={warehouse.id}
                    className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 p-3.5"
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="rounded-lg bg-white p-2 text-[#263E5D] shadow-sm">
                        <WarehouseIcon size={17} />
                      </span>
                      <span>
                        <span className="block text-sm font-semibold text-slate-800">
                          {warehouse.name}
                        </span>
                        <span className="text-xs text-slate-500">
                          {warehouse.location}
                        </span>
                      </span>
                    </div>
                    <span className="text-sm font-bold text-slate-900">
                      {warehouseUnits}
                      <span className="ml-1 text-xs font-normal text-slate-500">
                        {t('inventoryDashboard.availableShort')}
                      </span>
                    </span>
                  </div>
                )
              })}
            </div>

            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
              <label className="relative min-w-[220px] flex-1 sm:max-w-sm">
                <span className="sr-only">{t('inventoryDashboard.searchProducts')}</span>
                <Search
                  size={16}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                />
                <input
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder={t('inventoryDashboard.searchProducts')}
                  className="w-full rounded-lg border border-slate-300 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-[#92713B] focus:ring-2 focus:ring-amber-100"
                />
              </label>
              <label className="text-xs font-medium text-slate-500">
                {t('inventoryDashboard.lowStockThreshold')}
                <span className="ml-2 inline-flex items-center rounded-lg border border-slate-300 bg-white px-2.5">
                  <input
                    type="number"
                    min="0"
                    value={lowStockThreshold}
                    onChange={(event) => setLowStockThreshold(event.target.value)}
                    className="w-12 py-2 text-sm text-slate-800 outline-none"
                    aria-label={t('inventoryDashboard.lowStockThreshold')}
                  />
                  {t('inventoryDashboard.units')}
                </span>
              </label>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[900px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                    <th className="pb-3 font-semibold">{t('inventoryDashboard.product')}</th>
                    {warehouses.map((warehouse) => (
                      <th key={warehouse.id} className="pb-3 font-semibold">
                        {warehouse.name}
                      </th>
                    ))}
                    <th className="pb-3 font-semibold">{t('inventoryDashboard.totalAvailable')}</th>
                    <th className="pb-3 font-semibold">{t('inventoryDashboard.availability')}</th>
                  </tr>
                </thead>
                <tbody>
                  {filteredProducts.map((product) => {
                    const stockTotals = getStockTotals(product)
                    const availability =
                      stockTotals.available === 0
                        ? 'outOfStock'
                        : stockTotals.available <= lowStockLimit
                          ? 'lowStock'
                          : 'inStock'
                    const availabilityClasses = {
                      inStock: 'bg-emerald-50 text-emerald-700',
                      lowStock: 'bg-amber-50 text-amber-800',
                      outOfStock: 'bg-rose-50 text-rose-700',
                    }[availability]

                    return (
                      <tr
                        key={product.id}
                        className="border-b border-slate-50 last:border-0"
                      >
                        <td className="py-4">
                          <span className="block font-semibold text-slate-800">
                            {product.name}
                          </span>
                          <span className="mt-0.5 block text-xs text-slate-500">
                            {product.sku} · {product.category}
                          </span>
                        </td>
                        {warehouses.map((warehouse) => {
                          const stock = product.warehouses[warehouse.id]
                          return (
                            <td key={warehouse.id} className="py-4">
                              <span className="block font-semibold text-slate-800">
                                {stock.onHand} {t('inventoryDashboard.onHand')}
                              </span>
                              <span className="mt-0.5 block text-xs text-slate-500">
                                {stock.reserved} {t('inventoryDashboard.reservedShort')}
                              </span>
                            </td>
                          )
                        })}
                        <td className="py-4 font-bold text-slate-900">
                          {stockTotals.available}
                        </td>
                        <td className="py-4">
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${availabilityClasses}`}
                          >
                            {t(`inventoryDashboard.${availability}`)}
                          </span>
                        </td>
                      </tr>
                    )
                  })}
                  {filteredProducts.length === 0 && (
                    <tr>
                      <td
                        colSpan={warehouses.length + 3}
                        className="py-8 text-center text-sm text-slate-500"
                      >
                        {t('inventoryDashboard.noProducts')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
            <p className="mt-4 text-xs leading-5 text-slate-500">
              {t('inventoryDashboard.syncPreviewNote')}
            </p>
          </section>

          <section className="mb-6 grid gap-6 xl:grid-cols-[1.25fr_0.75fr]">
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">
                    {t('inventoryDashboard.orderManagement')}
                  </h2>
                  <p className="mt-1 text-sm text-slate-500">
                    {t('inventoryDashboard.orderManagementDescription')}
                  </p>
                </div>
                <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                  {t('inventoryDashboard.sampleOrders')}
                </span>
              </div>
              {orderNotice && (
                <p role="status" className="mb-4 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900">
                  {orderNotice}
                </p>
              )}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[650px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-xs uppercase tracking-wide text-slate-400">
                      <th className="pb-3 font-semibold">{t('inventoryDashboard.order')}</th>
                      <th className="pb-3 font-semibold">{t('inventoryDashboard.customer')}</th>
                      <th className="pb-3 font-semibold">{t('inventoryDashboard.items')}</th>
                      <th className="pb-3 font-semibold">{t('inventoryDashboard.placed')}</th>
                      <th className="pb-3 font-semibold">{t('inventoryDashboard.status')}</th>
                      <th className="pb-3 font-semibold">{t('inventoryDashboard.action')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.map((order) => {
                      const statusClasses = {
                        awaiting: 'bg-blue-50 text-blue-700',
                        reserved: 'bg-violet-50 text-violet-700',
                        backorder: 'bg-rose-50 text-rose-700',
                        dispatched: 'bg-emerald-50 text-emerald-700',
                      }[order.status]

                      return (
                        <tr
                          key={order.id}
                          className="border-b border-slate-50 last:border-0"
                        >
                          <td className="py-3 font-semibold text-[#263E5D]">
                            {order.id}
                          </td>
                          <td className="py-3 text-slate-700">{order.customer}</td>
                          <td className="py-3 text-slate-600">
                            {order.lines.reduce(
                              (count, line) => count + line.quantity,
                              0,
                            )}
                          </td>
                          <td className="py-3 text-slate-500">{order.placed}</td>
                          <td className="py-3">
                            <span
                              className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusClasses}`}
                            >
                              {t(`inventoryDashboard.${order.status}`)}
                            </span>
                          </td>
                          <td className="py-3">
                            {order.status === 'dispatched' ? (
                              <span className="text-xs text-slate-400">—</span>
                            ) : (
                              <button
                                type="button"
                                onClick={() => handleOrderAction(order.id)}
                                className="whitespace-nowrap text-xs font-semibold text-[#263E5D] underline-offset-2 hover:underline"
                              >
                                {order.status === 'reserved'
                                  ? t('inventoryDashboard.markDispatched')
                                  : order.status === 'backorder'
                                    ? t('inventoryDashboard.retryReservation')
                                    : t('inventoryDashboard.reserveStock')}
                              </button>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
              <p className="mt-4 text-xs leading-5 text-slate-500">
                {t('inventoryDashboard.reservationNote')}
              </p>
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 shadow-sm sm:p-6">
                <div className="flex items-center gap-3">
                  <CircleAlert size={20} className="text-rose-700" />
                  <div>
                    <h2 className="text-base font-bold text-rose-900">
                      {t('inventoryDashboard.stockAlerts')}
                    </h2>
                    <p className="mt-1 text-sm text-rose-800">
                      {t('inventoryDashboard.stockAlertCount', {
                        count: totals.lowStock,
                      })}
                    </p>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  {products
                    .filter(
                      (product) =>
                        getStockTotals(product).available <= lowStockLimit,
                    )
                    .map((product) => (
                      <div
                        key={product.id}
                        className="flex items-center justify-between gap-3 rounded-lg bg-white/70 px-3 py-2 text-sm"
                      >
                        <span className="font-medium text-rose-950">
                          {product.name}
                        </span>
                        <span className="shrink-0 font-bold text-rose-800">
                          {getStockTotals(product).available}{' '}
                          {t('inventoryDashboard.left')}
                        </span>
                      </div>
                    ))}
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="mb-4 flex items-center gap-3">
                  <div className="rounded-xl bg-blue-50 p-2.5 text-blue-700">
                    <Clock3 size={19} />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      {t('inventoryDashboard.recentMovements')}
                    </h2>
                    <p className="text-xs text-slate-500">
                      {t('inventoryDashboard.thisSession')}
                    </p>
                  </div>
                </div>
                <div className="space-y-3">
                  {movements.slice(0, 4).map((movement, index) => (
                    <div
                      key={`${movement.label}-${index}`}
                      className="flex gap-2.5 border-b border-slate-100 pb-3 last:border-0 last:pb-0"
                    >
                      <span className="mt-0.5 text-[#263E5D]">
                        {movement.kind === 'receive' ? (
                          <ArrowDownToLine size={15} />
                        ) : (
                          <ArrowRightLeft size={15} />
                        )}
                      </span>
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {movement.label}
                        </p>
                        <p className="mt-0.5 text-xs leading-5 text-slate-500">
                          {movement.detail}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl bg-[#172B45] p-5 text-white sm:p-6">
            <div className="flex items-start gap-3">
              <ShieldCheck size={20} className="mt-0.5 shrink-0 text-[#E6C77F]" />
              <div>
                <h2 className="font-bold">{t('inventoryDashboard.oversellProtection')}</h2>
                <p className="mt-1 max-w-4xl text-sm leading-6 text-slate-300">
                  {t('inventoryDashboard.oversellProtectionDescription')}
                </p>
              </div>
            </div>
          </section>
        </div>
      </main>
      <Footer />

      {movementMode && (
        <MovementModal
          mode={movementMode}
          products={products}
          sourceWarehouse={sourceWarehouse}
          targetWarehouse={targetWarehouse}
          productId={movementProductId}
          quantity={movementQuantity}
          error={movementError}
          onSourceWarehouseChange={setSourceWarehouse}
          onTargetWarehouseChange={setTargetWarehouse}
          onProductChange={setMovementProductId}
          onQuantityChange={setMovementQuantity}
          onSubmit={applyMovement}
          onClose={() => setMovementMode(null)}
          t={t}
        />
      )}
    </>
  )
}

function MetricCard({
  label,
  value,
  detail,
  icon,
}: {
  label: string
  value: string
  detail: string
  icon: ReactNode
}) {
  return (
    <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-slate-500">{label}</p>
        <span className="rounded-lg bg-slate-50 p-2 text-[#263E5D]">{icon}</span>
      </div>
      <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">{value}</p>
      <p className="mt-2 text-xs text-slate-500">{detail}</p>
    </article>
  )
}

function MovementModal({
  mode,
  products,
  sourceWarehouse,
  targetWarehouse,
  productId,
  quantity,
  error,
  onSourceWarehouseChange,
  onTargetWarehouseChange,
  onProductChange,
  onQuantityChange,
  onSubmit,
  onClose,
  t,
}: {
  mode: Exclude<MovementMode, null>
  products: InventoryProduct[]
  sourceWarehouse: string
  targetWarehouse: string
  productId: string
  quantity: string
  error: string
  onSourceWarehouseChange: (value: string) => void
  onTargetWarehouseChange: (value: string) => void
  onProductChange: (value: string) => void
  onQuantityChange: (value: string) => void
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onClose: () => void
  t: TFunction
}) {
  const selectedProduct = products.find((product) => product.id === productId)
  const sourceStock = selectedProduct?.warehouses[sourceWarehouse]
  const sourceAvailable = sourceStock
    ? sourceStock.onHand - sourceStock.reserved
    : 0
  const title =
    mode === 'receive'
      ? t('inventoryDashboard.receiveStock')
      : t('inventoryDashboard.transferStock')

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/50 p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="inventory-dialog-title"
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            <h2
              id="inventory-dialog-title"
              className="text-xl font-bold text-slate-900"
            >
              {title}
            </h2>
            <p className="mt-1 text-sm leading-5 text-slate-500">
              {mode === 'receive'
                ? t('inventoryDashboard.receiveDescription')
                : t('inventoryDashboard.transferDescription')}
            </p>
          </div>
          <button
            type="button"
            aria-label={t('inventoryDashboard.close')}
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
          >
            <X size={19} />
          </button>
        </div>
        <form onSubmit={onSubmit} className="space-y-4">
          <label className="block text-sm font-semibold text-slate-700">
            {t('inventoryDashboard.product')}
            <select
              value={productId}
              onChange={(event) => onProductChange(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-[#92713B] focus:ring-2 focus:ring-amber-100"
            >
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name} · {product.sku}
                </option>
              ))}
            </select>
          </label>
          {mode === 'transfer' && (
            <label className="block text-sm font-semibold text-slate-700">
              {t('inventoryDashboard.fromWarehouse')}
              <select
                value={sourceWarehouse}
                onChange={(event) => onSourceWarehouseChange(event.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-[#92713B] focus:ring-2 focus:ring-amber-100"
              >
                {warehouses.map((warehouse) => {
                  const stock = selectedProduct?.warehouses[warehouse.id]
                  const available = stock
                    ? stock.onHand - stock.reserved
                    : 0

                  return (
                    <option key={warehouse.id} value={warehouse.id}>
                      {warehouse.name} · {available}{' '}
                      {t('inventoryDashboard.availableShort')}
                    </option>
                  )
                })}
              </select>
              <span className="mt-1 block text-xs font-normal text-slate-500">
                {t('inventoryDashboard.transferableUnits', {
                  count: sourceAvailable,
                })}
              </span>
            </label>
          )}
          <label className="block text-sm font-semibold text-slate-700">
            {mode === 'receive'
              ? t('inventoryDashboard.destinationWarehouse')
              : t('inventoryDashboard.toWarehouse')}
            <select
              value={targetWarehouse}
              onChange={(event) => onTargetWarehouseChange(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 font-normal outline-none focus:border-[#92713B] focus:ring-2 focus:ring-amber-100"
            >
              {warehouses.map((warehouse) => (
                <option key={warehouse.id} value={warehouse.id}>
                  {warehouse.name} · {warehouse.location}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-semibold text-slate-700">
            {t('inventoryDashboard.quantity')}
            <input
              type="number"
              required
              min="1"
              step="1"
              value={quantity}
              onChange={(event) => onQuantityChange(event.target.value)}
              className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-[#92713B] focus:ring-2 focus:ring-amber-100"
            />
          </label>
          {error && (
            <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2.5 text-sm text-rose-800">
              {error}
            </p>
          )}
          <p className="rounded-lg bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-900">
            {t('inventoryDashboard.movementPreviewNote')}
          </p>
          <div className="flex justify-end gap-3 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {t('inventoryDashboard.cancel')}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#172B45] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#263E5D]"
            >
              {mode === 'receive'
                ? t('inventoryDashboard.confirmReceive')
                : t('inventoryDashboard.confirmTransfer')}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

export default InventoryDashboard
