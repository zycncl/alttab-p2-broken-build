import { isValidEmail } from './cartHelpers'

export type CheckoutFieldErrors = {
  name?: string
  email?: string
}

export function validateCheckoutFields(input: { name?: unknown; email?: unknown } | null | undefined = {}) {
  const name = typeof input?.name === 'string' ? input.name.trim() : ''
  const email = typeof input?.email === 'string' ? input.email.trim() : ''
  const errors: CheckoutFieldErrors = {}

  if (!name) errors.name = 'Ad soyad gerekli.'
  if (!email) errors.email = 'E-posta gerekli.'
  else if (!isValidEmail(email)) errors.email = 'Geçerli bir e-posta adresi girin.'

  return { name, email, errors }
}

export function hasCheckoutFieldErrors(errors: CheckoutFieldErrors) {
  return Boolean(errors.name || errors.email)
}

export type CheckoutStockLine = { productId: number; quantity: number }
export type CheckoutStockProduct = { id: number; name: string; stock: number }

export function findInsufficientStock<T extends CheckoutStockProduct>(
  lines: CheckoutStockLine[],
  products: T[],
) {
  const byId = new Map(products.map((p) => [p.id, p]))
  for (const line of lines) {
    const product = byId.get(line.productId)
    if (product && product.stock < line.quantity) {
      return { line, product }
    }
  }
  return null
}

export function isSuccessfulOrderResponse(data: unknown): data is { id: number; total?: number } {
  return typeof data === 'object' && data !== null && typeof (data as any).id === 'number'
}
