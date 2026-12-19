import { LOW_STOCK_THRESHOLD } from '@/lib/config'

export function isLowStock(stock: number) {
  return stock <= LOW_STOCK_THRESHOLD
}

export function lowStockProducts<T extends { stock: number }>(products: T[]): T[] {
  return products.filter((p) => isLowStock(p.stock)).sort((a, b) => a.stock - b.stock)
}
