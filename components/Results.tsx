import Cover from './Cover'
import Synopsis from './Synopsis'
import GoodreadsLink from './GoodreadsLink'
import type { Book, Member, Round, Ballot } from '@/lib/data'

const ORD = ['1st', '2nd', '3rd']

export default function Results({
  round,
  books,
  members,
  ballots,
  showBallots = false,
}: {
  round: Round
  books: Book[]
  members: Member[]
  ballots: Ballot[]
  showBallots?: boolean
}) {
  const byId = new Map(books.map((b) => [b.id, b]))
  const result = round.result
  const winner = round.winner_book_id ? byId.get(round.winner_book_id) : null
  const tied = (result?.tied ?? []).map((id) => byId.get(id)).filter(Boolean) as Book[]

  return (
    <div className="space-y-6">
      {winner ? (
        <section className="card p-5 sm:p-6 text-center relative overflow-hidden">
          <p className="text-xs uppercase tracking-[.25em] text-wood/70">Our next read is</p>
          <div className="flex flex-col sm:flex-row items-center gap-5 mt-4 text-left">
            <Cover url={winner.cover_url} title={winner.title} className="w-36 h-52 shrink-0 rotate-[-2deg]" />
            <div>
              <h2 className="font-serif text-3xl font-semibold text-bark">{winner.title}</h2>
              {winner.author && <p className="text-wood mb-3">by {winner.author}</p>}
              <Synopsis text={winner.synopsis} />
              <div className="mt-2"><GoodreadsLink title={winner.title} author={winner.author} /></div>
            </div>
          </div>
          <p className="mt-5 text-2xl" aria-hidden>📚 ☕ 🍂</p>
        </section>
      ) : tied.length ? (
        <section className="card p-6 text-center">
          <p className="text-3xl mb-2" aria-hidden>🤝</p>
          <h2 className="font-serif text-2xl font-semibold text-bark">It&apos;s a tie!</h2>
          <p className="mt-2">
            {tied.map((b) => b.title).join(' & ')} finished neck and neck.
          </p>
          <p className="text-sm text-wood mt-1">A revote with just these books is coming up.</p>
        </section>
      ) : (
        <section className="card p-6 text-center">
          <h2 className="font-serif text-2xl text-bark">No votes were cast this round.</h2>
        </section>
      )}

      {result && result.rounds.length > 0 && (
        <section className="card p-5">
          <h3 className="font-serif text-xl text-bark mb-1">How the count went</h3>
          <p className="text-xs text-wood/80 mb-4">
            Each round, everyone&apos;s vote goes to their top book still standing. Last place
            is set aside until one book has more than half.
          </p>
          <ol className="space-y-5">
            {result.rounds.map((r, i) => {
              const total = Object.values(r.counts).reduce((a, b) => a + b, 0) || 1
              const rows = Object.entries(r.counts).sort((a, b) => b[1] - a[1])
              return (
                <li key={i}>
                  <p className="text-sm font-semibold text-wood mb-2">Round {i + 1}</p>
                  <ul className="space-y-1.5">
                    {rows.map(([id, n]) => {
                      const out = r.eliminated.includes(id)
                      return (
                        <li key={id} className="flex items-center gap-3 text-sm">
                          <span className={`w-40 sm:w-56 truncate ${out ? 'line-through text-wood/50' : ''}`}>
                            {byId.get(id)?.title ?? 'Removed book'}
                          </span>
                          <span className="flex-1 h-3 rounded-full bg-cream overflow-hidden">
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
        </section>
      )}

      {showBallots && ballots.length > 0 && (
        <section className="card p-5">
          <h3 className="font-serif text-xl text-bark mb-3">Everyone&apos;s picks</h3>
          <ul className="grid sm:grid-cols-2 gap-3">
            {members
              .filter((m) => ballots.some((b) => b.member_id === m.id))
              .map((m) => {
                const ballot = ballots.find((b) => b.member_id === m.id)!
                return (
                  <li key={m.id} className="rounded-xl bg-cream/70 p-3">
                    <p className="font-semibold text-bark">{m.name}</p>
                    <ol className="text-sm mt-1 space-y-0.5">
                      {ballot.ranking.map((id, i) => (
                        <li key={id}>
                          <span className="text-wood/70 mr-1">{ORD[i]}</span>
                          {byId.get(id)?.title ?? '—'}
                        </li>
                      ))}
                    </ol>
                  </li>
                )
              })}
          </ul>
        </section>
      )}
    </div>
  )
}
