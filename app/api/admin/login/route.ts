import { NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { ADMIN_COOKIE, checkPassword, getAdminToken } from '@/lib/admin'

export const dynamic = 'force-dynamic'

export async function POST(req: Request) {
  const body: any = await req.json().catch(() => ({}))
  if (!checkPassword(String(body.password || ''))) {
    return NextResponse.json({ error: 'Hatalı şifre' }, { status: 401 })
  }

  const store = await cookies()
  store.set(ADMIN_COOKIE, getAdminToken(), {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 8,
  })
  return NextResponse.json({ ok: true })
}

export async function DELETE() {
  const store = await cookies()
  store.delete(ADMIN_COOKIE)
  return NextResponse.json({ ok: true })
}
