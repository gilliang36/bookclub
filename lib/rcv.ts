/**
 * Ranked-choice (instant runoff) counting. Pure, no I/O.
 *
 * Each round, every ballot counts for its highest-ranked book still in the
 * running. A book with more than half of those votes wins. Otherwise the
 * last-place book is knocked out and its voters move to their next pick.
 *
 * Ties for last place: the book with fewer overall points (3 for a 1st, 2
 * for a 2nd, 1 for a 3rd) goes. If they're still level, they all go. If that
 * would knock out every remaining book -- or two books finish dead even --
 * it's a true tie and the club revotes on just the tied books.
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
}

export function countRankedChoice(
  bookIds: string[],
  ballots: string[][]
): RcvResult {
  const valid = new Set(bookIds)
  const clean = ballots.map((b) => b.filter((id) => valid.has(id)))

  const points: Record<string, number> = {}
  for (const id of bookIds) points[id] = 0
  for (const b of clean) {
    b.slice(0, 3).forEach((id, i) => (points[id] += 3 - i))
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
    if (remaining.length === 1) {
      return { winner: remaining[0], tied: [], rounds, points }
    }
    if (remaining.length === 2 && counts[remaining[0]] === counts[remaining[1]]) {
      return { winner: null, tied: remaining, rounds, points }
    }

    const low = Math.min(...remaining.map((id) => counts[id]))
    let out = remaining.filter((id) => counts[id] === low)
    if (low > 0 && out.length > 1) {
      const lowPts = Math.min(...out.map((id) => points[id]))
      out = out.filter((id) => points[id] === lowPts)
    }
    if (out.length === remaining.length) {
      return { winner: null, tied: remaining, rounds, points }
    }
    round.eliminated = out
    remaining = remaining.filter((id) => !out.includes(id))
  }
}
