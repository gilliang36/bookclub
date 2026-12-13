'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { getSupabaseAdmin } from '@/lib/supabase'
import { requireHost } from '@/lib/hostGuard'
import { bookDetails, cleanText } from '@/lib/books'
import { closeRound, startRevote as startRevoteFor } from '@/lib/closeRound'
import { getBallots, getBooks, getMembers, getRound } from '@/lib/data'

const str = (f: FormData, k: string) => String(f.get(k) ?? '').trim()

function done(to = '/host') {
  revalidatePath('/', 'layout')
  redirect(to)
}

function check(res: { error: { message: string } | null }) {
  if (res.error) throw new Error(res.error.message)
}

async function setupRound(roundId: string) {
  const round = await getRound(roundId)
  if (!round || round.status !== 'setup') throw new Error('Books can only change during setup.')
  return round
}

export async function createRound(f: FormData) {
  await requireHost()
  const title = str(f, 'title') || 'Our next read'
  const host_member_id = str(f, 'hostId') || null
  check(await getSupabaseAdmin().from('bc_rounds').insert({ title, host_member_id }))
  done()
}

export async function renameRound(f: FormData) {
  await requireHost()
  const title = str(f, 'title')
  if (title) {
    check(await getSupabaseAdmin().from('bc_rounds').update({ title }).eq('id', str(f, 'roundId')))
  }
  done()
}

export async function deleteRound(f: FormData) {
  await requireHost()
  check(await getSupabaseAdmin().from('bc_rounds').delete().eq('id', str(f, 'roundId')))
  done()
}

async function nextSort(roundId: string) {
  const books = await getBooks(roundId)
  return books.reduce((m, b) => Math.max(m, b.sort), 0) + 1
}

export async function addFoundBook(f: FormData) {
  await requireHost()
  const roundId = str(f, 'roundId')
  await setupRound(roundId)
  const hit = {
    sourceId: str(f, 'sourceId'),
    title: str(f, 'title'),
    author: str(f, 'author') || null,
    year: parseInt(str(f, 'year'), 10) || null,
    coverUrl: str(f, 'coverUrl') || null,
    synopsis: str(f, 'synopsis') || null,
  }
  const { synopsis, coverUrl } = await bookDetails(hit)
  check(
    await getSupabaseAdmin().from('bc_books').insert({
      round_id: roundId,
      title: hit.title,
      author: hit.author,
      year: hit.year,
      cover_url: coverUrl,
      synopsis,
      source_id: hit.sourceId,
      sort: await nextSort(roundId),
    })
  )
  done()
}

export async function addManualBook(f: FormData) {
  await requireHost()
  const roundId = str(f, 'roundId')
  await setupRound(roundId)
  const title = str(f, 'title')
  if (!title) done()
  check(
    await getSupabaseAdmin().from('bc_books').insert({
      round_id: roundId,
      title,
      author: str(f, 'author') || null,
      cover_url: str(f, 'coverUrl') || null,
      synopsis: cleanText(str(f, 'synopsis'), 4000),
      sort: await nextSort(roundId),
    })
  )
  done()
}

export async function updateBook(f: FormData) {
  await requireHost()
  check(
    await getSupabaseAdmin()
      .from('bc_books')
      .update({
        title: str(f, 'title') || undefined,
        author: str(f, 'author') || null,
        cover_url: str(f, 'coverUrl') || null,
        synopsis: str(f, 'synopsis') || null,
      })
      .eq('id', str(f, 'bookId'))
  )
  done()
}

export async function removeBook(f: FormData) {
  await requireHost()
  const db = getSupabaseAdmin()
  const bookId = str(f, 'bookId')
  const roundId = str(f, 'roundId')
  await setupRound(roundId)
  // Anyone who had ranked this book needs to vote again.
  const ballots = await getBallots(roundId)
  const affected = ballots.filter((b) => b.ranking.includes(bookId)).map((b) => b.member_id)
  if (affected.length) {
    check(await db.from('bc_ballots').delete().eq('round_id', roundId).in('member_id', affected))
  }
  check(await db.from('bc_books').delete().eq('id', bookId))
  done()
}

export async function openVoting(f: FormData) {
  await requireHost()
  const roundId = str(f, 'roundId')
  await setupRound(roundId)
  if ((await getBooks(roundId)).length < 2) throw new Error('Add at least 2 books first.')
  check(await getSupabaseAdmin().from('bc_rounds').update({ status: 'open' }).eq('id', roundId))
  done()
}

export async function backToSetup(f: FormData) {
  await requireHost()
  check(
    await getSupabaseAdmin()
      .from('bc_rounds')
      .update({ status: 'setup' })
      .eq('id', str(f, 'roundId'))
      .eq('status', 'open')
  )
  done()
}

export async function closeNow(f: FormData) {
  await requireHost()
  const round = await getRound(str(f, 'roundId'))
  if (round?.status === 'open') await closeRound(round.id)
  done()
}

export async function reopenRound(f: FormData) {
  await requireHost()
  check(
    await getSupabaseAdmin()
      .from('bc_rounds')
      .update({ status: 'open', result: null, winner_book_id: null, closed_at: null })
      .eq('id', str(f, 'roundId'))
  )
  done()
}

export async function startRevote(f: FormData) {
  await requireHost()
  await startRevoteFor(str(f, 'roundId'))
  done()
}

/** After a revote that's still tied, the club settles it and the host records it. */
export async function pickWinner(f: FormData) {
  await requireHost()
  const round = await getRound(str(f, 'roundId'))
  const bookId = str(f, 'bookId')
  if (!round?.result || !round.result.tied.includes(bookId)) throw new Error('Not one of the tied books.')
  check(
    await getSupabaseAdmin()
      .from('bc_rounds')
      .update({
        winner_book_id: bookId,
        result: { ...round.result, winner: bookId, tied: [], tiebreak: 'the club picked it together' },
      })
      .eq('id', round.id)
  )
  done()
}

export async function addMember(f: FormData) {
  await requireHost()
  const name = str(f, 'name')
  if (name) {
    const members = await getMembers()
    const sort = members.reduce((m, x) => Math.max(m, x.sort), 0) + 1
    check(await getSupabaseAdmin().from('bc_members').insert({ name, sort }))
  }
  done('/host#people')
}

export async function renameMember(f: FormData) {
  await requireHost()
  const name = str(f, 'name')
  if (name) {
    check(await getSupabaseAdmin().from('bc_members').update({ name }).eq('id', str(f, 'memberId')))
  }
  done('/host#people')
}

export async function setRoundHost(f: FormData) {
  await requireHost()
  check(
    await getSupabaseAdmin()
      .from('bc_rounds')
      .update({ host_member_id: str(f, 'hostId') || null })
      .eq('id', str(f, 'roundId'))
  )
  done()
}

/** Swap a member with the one before them in the hosting order. */
export async function moveMemberUp(f: FormData) {
  await requireHost()
  const members = await getMembers()
  const i = members.findIndex((m) => m.id === str(f, 'memberId'))
  if (i > 0) {
    const order = [...members]
    ;[order[i - 1], order[i]] = [order[i], order[i - 1]]
    const db = getSupabaseAdmin()
    for (const [n, m] of order.entries()) {
      check(await db.from('bc_members').update({ sort: n + 1 }).eq('id', m.id))
    }
  }
  done('/host#people')
}

export async function removeMember(f: FormData) {
  await requireHost()
  check(await getSupabaseAdmin().from('bc_members').delete().eq('id', str(f, 'memberId')))
  done('/host#people')
}
