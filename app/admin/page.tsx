'use client'

import { useEffect, useState } from 'react'
import { formatTL } from '@/utils/money'
import { isLowStock, lowStockProducts } from '@/helpers/stockHelpers'

export default function AdminPage() {
  const [authed, setAuthed] = useState(false)
  const [pw, setPw] = useState('')
  const [products, setProducts] = useState<any[]>([])
  const [msg, setMsg] = useState('')
  const lowStock = lowStockProducts(products)

  useEffect(() => {
    if (sessionStorage.getItem('admin') === '1') setAuthed(true)
  }, [])

  useEffect(() => {
    if (authed) load()
  }, [authed])

  async function load() {
    const res = await fetch('/api/admin/products', { cache: 'no-store' })
    if (res.status === 401) {
      sessionStorage.removeItem('admin')
      setAuthed(false)
      return
    }
    setProducts(await res.json())
  }

  async function login(e: any) {
    e.preventDefault()
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw }),
    })
    if (res.ok) {
      sessionStorage.setItem('admin', '1')
      setAuthed(true)
    } else {
      setMsg('Hatalı şifre')
    }
  }

  async function logout() {
    await fetch('/api/admin/login', { method: 'DELETE' })
    sessionStorage.removeItem('admin')
    setAuthed(false)
    setProducts([])
  }

  async function saveStock(p: any) {
    await fetch('/api/admin/stock', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId: p.id, stock: p.stock }),
    })
    setMsg(p.name + ' stoğu güncellendi')
  }

  async function savePrice(p: any) {
    await fetch('/api/admin/products', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: p.id, price: p.price }),
    })
    setMsg(p.name + ' fiyatı güncellendi')
  }

  function setField(id: number, field: string, value: any) {
    setProducts((list) => list.map((p) => (p.id === id ? { ...p, [field]: value } : p)))
  }

  if (!authed) {
    return (
      <form onSubmit={login} className="card" style={{ maxWidth: 320 }}>
        <h2>Yönetici girişi</h2>
        <input type="password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Şifre" />{' '}
        <button type="submit">Giriş</button>
        {msg && <p className="alert err">{msg}</p>}
      </form>
    )
  }

  return (
    <div>
      <h1>
        Ürün / Stok Yönetimi{' '}
        <button className="secondary" onClick={logout} style={{ float: 'right' }}>
          Çıkış
        </button>
      </h1>
      {msg && <div className="alert ok">{msg}</div>}
      {lowStock.length > 0 && (
        <div className="alert err">
          <strong>Düşük stok uyarısı:</strong>{' '}
          {lowStock.map((p) => `${p.name} (${p.stock})`).join(', ')}
        </div>
      )}
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Ürün</th>
            <th>Kategori</th>
            <th>Fiyat</th>
            <th>Stok</th>
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id} className={isLowStock(Number(p.stock)) ? 'low-stock' : undefined}>
              <td>{p.id}</td>
              <td>{p.name}</td>
              <td>{p.category}</td>
              <td>
                <input
                  type="number"
                  step="0.01"
                  value={p.price}
                  onChange={(e) => setField(p.id, 'price', e.target.value)}
                  style={{ width: 100 }}
                />{' '}
                <button className="secondary" onClick={() => savePrice(p)}>
                  Kaydet
                </button>
                <div className="muted">{formatTL(Number(p.price))}</div>
              </td>
              <td>
                <input
                  type="number"
                  value={p.stock}
                  onChange={(e) => setField(p.id, 'stock', e.target.value)}
                  style={{ width: 80 }}
                />{' '}
                <button className="secondary" onClick={() => saveStock(p)}>
                  Kaydet
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
