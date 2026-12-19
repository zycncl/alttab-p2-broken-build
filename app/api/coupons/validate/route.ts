import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { getCart } from '@/lib/cart'
import { calculateOrderTotal } from '@/utils/order_utils'
import { validateCouponCode, normalizeCouponCode } from '@/lib/coupons'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const body: any = await req.json().catch(() => ({}))
  const code = String(body.code || '')

  const cart = await getCart()
  if (!cart.length) {
    return NextResponse.json({ ok: false, error: 'Sepetiniz boş.' })
  }

  const quantities = new Map<number, number>()
  for (const line of cart) {
    quantities.set(line.productId, (quantities.get(line.productId) || 0) + line.quantity)
  }
  const products = await prisma.product.findMany({
    where: { id: { in: Array.from(quantities.keys()) } },
  })
  const byId = new Map(products.map((p) => [p.id, p]))
  const lines: { price: number; quantity: number }[] = []
  for (const [productId, quantity] of quantities) {
    const p = byId.get(productId)
    if (p) lines.push({ price: p.price, quantity })
  }

  const base = calculateOrderTotal(lines)
  const check = await validateCouponCode(code, base.total)
  if (!check.ok) {
    return NextResponse.json({ ok: false, error: check.error })
  }

  const withCoupon = calculateOrderTotal(lines, check.coupon!.percent)
  return NextResponse.json({
    ok: true,
    code: normalizeCouponCode(code),
    percent: check.coupon!.percent,
    discount: withCoupon.discount - base.discount,
    total: withCoupon.total,
  })
}
