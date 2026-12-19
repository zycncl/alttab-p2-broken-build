import { TAX_RATE, DISCOUNT_THRESHOLD, DISCOUNT_RATE } from '@/lib/config'
import { applyCoupon } from '@/lib/pricing'
import { round2 } from './money'

export type OrderLine = {
  productId?: number
  price: number
  quantity: number
}

export type OrderTotals = {
  subtotal: number
  tax: number
  discount: number
  total: number
}

export function calculateOrderTotal(lines: OrderLine[], couponPercent = 0): OrderTotals {
  let subtotal = 0
  lines.forEach((l) => {
    subtotal += l.price * l.quantity
  })

  const tax = subtotal * TAX_RATE
  let total = subtotal + tax

  let discount = 0
  if (subtotal > DISCOUNT_THRESHOLD) {
    discount = total * DISCOUNT_RATE
    total = total - discount
  }

  if (couponPercent > 0) {
    const couponDiscount = round2(applyCoupon(total, couponPercent))
    discount = round2(discount + couponDiscount)
    total = round2(total - couponDiscount)
  }

  return {
    subtotal: round2(subtotal),
    tax: round2(tax),
    discount: round2(discount),
    total: round2(total),
  }
}

export const computeOrderTotals = calculateOrderTotal

export type CancelEligibility = { ok: boolean; status?: number; error?: string }

export function cancelEligibility(
  order: { status: string; customerId: number } | null,
  customerId: number,
): CancelEligibility {
  if (!order) return { ok: false, status: 404, error: 'Sipariş bulunamadı.' }
  if (order.customerId !== customerId) return { ok: false, status: 404, error: 'Sipariş bulunamadı.' }
  if (order.status === 'CANCELLED') return { ok: false, status: 409, error: 'Sipariş zaten iptal edilmiş.' }
  if (order.status !== 'PENDING') {
    return { ok: false, status: 400, error: 'Yalnızca hazırlanan siparişler iptal edilebilir.' }
  }
  return { ok: true }
}

export function order_status_label(status: string) {
  switch (status) {
    case 'PENDING':
      return 'Hazırlanıyor'
    case 'SHIPPED':
      return 'Kargoda'
    case 'CANCELLED':
      return 'İptal edildi'
    default:
      return status
  }
}
