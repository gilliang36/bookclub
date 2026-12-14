import Link from 'next/link'
import Cover from '@/components/Cover'
import { averageRatings, getBooksByIds, getMembers, getRatings, getRounds, type Round } from '@/lib/data'
import { Stars } from '@/components/RateBook'
import { fillMissingCovers } from '@/lib/fillCovers'

// The club year a pick belongs to: set by hand for older picks, otherwise the
// year it was chosen (in Denver time).
function yearOf(r: Round): number {
  if (r.club_year) return r.club_year
  const d = new Date(r.closed_at ?? r.created_at)
  return Number(d.toLocaleString('en-US', { year: 'numeric', timeZone: 'America/Denver' }))
}

export default async function History() {
  // Only rounds that picked a book; tied rounds that went to a revote are left out.
  const rounds = (await getRounds()).filter((r) => r.status === 'closed' && r.winner_book_id)
  const winners = await fillMissingCovers(
    await getBooksByIds(rounds.map((r) => r.winner_book_id).filter(Boolean) as string[])
  )
  const byId = new Map(winners.map((b) => [b.id, b]))
  const avgOf = averageRatings(await getRatings(winners.map((b) => b.id)))
  const nameOf = new Map((await getMembers()).map((m) => [m.id, m.name]))

  // Newest year first; within a year, in the order we read them.
  const years = new Map<number, Round[]>()
  for (const r of rounds) years.set(yearOf(r), [...(years.get(yearOf(r)) ?? []), r])
  const shelves = Array.from(years.entries())
    .sort((a, b) => b[0] - a[0])
    .map(([year, rs]) => [year, rs.sort((a, b) => a.created_at.localeCompare(b.created_at))] as const)

  return (
    <div>
      <h2 className="font-serif text-3xl font-semibold text-bark mb-5">Past picks 📚</h2>
      {rounds.length === 0 ? (
        <p className="text-wood">Nothing on the shelf yet.</p>
      ) : (
        <div className="space-y-8">
          {shelves.map(([year, rs], i) => {
            const grid = (
              <ul className="grid grid-cols-2 sm:grid-cols-4 gap-5">
                {rs.map((r) => {
                  const b = r.winner_book_id ? byId.get(r.winner_book_id) : null
                  const host = r.host_member_id ? nameOf.get(r.host_member_id) : null
                  const label = [host ? `${host}'s pick` : null, r.title !== String(year) ? r.title : null]
                    .filter(Boolean)
                    .join(' · ')
                  return (
                    <li key={r.id}>
                      <Link href={`/results/${r.id}`} className="block group">
                        <Cover url={b?.cover_url ?? null} title={b?.title ?? ''} className="w-full aspect-[2/3] group-hover:-rotate-2 transition" />
                        <p className="font-serif text-bark mt-2 leading-tight">{b?.title}</p>
                        <p className="text-xs text-wood">{label}</p>
                        {b && avgOf.get(b.id) && (
                          <p className="text-xs text-wood mt-0.5 flex items-center gap-1">
                            <Stars value={avgOf.get(b.id)!.avg} /> {avgOf.get(b.id)!.avg.toFixed(1)}
                          </p>
                        )}
                      </Link>
                    </li>
                  )
                })}
              </ul>
            )
            const heading = 'font-serif text-2xl text-bark mb-3 border-b-2 border-[#d3bb94]/60 pb-1'
            // The newest year stays open; older years fold away behind a little arrow.
            return i === 0 ? (
              <section key={year}>
                <h3 className={heading}>{year}</h3>
                {grid}
              </section>
            ) : (
              <details key={year} className="group/year">
                <summary className={`${heading} cursor-pointer list-none flex items-center gap-2 [&::-webkit-details-marker]:hidden`}>
                  <span className="text-base text-wood transition-transform group-open/year:rotate-90">▶</span>
                  {year}
                  <span className="text-sm text-wood/70 font-sans">({rs.length} books)</span>
                </summary>
                {grid}
              </details>
            )
          })}
        </div>
      )}
    </div>
  )
}
