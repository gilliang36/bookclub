import 'server-only'
import { getSupabaseAdmin } from './supabase'
import type { RcvResult } from './rcv'

export type Member = { id: string; name: string; sort: number }
export type Round = {
  id: string
  title: string
  status: 'setup' | 'open' | 'closed'
  revote_of: string | null
  host_member_id: string | null
  winner_book_id: string | null
  result: RcvResult | null
  created_at: string
  closed_at: string | null
  club_year?: number | null
}
export type Book = {
  id: string
  round_id: string
  title: string
  author: string | null
  year: number | null
  cover_url: string | null
  synopsis: string | null
  source_id: string | null
  isbn: string | null
  sort: number
}
export type Ballot = {
  round_id: string
  member_id: string
  ranking: string[]
  updated_at: string
}

function must<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data as T
}

export async function getMembers(): Promise<Member[]> {
  const db = getSupabaseAdmin()
  return must(await db.from('bc_members').select('*').order('sort').order('created_at'))
}

/** The newest round: the one everyone is looking at right now. */
export async function getCurrentRound(): Promise<Round | null> {
  const db = getSupabaseAdmin()
  const rows = must<Round[]>(
    await db.from('bc_rounds').select('*').order('created_at', { ascending: false }).limit(1)
  )
  return rows[0] ?? null
}

export async function getRound(id: string): Promise<Round | null> {
  const db = getSupabaseAdmin()
  return must(await db.from('bc_rounds').select('*').eq('id', id).maybeSingle())
}

export async function getRounds(): Promise<Round[]> {
  const db = getSupabaseAdmin()
  return must(await db.from('bc_rounds').select('*').order('created_at', { ascending: false }))
}

export async function getBooks(roundId: string): Promise<Book[]> {
  const db = getSupabaseAdmin()
  return must(
    await db.from('bc_books').select('*').eq('round_id', roundId).order('sort').order('created_at')
  )
}

export async function getBooksByIds(ids: string[]): Promise<Book[]> {
  if (!ids.length) return []
  const db = getSupabaseAdmin()
  return must(await db.from('bc_books').select('*').in('id', ids))
}

export async function getBallots(roundId: string): Promise<Ballot[]> {
  const db = getSupabaseAdmin()
  return must(await db.from('bc_ballots').select('*').eq('round_id', roundId))
}

/** How many books each voter ranks: 3, or fewer if the list is shorter. */
export function picksNeeded(bookCount: number) {
  return Math.min(3, bookCount)
}

const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December']

/** Suggested name and host for the next round: next month, next person in the rotation. */
export function suggestNextRound(members: Member[], rounds: Round[]) {
  const last = rounds.find((r) => !r.revote_of && r.host_member_id)
  const lastMonth = last ? MONTHS.findIndex((m) => last.title.startsWith(m)) : -1
  const title = MONTHS[((lastMonth >= 0 ? lastMonth : new Date().getMonth()) + 1) % 12]
  const idx = last ? members.findIndex((m) => m.id === last.host_member_id) : -1
  const host = members.length ? members[(idx + 1) % members.length] : null
  return { title, hostId: host?.id ?? null }
}

export type Meeting = {
  id: string
  starts_at: string
  host_name: string | null
  location: string | null
}

/** The next few book club meetings. */
export async function getUpcomingMeetings(limit = 4): Promise<Meeting[]> {
  const db = getSupabaseAdmin()
  const since = new Date(Date.now() - 6 * 3600 * 1000).toISOString()
  const res = await db
    .from('bc_meetings')
    .select('id, starts_at, host_name, location')
    .gte('starts_at', since)
    .order('starts_at')
    .limit(limit)
  // The meetings list is a nice-to-have: never break the page over it.
  return res.error ? [] : (res.data as Meeting[])
}

/** The upcoming meeting where this round's book gets discussed (matched by host). */
export function meetingForRound(round: Round, members: Member[], meetings: Meeting[]) {
  const host = members.find((m) => m.id === round.host_member_id)?.name?.toLowerCase()
  if (!host) return null
  // Only the meeting that follows this pick (within ~2 months), so older picks
  // by the same host don't borrow a future date.
  const picked = new Date(round.closed_at ?? round.created_at).getTime()
  const soon = (m: Meeting) => {
    const t = new Date(m.starts_at).getTime()
    return t >= picked - 86400000 && t - picked <= 75 * 86400000
  }
  return meetings.find((m) => m.host_name?.toLowerCase() === host && soon(m)) ?? null
}

export type Rating = { book_id: string; member_id: string; stars: number }

export async function getRatings(bookIds: string[]): Promise<Rating[]> {
  if (!bookIds.length) return []
  const db = getSupabaseAdmin()
  const { data, error } = await db.from('bc_ratings').select('book_id, member_id, stars').in('book_id', bookIds)
  return error ? [] : (data as Rating[]).map((r) => ({ ...r, stars: Number(r.stars) }))
}

/** Average stars per book, rounded to one decimal. */
export function averageRatings(ratings: Rating[]) {
  const by = new Map<string, number[]>()
  for (const r of ratings) by.set(r.book_id, [...(by.get(r.book_id) ?? []), r.stars])
  return new Map(
    Array.from(by.entries()).map(([id, s]) => [
      id,
      { avg: Math.round((s.reduce((a, b) => a + b, 0) / s.length) * 10) / 10, count: s.length },
    ])
  )
}
