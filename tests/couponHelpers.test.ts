import { describe, it, expect } from 'vitest'
import { findCouponByCode, checkCoupon, normalizeCouponCode, formatMinTotal } from '@/helpers/couponHelpers'
import { calculateOrderTotal } from '@/utils/order_utils'

const coupon = (over: any = {}) => ({
  code: 'HOSGELDIN10',
  percent: 10,
  active: true,
  minTotal: null,
  expiresAt: null,
  ...over,
})

describe('normalizeCouponCode / findCouponByCode', () => {
  it('büyük/küçük harf duyarsız bulur', () => {
    expect(findCouponByCode([coupon()], 'hosgeldin10')?.code).toBe('HOSGELDIN10')
    expect(normalizeCouponCode('  yilbasi25 ')).toBe('YILBASI25')
  })

  it('olmayan kod null döner', () => {
    expect(findCouponByCode([coupon()], 'YOK123')).toBeNull()
  })
})

describe('checkCoupon', () => {
  const now = new Date('2026-06-01')

  it('olmayan veya pasif kod geçersiz sayılır', () => {
    expect(checkCoupon(null, 100, now)).toEqual({ ok: false, error: 'Kupon kodu geçersiz.' })
    expect(checkCoupon(coupon({ active: false }), 100, now)).toEqual({ ok: false, error: 'Kupon kodu geçersiz.' })
  })

  it('süresi dolmuş kod reddedilir', () => {
    const r = checkCoupon(coupon({ expiresAt: '2026-01-01' }), 100, now)
    expect(r).toEqual({ ok: false, error: 'Bu kuponun süresi dolmuş.' })
  })

  it('alt limitin altındaki toplam reddedilir', () => {
    const r = checkCoupon(coupon({ minTotal: 500 }), 400, now)
    expect(r.ok).toBe(false)
    if (!r.ok) expect(r.error).toContain('500,00 ₺')
  })

  it('geçerli kupon kabul edilir', () => {
    const r = checkCoupon(coupon({ minTotal: 500 }), 600, now)
    expect(r.ok).toBe(true)
  })
})

describe('calculateOrderTotal kupon', () => {
  it('kupon yüzdesi hacim indirimi sonrası tutara uygulanır', () => {
    // subtotal 1500 → hacim indirimi → total 1620 → %10 kupon → 162 indirim
    const t = calculateOrderTotal([{ price: 1500, quantity: 1 }], 10)
    expect(t.discount).toBe(342)
    expect(t.total).toBe(1458)
  })

  it('hacim indirimi yoksa kupon ara toplama uygulanır', () => {
    // subtotal 500 → KDV'li 600 → %10 kupon → 60 indirim → 540
    const t = calculateOrderTotal([{ price: 500, quantity: 1 }], 10)
    expect(t.discount).toBe(60)
    expect(t.total).toBe(540)
  })
})
