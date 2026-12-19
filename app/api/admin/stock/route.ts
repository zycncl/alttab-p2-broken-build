import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { isAdmin } from '@/lib/admin'

export async function POST(req: Request) {
  if (!(await isAdmin())) {
    return NextResponse.json({ error: 'Yetkisiz' }, { status: 401 })
  }
  const body: any = await req.json()
  const product = await prisma.product.update({
    where: { id: Number(body.productId) },
    data: { stock: Number(body.stock) },
  })
  return NextResponse.json(product)
}
