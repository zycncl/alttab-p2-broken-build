import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import prisma from '@/lib/db'
import { cancelEligibility } from '@/utils/order_utils'
import { CUSTOMER_COOKIE, DEFAULT_CUSTOMER_ID } from '@/lib/config'

export const dynamic = 'force-dynamic'

export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const store = await cookies()
  const customerId = Number(store.get(CUSTOMER_COOKIE)?.value || DEFAULT_CUSTOMER_ID)

  const order = await prisma.order.findUnique({
    where: { id: Number(id) },
    include: { items: true },
  })

  const check = cancelEligibility(order, customerId)
  if (!check.ok) {
    return NextResponse.json({ error: check.error }, { status: check.status ?? 400 })
  }

  const updated = await prisma.$transaction(async (tx) => {
    const res = await tx.order.updateMany({
      where: { id: order!.id, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    })
    if (res.count === 0) return null

    for (const item of order!.items) {
      await tx.product.update({
        where: { id: item.productId },
        data: { stock: { increment: item.quantity } },
      })
    }
    return tx.order.findUnique({ where: { id: order!.id } })
  })

  if (!updated) {
    return NextResponse.json({ error: 'Sipariş zaten iptal edilmiş.' }, { status: 409 })
  }
  return NextResponse.json(updated)
}
