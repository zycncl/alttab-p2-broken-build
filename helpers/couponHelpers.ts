export type CouponLike = {
  code: string
  percent: number
  active: boolean
  minTotal: number | null
  expiresAt: Date | string | null
}

export type CouponCheck = { ok: boolean; error?: string; coupon?: CouponLike }

export function normalizeCouponCode(code: string) {
  return code.trim().toUpperCase()
}

export function findCouponByCode<T extends CouponLike>(coupons: T[], code: string): T | null {
  const normalized = normalizeCouponCode(code)
  if (!normalized) return null
  return coupons.find((c) => normalizeCouponCode(c.code) === normalized) || null
}

export function formatMinTotal(minTotal: number) {
  return minTotal.toFixed(2).replace('.', ',') + ' ₺'
}

export function checkCoupon(coupon: CouponLike | null, orderTotal: number, now = new Date()): CouponCheck {
  if (!coupon || !coupon.active) {
    return { ok: false, error: 'Kupon kodu geçersiz.' }
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < now.getTime()) {
    return { ok: false, error: 'Bu kuponun süresi dolmuş.' }
  }
  if (coupon.minTotal != null && orderTotal < coupon.minTotal) {
    return { ok: false, error: `Bu kupon ${formatMinTotal(coupon.minTotal)} ve üzeri siparişlerde geçerli.` }
  }
  return { ok: true, coupon }
}
