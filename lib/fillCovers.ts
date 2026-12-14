import 'server-only'
import { getSupabaseAdmin } from './supabase'
import { bookDetails, searchBooks } from './books'
import type { Book } from './data'

/**
 * Books added straight to the shelf (not through the host search) start with
 * just a title. Look each one up once and save its cover, author and summary.
 */
export async function fillMissingCovers(books: Book[]): Promise<Book[]> {
  const missing = books.filter((b) => !b.cover_url)
  if (!missing.length) return books
  const db = getSupabaseAdmin()
  const filled = new Map<string, Book>()
  await Promise.all(
    missing.map(async (b) => {
      try {
        const hits = await searchBooks(b.author ? `${b.title} ${b.author}` : b.title)
        const hit = hits.find((h) => h.coverUrl) ?? hits[0]
        if (!hit) return
        const d = await bookDetails(hit)
        if (!d.coverUrl) return
        const patch = {
          cover_url: d.coverUrl,
          author: b.author ?? hit.author,
          year: b.year ?? hit.year,
          synopsis: b.synopsis ?? d.synopsis,
          source_id: b.source_id ?? hit.sourceId,
        }
        await db.from('bc_books').update(patch).eq('id', b.id)
        filled.set(b.id, { ...b, ...patch })
      } catch {
        // Try again on the next visit.
      }
    })
  )
  return books.map((b) => filled.get(b.id) ?? b)
}
