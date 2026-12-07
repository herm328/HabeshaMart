import { getCustomerData, submitCustomerAction } from './customerAuthApi'

export interface CustomerOrderItem {
  productId: number
  name: string
  unitPriceEtb: number
  quantity: number
  lineTotalEtb: number
}

export interface CustomerOrder {
  id: number
  orderNumber: string
  destinationCountry: string
  deliveryAddress: string
  subtotalEtb: number
  deliveryFeeEtb: number | null
  totalEtb: number | null
  status: 'submitted' | 'confirmed' | 'cancelled' | 'fulfilled'
  paymentStatus: 'not_configured' | 'pending' | 'paid' | 'failed' | 'refunded'
  createdAt: string
  items: CustomerOrderItem[]
}

export interface CreateOrderInput {
  items: { productId: number; quantity: number }[]
  phone: string
  countryCode: string
  address: string
  latitude: number
  longitude: number
  notes: string
}

export async function getCustomerOrders(): Promise<CustomerOrder[]> {
  const response = await getCustomerData<{ orders: CustomerOrder[] }>('/customer-orders.php')
  return response.orders
}

export async function createCustomerOrder(input: CreateOrderInput): Promise<{ order: CustomerOrder; message: string }> {
  return submitCustomerAction('/customer-orders.php', input)
}
