import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { HOST_COOKIE_NAME, verifySessionToken } from '@/lib/auth'

export async function middleware(request: NextRequest) {
  if (request.nextUrl.pathname === '/host/login') return NextResponse.next()

  const token = request.cookies.get(HOST_COOKIE_NAME)?.value
  if (!(await verifySessionToken(token))) {
    const url = request.nextUrl.clone()
    url.pathname = '/host/login'
    url.search = ''
    return NextResponse.redirect(url)
  }
  return NextResponse.next()
}

export const config = { matcher: ['/host/:path*'] }
