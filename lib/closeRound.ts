import 'server-only'
import { getSupabaseAdmin } from './supabase'
import { getBallots, getBooks, getMembers, getRound } from './data'
import { countRankedChoice } from './rcv'

/** Count the votes and lock the round. A tie starts a revote right away. */
export async function closeRound(roundId: string) {
  const db = getSupabaseAdmin()
  const [books, ballots, members] = await Promise.all([
    getBooks(roundId),
    getBallots(roundId),
    getMembers(),
  ])
  const memberIds = new Set(members.map((m) => m.id))
  const result = countRankedChoice(
    books.map((b) => b.id),
    ballots.filter((b) => memberIds.has(b.member_id)).map((b) => b.ranking)
  )
  const { error } = await db
    .from('bc_rounds')
    .update({
      status: 'closed',
      result,
      winner_book_id: result.winner,
      closed_at: new Date().toISOString(),
    })
    .eq('id', roundId)
  if (error) throw new Error(error.message)

  const round = await getRound(roundId)
  if (!result.winner && result.tied.length >= 2 && !round?.revote_of) await startRevote(roundId)
}

/** Open a new round with just the tied books from a closed round. */
export async function startRevote(roundId: string) {
  const db = getSupabaseAdmin()
  const old = await getRound(roundId)
  const tied = old?.result?.tied ?? []
  if (!old || old.winner_book_id || tied.length < 2) return

  const { data: existing } = await db.from('bc_rounds').select('id').eq('revote_of', old.id).limit(1)
  if (existing?.length) return

  const { data: round, error } = await db
    .from('bc_rounds')
    .insert({
      title: old.title,
      status: 'open',
      revote_of: old.id,
      host_member_id: old.host_member_id,
    })
    .select()
    .single()
  if (error) throw new Error(error.message)

  const books = (await getBooks(old.id)).filter((b) => tied.includes(b.id))
  const { error: e2 } = await db.from('bc_books').insert(
    books.map((b, i) => ({
      round_id: round.id,
      title: b.title,
      author: b.author,
      year: b.year,
      cover_url: b.cover_url,
      synopsis: b.synopsis,
      source_id: b.source_id,
      isbn: b.isbn,
      sort: i + 1,
    }))
  )
  if (e2) throw new Error(e2.message)
}
