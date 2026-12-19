import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import prisma from '@/lib/db'
import { getCart, saveCart } from '@/lib/cart'
import { calculateOrderTotal } from '@/utils/order_utils'
import { CUSTOMER_COOKIE, DEFAULT_CUSTOMER_ID } from '@/lib/config'
import { findInsufficientStock, hasCheckoutFieldErrors, validateCheckoutFields } from '@/helpers/checkoutHelpers'
import { validateCouponCode, normalizeCouponCode } from '@/lib/coupons'

export const dynamic = 'force-dynamic'

export async function GET() {
  const store = await cookies()
  const customerId = Number(store.get(CUSTOMER_COOKIE)?.value || DEFAULT_CUSTOMER_ID)
  const orders = await prisma.order.findMany({
    where: { customerId },
    include: { items: true },
    orderBy: { createdAt: 'desc' },
  })
  return NextResponse.json(orders)
}

export async function POST(req: Request) {
  try {
    let body: any
    try {
      body = await req.json()
    } catch {
      return NextResponse.json({ error: 'Geçersiz istek gövdesi.' }, { status: 400 })
    }

    const cart = await getCart()
    if (!cart.length) {
      return NextResponse.json({ error: 'Sepetiniz boş', code: 'EMPTY_CART' }, { status: 400 })
    }

    const checked = validateCheckoutFields(body)
    if (hasCheckoutFieldErrors(checked.errors)) {
      return NextResponse.json(
        { error: 'Lütfen ad soyad ve e-posta alanlarını kontrol edin.', fields: checked.errors },
        { status: 400 },
      )
    }

    const quantities = new Map<number, number>()
    for (const line of cart) {
      quantities.set(line.productId, (quantities.get(line.productId) || 0) + line.quantity)
    }
    const lines = Array.from(quantities, ([productId, quantity]) => ({ productId, quantity }))

    const products = await prisma.product.findMany({
      where: { id: { in: lines.map((l) => l.productId) } },
    })
    const byId = new Map(products.map((p) => [p.id, p]))
    const missing = lines.find((l) => !byId.has(l.productId))
    if (missing) {
      return NextResponse.json(
        { error: 'Sepetinizdeki bir ürün artık mevcut değil. Sepetinizi kontrol edin.', code: 'PRODUCT_UNAVAILABLE', productId: missing.productId },
        { status: 400 },
      )
    }

    const insufficient = findInsufficientStock(lines, products)
    if (insufficient) {
      return NextResponse.json(
        {
          error: `Yetersiz stok: ${insufficient.product.name}`,
          code: 'INSUFFICIENT_STOCK',
          productId: insufficient.product.id,
          productName: insufficient.product.name,
          requestedQuantity: insufficient.line.quantity,
          availableStock: insufficient.product.stock,
        },
        { status: 400 },
      )
    }

    const orderLines = lines.map((l) => {
      const p = byId.get(l.productId)!
      return { productId: p.id, price: p.price, quantity: l.quantity }
    })
    let totals = calculateOrderTotal(orderLines)

    let couponCode: string | null = null
    if (body.couponCode && String(body.couponCode).trim()) {
      const check = await validateCouponCode(String(body.couponCode), totals.total)
      if (!check.ok) {
        return NextResponse.json({ error: check.error, code: 'INVALID_COUPON' }, { status: 400 })
      }
      couponCode = normalizeCouponCode(String(body.couponCode))
      totals = calculateOrderTotal(orderLines, check.coupon!.percent)
    }

    let customer = await prisma.customer.findUnique({ where: { email: checked.email } })
    if (!customer) {
      customer = await prisma.customer.create({ data: { email: checked.email, full_name: checked.name } })
    }

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          customerId: customer!.id,
          status: 'PENDING',
          couponCode,
          subtotal: totals.subtotal,
          discount: totals.discount,
          tax: totals.tax,
          total: totals.total,
          items: {
            create: orderLines.map((l) => ({ productId: l.productId, quantity: l.quantity, unitPrice: l.price })),
          },
        },
      })

      for (const l of orderLines) {
        await tx.product.update({
          where: { id: l.productId },
          data: { stock: { decrement: l.quantity } },
        })
      }

      return created
    })

    // TODO: müşteriye e-posta gönder
    await saveCart([])
    const store = await cookies()
    store.set(CUSTOMER_COOKIE, String(customer.id), { path: '/' })

    return NextResponse.json({ id: order.id, total: order.total })
  } catch (err) {
    console.log('order error', err)
    return NextResponse.json({ error: 'Sipariş oluşturulamadı. Lütfen tekrar deneyin.' }, { status: 500 })
  }
}
