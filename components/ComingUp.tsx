import { meetingForRound, type Book, type Meeting, type Member, type Round } from '@/lib/data'

const TZ = 'America/Denver'

/** Little calendar cards for the next few meetings. */
export default function ComingUp({
  meetings,
  rounds,
  members,
  winners,
}: {
  meetings: Meeting[]
  rounds: Round[]
  members: Member[]
  winners: Book[]
}) {
  if (!meetings.length) return null
  const bookOf = new Map(winners.map((b) => [b.id, b]))

  // A meeting's book is the pick voted on just before it (same rule as the
  // winner card), so older picks by the same host never show up here.
  function bookFor(m: Meeting) {
    const r = rounds.find(
      (x) => x.winner_book_id && meetingForRound(x, members, meetings)?.id === m.id
    )
    return r ? bookOf.get(r.winner_book_id!) ?? null : null
  }

  return (
    <section>
      <h2 className="font-serif text-2xl text-bark mb-3">Coming up 🗓️</h2>
      <ul className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {meetings.map((m, i) => {
          const d = new Date(m.starts_at)
          const month = d.toLocaleString('en-US', { month: 'short', timeZone: TZ })
          const day = d.toLocaleString('en-US', { day: 'numeric', timeZone: TZ })
          const when = d.toLocaleString('en-US', {
            weekday: 'short',
            hour: 'numeric',
            minute: '2-digit',
            timeZone: TZ,
          })
          const book = bookFor(m)
          return (
            <li
              key={m.id}
              className={`card overflow-hidden text-center ${i === 0 ? 'ring-2 ring-honey/70' : ''}`}
            >
              <div className="bg-rust text-paper text-xs font-bold uppercase tracking-widest py-1">
                {month}
              </div>
              <div className="px-2 py-3">
                <p className="font-serif text-4xl text-bark leading-none">{day}</p>
                <p className="text-xs text-wood mt-1">{when.replace(':00', '')}</p>
                {m.host_name && (
                  <p className="text-sm font-semibold text-bark mt-2">{m.host_name}&apos;s pick</p>
                )}
                <p className="text-xs text-ink/70 mt-0.5 line-clamp-2">
                  {book ? `📖 ${book.title}` : 'Book to be chosen'}
                </p>
                {i === 0 && (
                  <p className="text-[10px] uppercase tracking-widest text-rust font-bold mt-2">Next up</p>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
