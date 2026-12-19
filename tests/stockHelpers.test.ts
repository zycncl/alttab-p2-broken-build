import { describe, it, expect } from 'vitest'
import { isLowStock, lowStockProducts } from '@/helpers/stockHelpers'
import { LOW_STOCK_THRESHOLD } from '@/lib/config'

const p = (id: number, stock: number) => ({ id, name: 'P' + id, stock })

describe('isLowStock', () => {
  it('eşik dahil düşük sayılır, eşik üstü düşük sayılmaz', () => {
    expect(isLowStock(LOW_STOCK_THRESHOLD)).toBe(true)
    expect(isLowStock(LOW_STOCK_THRESHOLD + 1)).toBe(false)
    expect(isLowStock(0)).toBe(true)
  })
})

describe('lowStockProducts', () => {
  it('yalnız düşük stoklu ürünleri en az stoklu önce döner', () => {
    const list = [p(1, 50), p(2, 5), p(3, 1), p(4, 6), p(5, 3)]
    expect(lowStockProducts(list).map((x) => x.id)).toEqual([3, 5, 2])
  })

  it('düşük stok yoksa boş döner', () => {
    expect(lowStockProducts([p(1, 10), p(2, 7)])).toEqual([])
  })
})
