'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatTL } from '@/utils/money'
import { listCategories } from '@/helpers/searchHelpers'

export default function ProductList() {
  const [products, setProducts] = useState<any[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [q, setQ] = useState('')
  const [category, setCategory] = useState('')
  const [loading, setLoading] = useState(true)

  async function fetchResults(query: string, cat: string) {
    setLoading(true)
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    if (cat) params.set('category', cat)
    const res = await fetch('/api/search?' + params.toString(), { cache: 'no-store' })
    const data = await res.json()
    setProducts(data)
    setLoading(false)
  }

  useEffect(() => {
    fetch('/api/products')
      .then((r) => r.json())
      .then((data) => {
        setProducts(data)
        setCategories(listCategories(data))
        setLoading(false)
      })
  }, [])

  function onSearch(e: any) {
    e.preventDefault()
    fetchResults(q, category)
  }

  function onCategoryChange(e: any) {
    const cat = e.target.value
    setCategory(cat)
    fetchResults(q, cat)
  }

  return (
    <div>
      <form className="row" onSubmit={onSearch}>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Ürün ara..." style={{ flex: 1 }} />
        <select value={category} onChange={onCategoryChange}>
          <option value="">Tümü</option>
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <button type="submit">Ara</button>
      </form>
      {loading && <p className="muted">Yükleniyor...</p>}
      {!loading && products.length === 0 && <p>Sonuç bulunamadı.</p>}
      <div className="grid">
        {products.map((p) => (
          <div className="card" key={p.id}>
            <h3>
              <Link href={'/products/' + p.id}>{p.name}</Link>
            </h3>
            <div className="muted">{p.category}</div>
            <div className="price">{formatTL(p.price)}</div>
            <div className="muted">Stok: {p.stock}</div>
          </div>
        ))}
      </div>
    </div>
  )
}
