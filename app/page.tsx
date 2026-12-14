import Link from 'next/link'
import BookList from '@/components/BookList'
import Results from '@/components/Results'
import ComingUp from '@/components/ComingUp'
import {
  getBallots,
  getBooks,
  getBooksByIds,
  getCurrentRound,
  getMembers,
  getRounds,
  getUpcomingMeetings,
  meetingForRound,
} from '@/lib/data'

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<{ voted?: string }>
}) {
  const { voted } = await searchParams
  const [round, members] = await Promise.all([getCurrentRound(), getMembers()])
  const hostName = members.find((m) => m.id === round?.host_member_id)?.name
  const [meetings, rounds] = await Promise.all([getUpcomingMeetings(), getRounds()])
  const winners = await getBooksByIds(
    rounds.map((r) => r.winner_book_id).filter(Boolean) as string[]
  )
  const comingUp = (
    <ComingUp meetings={meetings} rounds={rounds} members={members} winners={winners} />
  )

  if (!round || round.status === 'setup') {
    return (
      <div className="space-y-8">
      <div className="card p-8 text-center">
        <p className="text-4xl mb-3" aria-hidden>🫖</p>
        <h2 className="font-serif text-2xl text-bark">The kettle&apos;s on…</h2>
        <p className="mt-2 text-wood">
          {hostName && round
            ? `${hostName} is choosing the books for ${round.title}.`
            : 'The next host is gathering books.'}{' '}
          Check back soon!
        </p>
        <Link href="/history" className="btn-soft mt-5">See past picks</Link>
      </div>
      {comingUp}
      </div>
    )
  }

  const [books, ballots] = await Promise.all([getBooks(round.id), getBallots(round.id)])
  const votedIds = new Set(ballots.map((b) => b.member_id))
  const votedCount = members.filter((m) => votedIds.has(m.id)).length

  if (round.status === 'closed') {
    return (
      <div className="space-y-4">
        <h2 className="font-serif text-2xl text-bark">
          {round.title}
          {hostName && <span className="text-wood text-lg"> · {hostName}&apos;s pick</span>}
        </h2>
        <Results
          current
          round={round}
          books={books}
          members={members}
          ballots={ballots}
          meeting={meetingForRound(round, members, meetings)}
        />
        <div className="pt-4">{comingUp}</div>
      </div>
    )
  }

  return (
    <div className="space-y-8">
      {voted && (
        <div className="rounded-2xl bg-sage/20 border border-sage/40 px-4 py-3 text-bark">
          🌿 Thanks{voted ? `, ${voted}` : ''}! Your vote is tucked in. You can change it any
          time until everyone&apos;s voted.
        </div>
      )}

      <section className="card p-5 sm:p-6">
        <p className="text-xs uppercase tracking-[.25em] text-wood/70">
          Now voting{hostName ? ` · ${hostName}'s pick` : ''}
        </p>
        <h2 className="font-serif text-3xl font-semibold text-bark">{round.title}</h2>
        {round.revote_of && (
          <p className="text-sm text-rust mt-1">Tiebreaker revote 🤝</p>
        )}
        <p className="mt-2 text-wood">
          Tap your name, then rank your top {Math.min(3, books.length)}.
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-5">
          {members.map((m) => {
            const done = votedIds.has(m.id)
            return (
              <Link
                key={m.id}
                href={`/vote/${m.id}`}
                className={`rounded-xl border-2 border-dashed px-3 py-4 text-center transition hover:-translate-y-0.5 hover:shadow-card ${
                  done ? 'border-sage bg-sage/10' : 'border-[#dcc7a3] bg-white/60'
                }`}
              >
                <span className="block font-serif text-lg text-bark">{m.name}</span>
                <span className={`text-xs font-semibold ${done ? 'text-sage' : 'text-rust'}`}>
                  {done ? '✓ voted · change' : 'vote →'}
                </span>
              </Link>
            )
          })}
        </div>
        <p className="text-sm text-wood/80 mt-4">
          {votedCount} of {members.length} votes in. Results appear when everyone has voted.
        </p>
      </section>

      {comingUp}

      <section>
        <h2 className="font-serif text-2xl text-bark mb-3">This round&apos;s books</h2>
        <BookList books={books} />
      </section>
    </div>
  )
}
