import { describe, it, expect } from 'vitest'
import { calculateOrderTotal, cancelEligibility } from '@/utils/order_utils'

describe('calculateOrderTotal', () => {
  it('ara toplamı ve KDV yi hesaplar', () => {
    const t = calculateOrderTotal([
      { price: 100, quantity: 2 },
      { price: 50, quantity: 1 },
    ])
    expect(t.subtotal).toBe(250)
    expect(t.tax).toBe(50)
    expect(t.total).toBe(300)
  })

  it('1000 TL lik siparişte indirim uygulanmaz', () => {
    const t = calculateOrderTotal([{ price: 1000, quantity: 1 }])
    expect(t.discount).toBe(0)
    expect(t.total).toBe(1200)
  })

  it('1000 TL üzeri siparişte %10 indirim uygulanır', () => {
    const t = calculateOrderTotal([{ price: 1500, quantity: 1 }])
    expect(t.discount).toBe(180)
    expect(t.total).toBe(1620)
  })
})

describe('cancelEligibility', () => {
  const pending = { status: 'PENDING', customerId: 1 }

  it('PENDING sipariş sahibine iptal izni verir', () => {
    expect(cancelEligibility(pending, 1)).toEqual({ ok: true })
  })

  it('olmayan sipariş 404 döner', () => {
    const r = cancelEligibility(null, 1)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.status).toBe(404)
  })

  it('başkasının siparişi 404 döner', () => {
    const r = cancelEligibility(pending, 2)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.status).toBe(404)
  })

  it('iptal edilmiş sipariş 409 döner', () => {
    const r = cancelEligibility({ status: 'CANCELLED', customerId: 1 }, 1)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.status).toBe(409)
  })

  it('kargodaki sipariş iptal edilemez', () => {
    const r = cancelEligibility({ status: 'SHIPPED', customerId: 1 }, 1)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.status).toBe(400)
  })
})
