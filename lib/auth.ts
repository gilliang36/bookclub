// Deliberately no `import 'server-only'` here: this module is also imported
// by middleware.ts, which runs in the edge runtime, not a normal server
// context, and mixing the two has caused bundling issues in the past.

export const HOST_COOKIE_NAME = 'bookclub_host'

/**
 * Signing uses Web Crypto (globalThis.crypto.subtle) rather than Node's
 * `crypto` module because this code also runs inside middleware, which
 * executes in the edge runtime and doesn't have Node's crypto module.
 */
async function getKey(): Promise<CryptoKey> {
  // HOST_SESSION_SECRET is optional: without it, the login cookie is signed
  // with the database key plus the PIN, both secret already. Changing the PIN
  // then logs everyone out, which is what you'd want anyway.
  const secret =
    process.env.HOST_SESSION_SECRET ||
    `${process.env.SUPABASE_SERVICE_ROLE_KEY ?? ''}|${process.env.HOST_PIN ?? ''}`
  if (secret.length < 20) {
    throw new Error('Set SUPABASE_SERVICE_ROLE_KEY and HOST_PIN in Vercel.')
  }
  return crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )
}

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i)
  }
  return diff === 0
}

const SESSION_PAYLOAD = 'host'

export async function createSessionToken(): Promise<string> {
  const key = await getKey()
  const sig = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(SESSION_PAYLOAD)
  )
  return `${SESSION_PAYLOAD}.${toHex(sig)}`
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<boolean> {
  if (!token) return false
  const [payload, sigHex] = token.split('.')
  if (payload !== SESSION_PAYLOAD || !sigHex) return false

  const key = await getKey()
  const expectedSig = await crypto.subtle.sign(
    'HMAC',
    key,
    new TextEncoder().encode(payload)
  )
  return safeEqual(toHex(expectedSig), sigHex)
}

export function checkHostPin(pin: string): boolean {
  const expected = process.env.HOST_PIN
  if (!expected) {
    throw new Error('HOST_PIN environment variable is not set.')
  }
  return safeEqual(pin, expected)
}

