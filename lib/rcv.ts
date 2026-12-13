/**
 * Ranked-choice (instant runoff) counting. Pure, no I/O.
 *
 * Each round, every ballot counts for its highest-ranked book still in the
 * running. A book with more than half of those votes wins. Otherwise the
 * last-place book is set aside and its voters move to their next pick.
 *
 * With only four voters, level counts are common, so any tie (for last
 * place, or between the final books) is settled by these tie-breakers, in
 * order:
 *   1. Total points: 3 for a 1st choice, 2 for a 2nd, 1 for a 3rd.
 *   2. Head-to-head: how many people ranked it above the other tied books.
 *   3. Most 1st-choice votes at the start.
 *   4. Most people who ranked it at all.
 * Only if books are identical on every one of these is it a true tie that
 * needs a revote.
 */

export type RcvRound = {
  counts: Record<string, number>
  exhausted: number
  eliminated: string[]
}

export type RcvResult = {
  winner: string | null
  tied: string[]
  rounds: RcvRound[]
  points: Record<string, number>
  /** Set when the winner came from a tie-breaker, in plain words. */
  tiebreak?: string | null
}

const REASONS = [
  'more total points (3 for each 1st choice, 2 for a 2nd, 1 for a 3rd)',
  'more people ranked it above the other',
  'more 1st-choice votes',
  'more people ranked it at all',
]

export function countRankedChoice(bookIds: string[], ballots: string[][]): RcvResult {
  const valid = new Set(bookIds)
  const clean = ballots.map((b) => b.filter((id) => valid.has(id)))

  const points: Record<string, number> = {}
  const firsts: Record<string, number> = {}
  const mentions: Record<string, number> = {}
  for (const id of bookIds) points[id] = firsts[id] = mentions[id] = 0
  for (const b of clean) {
    b.slice(0, 3).forEach((id, i) => {
      points[id] += 3 - i
      mentions[id]++
    })
    if (b[0]) firsts[b[0]]++
  }

  /** Head-to-head wins of `id` against the other books in `group`. */
  const h2h = (id: string, group: string[]) => {
    let wins = 0
    for (const b of clean) {
      const r = (x: string) => (b.indexOf(x) < 0 ? 99 : b.indexOf(x))
      for (const other of group) if (other !== id && r(id) < r(other)) wins++
    }
    return wins
  }

  /**
   * Narrow `group` to the books that come out lowest (or highest) on the
   * tie-breakers. Returns the survivors and which tie-breaker decided it.
   */
  function breakTie(group: string[], want: 'low' | 'high') {
    const scores: ((id: string) => number)[] = [
      (id) => points[id],
      (id) => h2h(id, group),
      (id) => firsts[id],
      (id) => mentions[id],
    ]
    let left = group
    for (let i = 0; i < scores.length && left.length > 1; i++) {
      const vals = left.map(scores[i])
      const target = want === 'low' ? Math.min(...vals) : Math.max(...vals)
      const next = left.filter((_, j) => vals[j] === target)
      if (next.length < left.length) {
        left = next
        if (left.length === 1) return { left, reason: REASONS[i] }
      }
    }
    return { left, reason: null as string | null }
  }

  const rounds: RcvRound[] = []
  let remaining = [...bookIds]

  if (clean.every((b) => b.length === 0)) {
    return { winner: null, tied: remaining, rounds, points }
  }

  while (true) {
    const counts: Record<string, number> = {}
    for (const id of remaining) counts[id] = 0
    let exhausted = 0
    for (const b of clean) {
      const top = b.find((id) => counts[id] !== undefined)
      if (top) counts[top]++
      else exhausted++
    }
    const active = clean.length - exhausted
    const round: RcvRound = { counts, exhausted, eliminated: [] }
    rounds.push(round)

    const leader = remaining.find((id) => counts[id] > active / 2)
    if (leader) return { winner: leader, tied: [], rounds, points }
    if (remaining.length === 1) return { winner: remaining[0], tied: [], rounds, points }

    // Final two, dead even: settle it with the tie-breakers.
    if (remaining.length === 2 && counts[remaining[0]] === counts[remaining[1]]) {
      const { left, reason } = breakTie(remaining, 'high')
      if (left.length === 1) {
        return { winner: left[0], tied: [], rounds, points, tiebreak: reason }
      }
      return { winner: null, tied: remaining, rounds, points }
    }

    const low = Math.min(...remaining.map((id) => counts[id]))
    let out = remaining.filter((id) => counts[id] === low)
    // Books nobody put first can all go together; otherwise only the weakest.
    if (low > 0 && out.length > 1) out = breakTie(out, 'low').left
    if (out.length === remaining.length) {
      // Everyone level on every measure: only then is it a true tie.
      return { winner: null, tied: remaining, rounds, points }
    }
    round.eliminated = out
    remaining = remaining.filter((id) => !out.includes(id))
  }
}
