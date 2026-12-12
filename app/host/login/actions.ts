'use server'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { HOST_COOKIE_NAME, checkHostPin, createSessionToken } from '@/lib/auth'

export async function login(formData: FormData) {
  const pin = String(formData.get('pin') ?? '')
  if (!pin || !checkHostPin(pin)) redirect('/host/login?error=1')

  const store = await cookies()
  store.set(HOST_COOKIE_NAME, await createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 60,
  })
  redirect('/host')
}

export async function logout() {
  const store = await cookies()
  store.set(HOST_COOKIE_NAME, '', { path: '/', maxAge: 0 })
  redirect('/')
}
