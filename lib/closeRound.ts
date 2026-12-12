import 'server-only'
import { getSupabaseAdmin } from './supabase'
import { getBallots, getBooks, getMembers } from './data'
import { countRankedChoice } from './rcv'

/** Count the votes and lock the round. */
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
}
