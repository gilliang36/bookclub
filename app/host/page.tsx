import Link from 'next/link'
import Cover from '@/components/Cover'
import CozyChair from '@/components/CozyChair'
import SubmitButton from '@/components/SubmitButton'
import Results from '@/components/Results'
import { searchBooks, type BookHit } from '@/lib/books'
import { getBallots, getBooks, getCurrentRound, getMembers, getRounds, suggestNextRound } from '@/lib/data'
import { logout } from './login/actions'
import * as A from './actions'

export default async function HostPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q = '' } = await searchParams
  const [round, members, allRounds] = await Promise.all([getCurrentRound(), getMembers(), getRounds()])
  const next = suggestNextRound(members, allRounds)
  const hostName = members.find((m) => m.id === round?.host_member_id)?.name
  const books = round ? await getBooks(round.id) : []
  const ballots = round ? await getBallots(round.id) : []
  const hits: BookHit[] | null = round?.status === 'setup' && q.trim() ? await searchBooks(q) : null
  const votedIds = new Set(ballots.map((b) => b.member_id))

  return (
    <div className="space-y-8">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <CozyChair className="w-20 h-[72px] shrink-0" />
          <div>
            <h2 className="font-serif text-3xl font-semibold text-bark leading-none">The host corner</h2>
            <p className="text-sm text-wood mt-1">
              {hostName ? `Welcome in, ${hostName}. Blanket's on the chair.` : 'Welcome in. Blanket\'s on the chair.'}
            </p>
          </div>
        </div>
        <form action={logout}>
          <button className="text-sm text-wood hover:text-rust">Log out</button>
        </form>
      </div>

      {/* ---------- No round yet, or last one is done ---------- */}
      {(!round || round.status === 'closed') && (
        <>
          {round && (
            <section className="space-y-3">
              <h3 className="font-serif text-xl text-bark">Last round: {round.title}</h3>
              {round.result?.tied?.length && !round.winner_book_id ? (
                round.revote_of ? (
                  <div className="card p-5">
                    <p className="mb-3">
                      Still tied after the revote! Decide together, then tap the winner:
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {round.result.tied.map((id) => (
                        <form key={id} action={A.pickWinner}>
                          <input type="hidden" name="roundId" value={round.id} />
                          <input type="hidden" name="bookId" value={id} />
                          <SubmitButton className="btn-soft">
                            {books.find((b) => b.id === id)?.title ?? 'This one'}
                          </SubmitButton>
                        </form>
                      ))}
                    </div>
                  </div>
                ) : (
                  <form action={A.startRevote} className="card p-5 flex flex-wrap items-center gap-3 justify-between">
                    <input type="hidden" name="roundId" value={round.id} />
                    <p>It&apos;s a tie. Start a revote with just the tied books?</p>
                    <SubmitButton pendingText="Starting…">Start revote 🤝</SubmitButton>
                  </form>
                )
              ) : null}
              <Results round={round} books={books} members={members} ballots={ballots} />
              <form action={A.reopenRound} className="text-right">
                <input type="hidden" name="roundId" value={round.id} />
                <SubmitButton
                  className="text-sm text-wood underline-offset-2 hover:underline"
                  confirm="Reopen voting on this round? The results will be hidden again."
                >
                  Oops, reopen voting
                </SubmitButton>
              </form>
            </section>
          )}
          <section className="card p-5">
            <h3 className="font-serif text-xl text-bark mb-1">Start a new round</h3>
            <p className="text-sm text-wood mb-3">
              Next up in the rotation is filled in for you. Change it if you&apos;ve swapped.
            </p>
            <form action={A.createRound} className="flex flex-col sm:flex-row gap-2">
              <input name="title" className="field" defaultValue={next.title} required />
              <select name="hostId" defaultValue={next.hostId ?? ''} className="field sm:w-48">
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}&apos;s pick</option>
                ))}
              </select>
              <SubmitButton>Create</SubmitButton>
            </form>
          </section>
        </>
      )}

      {/* ---------- Setup: adding books ---------- */}
      {round?.status === 'setup' && (
        <section className="space-y-5">
          <div className="card p-5">
            <p className="text-xs uppercase tracking-[.25em] text-wood/70">Step 1 · add books</p>
            <form action={A.renameRound} className="flex gap-2 mt-1">
              <input type="hidden" name="roundId" value={round.id} />
              <input name="title" defaultValue={round.title} className="field font-serif text-xl" />
              <SubmitButton className="btn-soft btn-small">Rename</SubmitButton>
            </form>
            <form action={A.setRoundHost} className="flex gap-2 mt-2 items-center text-sm">
              <input type="hidden" name="roundId" value={round.id} />
              <span className="text-wood">Choosing the books:</span>
              <select name="hostId" defaultValue={round.host_member_id ?? ''} className="field !w-auto !py-1">
                <option value="">—</option>
                {members.map((m) => (
                  <option key={m.id} value={m.id}>{m.name}</option>
                ))}
              </select>
              <SubmitButton className="btn-soft btn-small">Save</SubmitButton>
            </form>

            <form method="get" className="flex flex-col sm:flex-row gap-2 mt-5">
              <input
                name="q"
                defaultValue={q}
                className="field"
                placeholder="Search a title, or title + author"
                autoFocus
              />
              <button className="btn-primary">Find book 🔎</button>
            </form>

            {hits && (
              <div className="mt-4">
                {hits.length === 0 ? (
                  <p className="text-sm text-wood">
                    Couldn&apos;t find that one. Try different words, or add it by hand below.
                  </p>
                ) : (
                  <ul className="divide-y divide-[#ead9bd]">
                    {hits.map((h) => (
                      <li key={h.sourceId} className="py-3 flex items-center gap-3">
                        <Cover url={h.coverUrl} title={h.title} className="w-12 h-[72px] shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-bark leading-tight">{h.title}</p>
                          <p className="text-sm text-wood">
                            {h.author ?? 'Unknown author'}
                            {h.year ? ` · ${h.year}` : ''}
                          </p>
                          <p className="text-xs text-ink/70 line-clamp-2 mt-0.5">
                            {h.synopsis ?? <em>No summary. You can add one after.</em>}
                          </p>
                        </div>
                        <form action={A.addFoundBook}>
                          <input type="hidden" name="roundId" value={round.id} />
                          <input type="hidden" name="sourceId" value={h.sourceId} />
                          <input type="hidden" name="title" value={h.title} />
                          <input type="hidden" name="author" value={h.author ?? ''} />
                          <input type="hidden" name="year" value={h.year ?? ''} />
                          <input type="hidden" name="coverUrl" value={h.coverUrl ?? ''} />
                          <input type="hidden" name="synopsis" value={h.synopsis ?? ''} />
                          <SubmitButton className="btn-soft btn-small" pendingText="Adding…">
                            + Add
                          </SubmitButton>
                        </form>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}

            <details className="mt-4 text-sm">
              <summary className="cursor-pointer text-wood">Add a book by hand instead</summary>
              <form action={A.addManualBook} className="grid gap-2 mt-3">
                <input type="hidden" name="roundId" value={round.id} />
                <input name="title" className="field" placeholder="Title" required />
                <input name="author" className="field" placeholder="Author" />
                <input name="coverUrl" className="field" placeholder="Cover image link (optional)" />
                <textarea name="synopsis" className="field" rows={4} placeholder="Summary (optional)" />
                <div><SubmitButton className="btn-soft">Add book</SubmitButton></div>
              </form>
            </details>
          </div>

          <div>
            <h3 className="font-serif text-xl text-bark mb-3">
              Books in this round ({books.length})
            </h3>
            {books.length === 0 ? (
              <p className="text-wood text-sm">None yet. Search above to add some.</p>
            ) : (
              <ul className="space-y-3">
                {books.map((b) => (
                  <li key={b.id} className="card p-4">
                    <div className="flex gap-4">
                      <Cover url={b.cover_url} title={b.title} className="w-16 h-24 shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="font-serif text-lg text-bark leading-tight">{b.title}</p>
                        <p className="text-sm text-wood">{b.author}</p>
                        <p className="text-xs mt-1 line-clamp-2 text-ink/80">
                          {b.synopsis ?? <em>No summary found. Add one with Edit.</em>}
                        </p>
                      </div>
                      <form action={A.removeBook}>
                        <input type="hidden" name="roundId" value={round.id} />
                        <input type="hidden" name="bookId" value={b.id} />
                        <SubmitButton className="text-sm text-rust hover:underline" pendingText="…">
                          Remove
                        </SubmitButton>
                      </form>
                    </div>
                    <details className="mt-2 text-sm">
                      <summary className="cursor-pointer text-wood">Edit</summary>
                      <form action={A.updateBook} className="grid gap-2 mt-2">
                        <input type="hidden" name="bookId" value={b.id} />
                        <input name="title" defaultValue={b.title} className="field" />
                        <input name="author" defaultValue={b.author ?? ''} className="field" placeholder="Author" />
                        <input name="coverUrl" defaultValue={b.cover_url ?? ''} className="field" placeholder="Cover image link" />
                        <textarea name="synopsis" defaultValue={b.synopsis ?? ''} rows={5} className="field" />
                        <div><SubmitButton className="btn-soft btn-small">Save</SubmitButton></div>
                      </form>
                    </details>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="card p-5 flex flex-wrap gap-3 items-center justify-between">
            <div>
              <p className="text-xs uppercase tracking-[.25em] text-wood/70">Step 2</p>
              <p className="text-bark">Happy with the list? Open voting for everyone.</p>
            </div>
            <div className="flex gap-2">
              <form action={A.deleteRound}>
                <input type="hidden" name="roundId" value={round.id} />
                <SubmitButton className="btn-soft" confirm="Delete this round and its books?">
                  Delete round
                </SubmitButton>
              </form>
              <form action={A.openVoting}>
                <input type="hidden" name="roundId" value={round.id} />
                <SubmitButton>
                  {books.length < 2 ? 'Add 2+ books first' : 'Open voting 🗳️'}
                </SubmitButton>
              </form>
            </div>
          </div>
        </section>
      )}

      {/* ---------- Voting is open ---------- */}
      {round?.status === 'open' && (
        <section className="card p-5 space-y-4">
          <div>
            <p className="text-xs uppercase tracking-[.25em] text-wood/70">Voting is open</p>
            <h3 className="font-serif text-2xl text-bark">
              {round.title}
              {hostName && <span className="text-wood text-lg"> · {hostName}&apos;s pick</span>}
            </h3>
            <p className="text-sm text-wood mt-1">
              Send everyone the site link. Results show once all {members.length} have voted.
            </p>
          </div>
          <ul className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {members.map((m) => (
              <li
                key={m.id}
                className={`rounded-xl px-3 py-2 text-center ${
                  votedIds.has(m.id) ? 'bg-sage/20 text-bark' : 'bg-cream text-wood'
                }`}
              >
                {m.name} {votedIds.has(m.id) ? '✓' : '…'}
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Link href={`/`} className="btn-soft">See the voting page</Link>
            <form action={A.closeNow}>
              <input type="hidden" name="roundId" value={round.id} />
              <SubmitButton confirm="Close voting now and count what's in?" pendingText="Counting…">
                Close &amp; count now
              </SubmitButton>
            </form>
            <form action={A.backToSetup}>
              <input type="hidden" name="roundId" value={round.id} />
              <SubmitButton className="btn-soft" confirm="Pause voting to change the book list? Votes so far are kept.">
                Change books
              </SubmitButton>
            </form>
          </div>
        </section>
      )}

      {/* ---------- People ---------- */}
      <section id="people" className="card p-5">
        <h3 className="font-serif text-xl text-bark">Members &amp; hosting order</h3>
        <p className="text-sm text-wood mb-3">Each month the next person down picks the books.</p>
        <ul className="space-y-2">
          {members.map((m, i) => (
            <li key={m.id} className="flex gap-2 items-center">
              <span className="w-5 text-wood/70 text-sm">{i + 1}.</span>
              <form action={A.moveMemberUp}>
                <input type="hidden" name="memberId" value={m.id} />
                <button disabled={i === 0} className="text-wood disabled:opacity-20" title="Move up" aria-label={`Move ${m.name} up`}>↑</button>
              </form>
              <form action={A.renameMember} className="flex gap-2 flex-1">
                <input type="hidden" name="memberId" value={m.id} />
                <input name="name" defaultValue={m.name} className="field" />
                <SubmitButton className="btn-soft btn-small">Save</SubmitButton>
              </form>
              <form action={A.removeMember}>
                <input type="hidden" name="memberId" value={m.id} />
                <SubmitButton className="text-sm text-rust hover:underline" confirm={`Remove ${m.name}?`}>
                  Remove
                </SubmitButton>
              </form>
            </li>
          ))}
        </ul>
        <form action={A.addMember} className="flex gap-2 mt-3">
          <input name="name" className="field" placeholder="Add a member" required />
          <SubmitButton className="btn-soft">Add</SubmitButton>
        </form>
      </section>

      <p className="text-center text-sm">
        <Link href="/history" className="text-wood hover:text-rust">All past picks →</Link>
      </p>
    </div>
  )
}
