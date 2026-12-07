import { getCustomerData, submitCustomerAction } from './customerAuthApi'

export interface CustomerReview {
  id: number
  fullName: string
  rating: number
  comment: string
  createdAt: string
}

export interface BookingRequestInput {
  fullName: string
  email: string
  date: string
  time: string
}

export async function getPublicReviews(): Promise<CustomerReview[]> {
  const response = await getCustomerData<{ reviews: CustomerReview[] }>('/customer-content.php?resource=reviews')
  return response.reviews
}

export function sendBookingRequest(input: BookingRequestInput): Promise<{ success: true; reference: string }> {
  return submitCustomerAction('/customer-content.php?resource=booking', input)
}

export function submitReview(input: { rating: number; comment: string }): Promise<{ success: true; status: 'pending' }> {
  return submitCustomerAction('/customer-content.php?resource=review', input)
}
