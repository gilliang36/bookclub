import { NextResponse } from 'next/server'
import { getSupabaseAdmin } from '@/lib/supabase'
import { findIsbn } from '@/lib/books'

/** Sends people to the book's Goodreads page, looking up its ISBN once. */
export async function GET(
  _req: Request,
  { params }: { params: Promise<{ bookId: string }> }
) {
  const { bookId } = await params
  const db = getSupabaseAdmin()
  const { data: book } = await db
    .from('bc_books')
    .select('id, title, author, source_id, isbn')
    .eq('id', bookId)
    .maybeSingle()
  if (!book) return NextResponse.redirect('https://www.goodreads.com/')

  let isbn: string | null = book.isbn
  if (!isbn) {
    isbn = await findIsbn(book)
    if (isbn) await db.from('bc_books').update({ isbn }).eq('id', book.id)
  }

  const q = `${book.title} ${book.author?.split(',')[0] ?? ''}`.trim()
  return NextResponse.redirect(
    isbn
      ? `https://www.goodreads.com/book/isbn/${isbn}`
      : `https://www.goodreads.com/search?q=${encodeURIComponent(q)}&search_type=books`
  )
}
