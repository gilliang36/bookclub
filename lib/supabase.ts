import 'server-only'
import { createClient, SupabaseClient } from '@supabase/supabase-js'

let client: SupabaseClient | null = null

const READ_METHODS = new Set(['GET', 'HEAD'])
const MAX_ATTEMPTS = 3

/**
 * fetch that retries reads when the request never got a response. On
 * Vercel the function is frozen between visits, and the first request after
 * a quiet spell can go out on a connection Supabase already closed, which
 * fails with "fetch failed" -- the page used to error until someone
 * refreshed. Only GET/HEAD are retried so a write is never sent twice.
 */
async function fetchWithRetry(
  input: RequestInfo | URL,
  init?: RequestInit
): Promise<Response> {
  const method = (
    init?.method ?? (input instanceof Request ? input.method : 'GET')
  ).toUpperCase()
  const attempts = READ_METHODS.has(method) ? MAX_ATTEMPTS : 1

  for (let attempt = 1; ; attempt++) {
    try {
      return await fetch(input, init)
    } catch (err) {
      if (attempt >= attempts) throw err
      await new Promise((resolve) => setTimeout(resolve, 150 * attempt))
    }
  }
}

/**
 * Server-only Supabase client using the service role key. There is no
 * per-player auth in this app -- every read and write happens inside a
 * server component or server action, so the service role key never reaches
 * the browser. Do not import this from a "use client" file.
 */
export function getSupabaseAdmin(): SupabaseClient {
  if (client) return client

  // The project address isn't secret, so it has a built-in default.
  const url = process.env.SUPABASE_URL || 'https://wlgfbkgchsirqwjylrmq.supabase.co'
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!url || !serviceRoleKey) {
    throw new Error(
      'Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY environment variables.'
    )
  }

  client = createClient(url, serviceRoleKey, {
    auth: { persistSession: false },
    global: { fetch: fetchWithRetry },
  })

  return client
}
