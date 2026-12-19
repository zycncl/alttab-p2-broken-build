export function buildProductWhere(q: string, category: string) {
  const where: any = {}
  if (q) {
    where.OR = [{ name: { contains: q } }, { description: { contains: q } }]
  }
  if (category) {
    where.category = category
  }
  return where
}

export function listCategories(products: { category: string }[]) {
  return Array.from(new Set(products.map((p) => p.category))).sort((a, b) => a.localeCompare(b, 'tr'))
}
