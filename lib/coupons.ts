import prisma from './db'
import { findCouponByCode, checkCoupon, normalizeCouponCode } from '@/helpers/couponHelpers'
import type { CouponCheck } from '@/helpers/couponHelpers'

export async function validateCouponCode(
  code: string | undefined,
  orderTotal: number,
): Promise<CouponCheck> {
  const coupons = await prisma.coupon.findMany()
  const coupon = findCouponByCode(coupons, code || '')
  return checkCoupon(coupon, orderTotal)
}

export { normalizeCouponCode }
