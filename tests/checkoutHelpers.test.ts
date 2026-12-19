import { describe, it, expect } from 'vitest'
import {
  findInsufficientStock,
  hasCheckoutFieldErrors,
  isSuccessfulOrderResponse,
  validateCheckoutFields,
} from '@/helpers/checkoutHelpers'

describe('validateCheckoutFields', () => {
  it('boş ad soyad ve e-posta için alan hatası döner', () => {
    const result = validateCheckoutFields({ name: '  ', email: '' })
    expect(result.errors.name).toBeTruthy()
    expect(result.errors.email).toBeTruthy()
    expect(hasCheckoutFieldErrors(result.errors)).toBe(true)
  })

  it('geçersiz e-posta için alan hatası döner', () => {
    const result = validateCheckoutFields({ name: 'Ayşe Yılmaz', email: 'ayse@' })
    expect(result.errors.name).toBeUndefined()
    expect(result.errors.email).toBeTruthy()
  })

  it('geçerli bilgileri trimleyerek döner', () => {
    const result = validateCheckoutFields({ name: '  Ayşe Yılmaz  ', email: ' ayse@example.com ' })
    expect(result.name).toBe('Ayşe Yılmaz')
    expect(result.email).toBe('ayse@example.com')
    expect(hasCheckoutFieldErrors(result.errors)).toBe(false)
  })
})

describe('findInsufficientStock', () => {
  const products = [
    { id: 1, name: 'Kahve', stock: 2 },
    { id: 2, name: 'Çay', stock: 5 },
  ]

  it('stoğu yetmeyen ürünü döner', () => {
    const result = findInsufficientStock([{ productId: 1, quantity: 3 }], products)
    expect(result?.product.name).toBe('Kahve')
    expect(result?.line.quantity).toBe(3)
  })

  it('stok yeterliyse null döner', () => {
    expect(findInsufficientStock([{ productId: 2, quantity: 5 }], products)).toBeNull()
  })
})

describe('isSuccessfulOrderResponse', () => {
  it('sipariş idsi yoksa başarı sayılmaz', () => {
    expect(isSuccessfulOrderResponse({})).toBe(false)
    expect(isSuccessfulOrderResponse({ error: 'Yetersiz stok' })).toBe(false)
  })

  it('sipariş idsi varsa başarı sayılır', () => {
    expect(isSuccessfulOrderResponse({ id: 12, total: 118 })).toBe(true)
  })
})
