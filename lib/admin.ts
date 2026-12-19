import { createHash, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'

export const ADMIN_COOKIE = 'admin_session'

const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'shopAdmin2021!'

function adminToken() {
  return createHash('sha256').update(ADMIN_PASSWORD).digest('hex')
}

export function checkPassword(password: string) {
  const a = Buffer.from(password)
  const b = Buffer.from(ADMIN_PASSWORD)
  return a.length === b.length && timingSafeEqual(a, b)
}

export function getAdminToken() {
  return adminToken()
}

export async function isAdmin() {
  const store = await cookies()
  return store.get(ADMIN_COOKIE)?.value === adminToken()
}
