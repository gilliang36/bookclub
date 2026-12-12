import 'server-only'
import { cookies } from 'next/headers'
import { HOST_COOKIE_NAME, verifySessionToken } from './auth'

/** Middleware guards the host pages; this guards the host actions too. */
export async function requireHost() {
  const store = await cookies()
  if (!(await verifySessionToken(store.get(HOST_COOKIE_NAME)?.value))) {
    throw new Error('Host login required.')
  }
}
