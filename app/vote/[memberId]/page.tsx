import Link from 'next/link'
import { notFound } from 'next/navigation'
import Ballot from './Ballot'
import { getBallots, getBooks, getCurrentRound, getMembers, picksNeeded } from '@/lib/data'

export default async function VotePage({
  params,
}: {
  params: Promise<{ memberId: string }>
}) {
  const { memberId } = await params
  const [round, members] = await Promise.all([getCurrentRound(), getMembers()])
  const member = members.find((m) => m.id === memberId)
  if (!member) notFound()

  if (!round || round.status !== 'open') {
    return (
      <div className="card p-8 text-center">
        <h2 className="font-serif text-2xl text-bark">Voting isn&apos;t open right now.</h2>
        <Link href="/" className="btn-soft mt-5">Back home</Link>
      </div>
    )
  }

  const [books, ballots] = await Promise.all([getBooks(round.id), getBallots(round.id)])
  const mine = ballots.find((b) => b.member_id === member.id)

  return (
    <div>
      <Link href="/" className="text-sm text-wood hover:text-rust">← not {member.name}?</Link>
      <h2 className="font-serif text-3xl font-semibold text-bark mt-2">
        Hi {member.name}! <span aria-hidden>📖</span>
      </h2>
      <p className="text-wood mt-1 mb-6">
        Tap books in order: your favorite first. Tap again to un-pick.
      </p>
      <Ballot
        roundId={round.id}
        memberId={member.id}
        books={books}
        needed={picksNeeded(books.length)}
        initial={mine?.ranking.filter((id) => books.some((b) => b.id === id)) ?? []}
      />
    </div>
  )
}
