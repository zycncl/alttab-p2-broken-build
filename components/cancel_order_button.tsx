'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

export default function CancelOrderButton({ orderId }: { orderId: number }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function cancel() {
    if (!confirm('Siparişi iptal etmek istediğinize emin misiniz?')) return
    setBusy(true)
    setError('')
    const res = await fetch(`/api/orders/${orderId}/cancel`, { method: 'POST' })
    const data: any = await res.json().catch(() => ({}))
    setBusy(false)
    if (res.ok) {
      router.refresh()
    } else {
      setError(data.error || 'Sipariş iptal edilemedi.')
    }
  }

  return (
    <span>
      <button className="secondary" onClick={cancel} disabled={busy}>
        {busy ? 'İptal ediliyor...' : 'Siparişi iptal et'}
      </button>
      {error && <span className="field-error" style={{ marginLeft: 8 }}>{error}</span>}
    </span>
  )
}
