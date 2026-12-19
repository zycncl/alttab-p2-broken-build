import { describe, it, expect } from 'vitest'
import { buildProductWhere, listCategories } from '@/helpers/searchHelpers'

describe('buildProductWhere', () => {
  it('metin ve kategori olmadan boş where döner', () => {
    expect(buildProductWhere('', '')).toEqual({})
  })

  it('yalnız kategori filtresi kurar', () => {
    expect(buildProductWhere('', 'mutfak')).toEqual({ category: 'mutfak' })
  })

  it('metin ve kategoriyi birlikte uygular', () => {
    const w = buildProductWhere('kahve', 'mutfak')
    expect(w.category).toBe('mutfak')
    expect(w.OR).toHaveLength(2)
  })

  it('olmayan kategori de where\'a aynen yazılır (sonuç boş döner)', () => {
    expect(buildProductWhere('', 'boyle-bir-kategori-yok').category).toBe('boyle-bir-kategori-yok')
  })
})

describe('listCategories', () => {
  it('tekrarsız ve alfabetik döner', () => {
    const cats = listCategories([
      { category: 'mutfak' },
      { category: 'ev' },
      { category: 'mutfak' },
      { category: 'elektronik' },
    ])
    expect(cats).toEqual(['elektronik', 'ev', 'mutfak'])
  })
})
