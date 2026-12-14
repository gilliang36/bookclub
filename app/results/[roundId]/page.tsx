import Link from 'next/link'
import { notFound } from 'next/navigation'
import Results from '@/components/Results'
import { fillMissingCovers } from '@/lib/fillCovers'
import { getBallots, getBooks, getMembers, getRound, getUpcomingMeetings, meetingForRound } from '@/lib/data'

export default async function RoundResults({
  params,
}: {
  params: Promise<{ roundId: string }>
}) {
  const { roundId } = await params
  const round = await getRound(roundId)
  if (!round || round.status !== 'closed') notFound()
  const [books, ballots, members, meetings] = await Promise.all([
    getBooks(round.id).then(fillMissingCovers),
    getBallots(round.id),
    getMembers(),
    getUpcomingMeetings(),
  ])
  return (
    <div className="space-y-4">
      <Link href="/history" className="text-sm text-wood hover:text-rust">← past picks</Link>
      <h2 className="font-serif text-2xl text-bark">
        {round.title}
        {members.find((m) => m.id === round.host_member_id) && (
          <span className="text-wood text-lg">
            {' '}· {members.find((m) => m.id === round.host_member_id)!.name}&apos;s pick
          </span>
        )}
      </h2>
      <Results
        round={round}
        books={books}
        members={members}
        ballots={ballots}
        meeting={meetingForRound(round, members, meetings)}
      />
    </div>
  )
}
