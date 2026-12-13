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
