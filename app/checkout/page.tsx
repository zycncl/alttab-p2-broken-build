'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { formatTL } from '@/utils/money'
import { calcCartTotal } from '@/helpers/cartHelpers'
import { hasCheckoutFieldErrors, isSuccessfulOrderResponse, validateCheckoutFields } from '@/helpers/checkoutHelpers'
import type { CheckoutFieldErrors } from '@/helpers/checkoutHelpers'

export default function CheckoutPage() {
  const [items, setItems] = useState<any[]>([])
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [status, setStatus] = useState<'idle' | 'sending' | 'done'>('idle')
  const [orderId, setOrderId] = useState<number | null>(null)
  const [fieldErrors, setFieldErrors] = useState<CheckoutFieldErrors>({})
  const [formError, setFormError] = useState<{ message: string; productName?: string } | null>(null)
  const [coupon, setCoupon] = useState<{ code: string; percent: number } | null>(null)

  useEffect(() => {
    try {
      const saved = localStorage.getItem('appliedCoupon')
      if (saved) setCoupon(JSON.parse(saved))
    } catch {}
    fetch('/api/cart', { cache: 'no-store' })
      .then((r) => r.json())
      .then((d) => setItems(d.items || []))
  }, [])

  async function submit(e: any) {
    e.preventDefault()

    const checked = validateCheckoutFields({ name, email })
    setFieldErrors(checked.errors)
    setFormError(null)
    if (hasCheckoutFieldErrors(checked.errors)) return

    setStatus('sending')
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: checked.name, email: checked.email, couponCode: coupon?.code }),
      })
      const data: any = await res.json().catch(() => ({}))

      if (res.ok && isSuccessfulOrderResponse(data)) {
        setOrderId(data.id)
        setStatus('done')
        return
      }

      setFieldErrors({ name: data.fields?.name, email: data.fields?.email })
      setFormError({
        message: data.error || 'Sipariş oluşturulamadı. Lütfen tekrar deneyin.',
        productName: typeof data.productName === 'string' ? data.productName : undefined,
      })
      if (data.code === 'INVALID_COUPON') {
        setCoupon(null)
        localStorage.removeItem('appliedCoupon')
      }
      setStatus('idle')
    } catch {
      setFormError({ message: 'Sipariş oluşturulurken beklenmeyen bir hata oluştu. Lütfen tekrar deneyin.' })
      setStatus('idle')
    }
  }

  const totals = calcCartTotal(items, coupon?.percent ?? 0)

  if (status === 'done' && orderId) {
    return (
      <div className="alert ok">
        <p>
          Siparişiniz alındı. Sipariş numarası: <strong>#{orderId}</strong>
        </p>
        <p>
          <Link href="/orders">Siparişlerim sayfasına git</Link>
        </p>
      </div>
    )
  }

  return (
    <div>
      <h1>Sipariş Oluştur</h1>
      <p>
        {items.length} kalem ürün — Ödenecek tutar: <strong>{formatTL(totals.total)}</strong>
        {coupon && <span className="muted"> (Kupon: {coupon.code})</span>}
      </p>
      {formError && (
        <div className="alert err" role="alert">
          <p>{formError.message}</p>
          {formError.productName && (
            <p>
              <Link href="/cart">Sepete dön ve ürün adedini güncelle</Link>
            </p>
          )}
        </div>
      )}
      <form onSubmit={submit} className="card" style={{ display: 'grid', gap: 10, maxWidth: 400 }}>
        <label>
          Ad Soyad
          <br />
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            style={{ width: '100%' }}
            aria-invalid={Boolean(fieldErrors.name)}
          />
          {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
        </label>
        <label>
          E-posta
          <br />
          <input
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            style={{ width: '100%' }}
            aria-invalid={Boolean(fieldErrors.email)}
          />
          {fieldErrors.email && <span className="field-error">{fieldErrors.email}</span>}
        </label>
        <button type="submit" disabled={status === 'sending'}>
          {status === 'sending' ? 'Gönderiliyor...' : 'Siparişi onayla'}
        </button>
      </form>
    </div>
  )
}
