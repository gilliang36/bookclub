'use server'

import { revalidatePath } from 'next/cache'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getMembers } from '@/lib/data'

export async function rateBook(bookId: string, memberId: string, stars: number) {
  if (!Number.isInteger(stars * 2) || stars < 0.5 || stars > 5) return { error: 'Pick ½ to 5 stars.' }
  const members = await getMembers()
  if (!members.some((m) => m.id === memberId)) return { error: 'Unknown reader.' }
  const db = getSupabaseAdmin()
  const { data: book } = await db.from('bc_books').select('id').eq('id', bookId).maybeSingle()
  if (!book) return { error: 'Book not found.' }
  const { error } = await db.from('bc_ratings').upsert({
    book_id: bookId,
    member_id: memberId,
    stars,
    updated_at: new Date().toISOString(),
  })
  if (error) return { error: error.message }
  revalidatePath('/history')
  revalidatePath('/results/[roundId]', 'page')
  return { ok: true }
}
