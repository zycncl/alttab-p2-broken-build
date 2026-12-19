'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatTL, round2 } from '@/utils/money'
import { calcCartTotal } from '@/helpers/cartHelpers'

const COUPON_KEY = 'appliedCoupon'

export default function CartPage() {
  const [items, setItems] = useState<any[]>([])
  const [loaded, setLoaded] = useState(false)
  const [couponInput, setCouponInput] = useState('')
  const [appliedCoupon, setAppliedCoupon] = useState<{ code: string; percent: number } | null>(null)
  const [couponMsg, setCouponMsg] = useState<{ ok: boolean; text: string } | null>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem(COUPON_KEY)
      if (saved) setAppliedCoupon(JSON.parse(saved))
    } catch {}
  }, [])

  async function load() {
    const res = await fetch('/api/cart', { cache: 'no-store' })
    const data = await res.json()
    setItems(data.items || [])
    setLoaded(true)
  }

  useEffect(() => {
    load()
  }, [])

  async function updateQty(productId: number, quantity: number) {
    await fetch('/api/cart', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ productId, quantity }),
    })
    load()
  }

  async function remove(productId: number) {
    await fetch('/api/cart?productId=' + productId, { method: 'DELETE' })
    load()
  }

  async function applyCoupon(e: any) {
    e.preventDefault()
    setCouponMsg(null)
    const res = await fetch('/api/coupons/validate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: couponInput }),
    })
    const data: any = await res.json().catch(() => ({}))
    if (data.ok) {
      const c = { code: data.code, percent: data.percent }
      setAppliedCoupon(c)
      localStorage.setItem(COUPON_KEY, JSON.stringify(c))
      setCouponMsg({ ok: true, text: `${data.code} uygulandı (%${data.percent})` })
      setCouponInput('')
    } else {
      setAppliedCoupon(null)
      localStorage.removeItem(COUPON_KEY)
      setCouponMsg({ ok: false, text: data.error || 'Kupon uygulanamadı.' })
    }
  }

  function removeCoupon() {
    setAppliedCoupon(null)
    localStorage.removeItem(COUPON_KEY)
    setCouponMsg(null)
  }

  if (!loaded) return <p className="muted">Yükleniyor...</p>
  if (items.length === 0)
    return (
      <div>
        <h1>Sepet</h1>
        <p>
          Sepetiniz boş. <Link href="/">Alışverişe başla</Link>
        </p>
      </div>
    )

  const baseTotals = calcCartTotal(items)
  const totals = calcCartTotal(items, appliedCoupon?.percent ?? 0)
  const couponDiscount = round2(totals.discount - baseTotals.discount)

  return (
    <div>
      <h1>Sepet</h1>
      <table>
        <thead>
          <tr>
            <th>Ürün</th>
            <th>Birim</th>
            <th>Adet</th>
            <th>Tutar</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.productId}>
              <td>{i.product.name}</td>
              <td>{formatTL(i.product.price)}</td>
              <td>
                <input
                  type="number"
                  min={0}
                  value={i.quantity}
                  onChange={(e) => updateQty(i.productId, Number(e.target.value))}
                  style={{ width: 70 }}
                />
              </td>
              <td>{formatTL(i.product.price * i.quantity)}</td>
              <td>
                <button className="secondary" onClick={() => remove(i.productId)}>
                  Sil
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="totals card">
        <div>
          <span>Ara toplam</span>
          <span>{formatTL(totals.subtotal)}</span>
        </div>
        {baseTotals.discount > 0 && (
          <div>
            <span>İndirim</span>
            <span>-{formatTL(baseTotals.discount)}</span>
          </div>
        )}
        {appliedCoupon && couponDiscount > 0 && (
          <div>
            <span>
              Kupon ({appliedCoupon.code}){' '}
              <button className="secondary" onClick={removeCoupon} style={{ padding: '2px 8px', fontSize: 12 }}>
                Kaldır
              </button>
            </span>
            <span>-{formatTL(couponDiscount)}</span>
          </div>
        )}
        <div>
          <span>KDV (%20)</span>
          <span>{formatTL(totals.tax)}</span>
        </div>
        <div className="grand">
          <span>Toplam</span>
          <span>{formatTL(totals.total)}</span>
        </div>
        <Link href="/checkout">
          <button style={{ width: '100%', marginTop: 10 }}>Siparişi tamamla</button>
        </Link>
      </div>

      <form onSubmit={applyCoupon} className="row" style={{ maxWidth: 320, marginTop: 16 }}>
        <input
          value={couponInput}
          onChange={(e) => setCouponInput(e.target.value)}
          placeholder="Kupon kodu"
          style={{ flex: 1 }}
        />
        <button type="submit">Uygula</button>
      </form>
      {couponMsg && <p className={couponMsg.ok ? 'alert ok' : 'alert err'}>{couponMsg.text}</p>}
    </div>
  )
}
