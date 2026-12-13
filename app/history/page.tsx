import Link from 'next/link'
import Cover from '@/components/Cover'
import { getBooksByIds, getMembers, getRounds } from '@/lib/data'

export default async function History() {
  // Only rounds that picked a book; tied rounds that went to a revote are left out.
  const rounds = (await getRounds()).filter((r) => r.status === 'closed' && r.winner_book_id)
  const winners = await getBooksByIds(
    rounds.map((r) => r.winner_book_id).filter(Boolean) as string[]
  )
  const byId = new Map(winners.map((b) => [b.id, b]))
  const nameOf = new Map((await getMembers()).map((m) => [m.id, m.name]))

  return (
    <div>
      <h2 className="font-serif text-3xl font-semibold text-bark mb-5">Past picks 📚</h2>
      {rounds.length === 0 ? (
        <p className="text-wood">Nothing on the shelf yet.</p>
      ) : (
        <ul className="grid grid-cols-2 sm:grid-cols-4 gap-5">
          {rounds.map((r) => {
            const b = r.winner_book_id ? byId.get(r.winner_book_id) : null
            return (
              <li key={r.id}>
                <Link href={`/results/${r.id}`} className="block group">
                  {b ? (
                    <Cover url={b.cover_url} title={b.title} className="w-full aspect-[2/3] group-hover:-rotate-2 transition" />
                  ) : (
                    <div className="w-full aspect-[2/3] rounded-md border-2 border-dashed border-[#d3bb94] flex items-center justify-center text-3xl">🤝</div>
                  )}
                  <p className="font-serif text-bark mt-2 leading-tight">{b?.title ?? 'Tie, revoted'}</p>
                  <p className="text-xs text-wood">
                    {r.host_member_id && nameOf.get(r.host_member_id)
                      ? `${nameOf.get(r.host_member_id)}'s pick · `
                      : ''}
                    {r.title}
                  </p>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
