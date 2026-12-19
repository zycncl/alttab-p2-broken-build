import { NextResponse } from 'next/server'
import prisma from '@/lib/db'
import { buildProductWhere } from '@/helpers/searchHelpers'

export const dynamic = 'force-dynamic'

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url)
  const q = (searchParams.get('q') || '').trim()
  const category = (searchParams.get('category') || '').trim()

  const products = await prisma.product.findMany({
    where: buildProductWhere(q, category),
    orderBy: { name: 'asc' },
  })

  return NextResponse.json(products)
}
