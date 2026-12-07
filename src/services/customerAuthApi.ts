export interface Customer {
  id: number
  fullName: string
  email: string
}

interface SessionResponse {
  authenticated: boolean
  user: Customer | null
  csrfToken: string
}

interface AuthResponse {
  success: true
  user: Customer
  csrfToken: string
}

const apiBase = (import.meta.env.VITE_API_BASE_URL?.trim() || '/api').replace(/\/+$/, '')
let csrfToken = ''

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  headers.set('Accept', 'application/json')
  if (init.body !== undefined) headers.set('Content-Type', 'application/json')
  if (init.method && !['GET', 'HEAD', 'OPTIONS'].includes(init.method.toUpperCase())) {
    if (!csrfToken) await refreshCsrfToken()
    headers.set('X-CSRF-Token', csrfToken)
  }

  let response: Response
  try {
    response = await fetch(`${apiBase}${path}`, {
      ...init,
      credentials: 'include',
      headers,
    })
  } catch {
    throw new Error('Could not reach the account service. Check that the website API is running.')
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new Error('The account service returned an invalid response.')
  }
  if (!response.ok) {
    const message = typeof payload === 'object' && payload !== null && 'message' in payload && typeof payload.message === 'string'
      ? payload.message
      : `The account request failed (${response.status}).`
    throw new Error(message)
  }
  return payload as T
}

async function refreshCsrfToken(): Promise<void> {
  const response = await request<{ csrfToken: string }>('/customer-auth.php?action=csrf')
  csrfToken = response.csrfToken
}

export async function getCustomerSession(): Promise<SessionResponse> {
  const response = await request<SessionResponse>('/customer-auth.php?action=session')
  csrfToken = response.csrfToken
  return response
}

export async function registerCustomer(input: {
  fullName: string
  email: string
  password: string
}): Promise<AuthResponse> {
  const response = await request<AuthResponse>('/customer-auth.php?action=register', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  csrfToken = response.csrfToken
  return response
}

export async function loginCustomer(input: {
  email: string
  password: string
}): Promise<AuthResponse> {
  const response = await request<AuthResponse>('/customer-auth.php?action=login', {
    method: 'POST',
    body: JSON.stringify(input),
  })
  csrfToken = response.csrfToken
  return response
}

export async function logoutCustomer(): Promise<void> {
  await request<{ success: true }>('/customer-auth.php?action=logout', {
    method: 'POST',
    body: JSON.stringify({}),
  })
  csrfToken = ''
}

export function getCustomerData<T>(path: string): Promise<T> {
  return request<T>(path)
}

export function submitCustomerAction<T>(path: string, body: unknown): Promise<T> {
  return request<T>(path, { method: 'POST', body: JSON.stringify(body) })
}
