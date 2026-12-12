'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { getSupabaseAdmin } from '@/lib/supabase'
import { getBallots, getBooks, getMembers, getRound, picksNeeded } from '@/lib/data'
import { closeRound } from '@/lib/closeRound'

export async function submitBallot(roundId: string, memberId: string, ranking: string[]) {
  const round = await getRound(roundId)
  if (!round || round.status !== 'open') {
    return { error: 'Voting has closed for this round.' }
  }
  const [books, members] = await Promise.all([getBooks(roundId), getMembers()])
  const member = members.find((m) => m.id === memberId)
  if (!member) return { error: 'Unknown voter.' }

  const ids = new Set(books.map((b) => b.id))
  const clean = Array.from(new Set(ranking)).filter((id) => ids.has(id))
  if (clean.length !== picksNeeded(books.length)) {
    return { error: `Please pick ${picksNeeded(books.length)} books.` }
  }

  const db = getSupabaseAdmin()
  const { error } = await db.from('bc_ballots').upsert({
    round_id: roundId,
    member_id: memberId,
    ranking: clean,
    updated_at: new Date().toISOString(),
  })
  if (error) return { error: error.message }

  const ballots = await getBallots(roundId)
  const allIn = members.every((m) => ballots.some((b) => b.member_id === m.id))
  if (allIn) await closeRound(roundId)

  revalidatePath('/')
  redirect(allIn ? '/' : `/?voted=${encodeURIComponent(member.name)}`)
}
