import Cover from './Cover'
import Synopsis from './Synopsis'
import GoodreadsLink from './GoodreadsLink'
import type { Book, Meeting, Member, Round, Ballot } from '@/lib/data'

export default function Results({
  round,
  books,
  members,
  ballots,
  meeting = null,
  current = false,
}: {
  current?: boolean
  meeting?: Meeting | null
  round: Round
  books: Book[]
  members: Member[]
  ballots: Ballot[]
}) {
  const byId = new Map(books.map((b) => [b.id, b]))
  const result = round.result
  const winner = round.winner_book_id ? byId.get(round.winner_book_id) : null
  const tied = (result?.tied ?? []).map((id) => byId.get(id)).filter(Boolean) as Book[]

  return (
    <div className="space-y-6">
      {winner ? (
        <section className="card p-5 sm:p-6 text-center relative overflow-hidden">
          <p className="text-xs uppercase tracking-[.25em] text-wood/70">
            {meeting || current ? 'Our next read is' : 'We read'}
          </p>
          <div className="flex flex-col sm:flex-row items-center gap-5 mt-4 text-left">
            <Cover url={winner.cover_url} title={winner.title} className="w-36 h-52 shrink-0 rotate-[-2deg]" />
            <div>
              <h2 className="font-serif text-3xl font-semibold text-bark">{winner.title}</h2>
              {winner.author && <p className="text-wood">by {winner.author}</p>}
              {meeting && (
                <p className="inline-flex items-center gap-2 mt-2 mb-1 rounded-full bg-honey/25 text-bark px-3 py-1 text-sm font-semibold">
                  📅 Book club:{' '}
                  {new Date(meeting.starts_at).toLocaleString('en-US', {
                    weekday: 'long',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                    timeZone: 'America/Denver',
                  }).replace(':00', '')}
                </p>
              )}
              <div className="mb-3" />
              <Synopsis text={winner.synopsis} />
              <div className="mt-2"><GoodreadsLink bookId={winner.id} /></div>
            </div>
          </div>
          {result?.tiebreak && (
            <p className="mt-4 text-sm text-wood">
              🤝 It was neck and neck at the end. This one won the tie-breaker: {result.tiebreak}.
            </p>
          )}
          <p className="mt-5 text-2xl" aria-hidden>📚 ☕ 🍂</p>
        </section>
      ) : tied.length ? (
        <section className="card p-6 text-center">
          <p className="text-3xl mb-2" aria-hidden>🤝</p>
          <h2 className="font-serif text-2xl font-semibold text-bark">It&apos;s a tie!</h2>
          <p className="mt-2">
            {tied.map((b) => b.title).join(' & ')} finished neck and neck.
          </p>
          <p className="text-sm text-wood mt-1">{round.revote_of ? 'Still even after the revote! Talk it over; the host will record the winner.' : 'A quick revote with just these books is open now. Head to the Vote page!'}</p>
        </section>
      ) : (
        <section className="card p-6 text-center">
          <h2 className="font-serif text-2xl text-bark">No votes were cast this round.</h2>
        </section>
      )}

      {result && result.rounds.length > 0 && (
        <details className="text-center">
          <summary className="text-xs text-wood/80 cursor-pointer hover:text-rust list-none">How the vote went ▾</summary>
          <div className="card p-4 mt-2 text-left max-w-md mx-auto">
          <p className="text-wood/80 mb-3 text-xs">
            Each round, everyone&apos;s vote goes to their top book still standing. Last place
            is set aside until one book has more than half.
          </p>
          <ol className="space-y-3 text-xs">
            {result.rounds.map((r, i) => {
              const total = Object.values(r.counts).reduce((a, b) => a + b, 0) || 1
              const rows = Object.entries(r.counts).sort((a, b) => b[1] - a[1])
              return (
                <li key={i}>
                  <p className="font-semibold text-wood mb-1">Round {i + 1}</p>
                  <ul className="space-y-1.5">
                    {rows.map(([id, n]) => {
                      const out = r.eliminated.includes(id)
                      return (
                        <li key={id} className="flex items-center gap-2">
                          <span className={`w-28 sm:w-40 truncate ${out ? 'line-through text-wood/50' : ''}`}>
                            {byId.get(id)?.title ?? 'Removed book'}
                          </span>
                          <span className="flex-1 h-2 rounded-full bg-cream overflow-hidden">
                            <span
                              className={`block h-full rounded-full ${
                                id === round.winner_book_id && i === result.rounds.length - 1
                                  ? 'bg-rust'
                                  : out
                                  ? 'bg-wood/30'
                                  : 'bg-sage'
                              }`}
                              style={{ width: `${(n / total) * 100}%` }}
                            />
                          </span>
                          <span className="w-6 text-right tabular-nums">{n}</span>
                        </li>
                      )
                    })}
                  </ul>
                </li>
              )
            })}
          </ol>
          </div>
        </details>
      )}

    </div>
  )
}
