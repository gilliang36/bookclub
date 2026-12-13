'use client'

import { useState, useTransition } from 'react'
import Cover from '@/components/Cover'
import Synopsis from '@/components/Synopsis'
import GoodreadsLink from '@/components/GoodreadsLink'
import type { Book } from '@/lib/data'
import { submitBallot } from '../actions'

const ORD = ['1st', '2nd', '3rd']
const BADGE = ['bg-honey text-bark', 'bg-[#cfd6c4] text-bark', 'bg-rose/80 text-paper']

export default function Ballot({
  roundId,
  memberId,
  books,
  needed,
  initial,
}: {
  roundId: string
  memberId: string
  books: Book[]
  needed: number
  initial: string[]
}) {
  const [picks, setPicks] = useState<string[]>(initial.slice(0, needed))
  const [error, setError] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const byId = new Map(books.map((b) => [b.id, b]))

  function toggle(id: string) {
    setError(null)
    setPicks((p) =>
      p.includes(id) ? p.filter((x) => x !== id) : p.length < needed ? [...p, id] : p
    )
  }

  function submit() {
    start(async () => {
      const res = await submitBallot(roundId, memberId, picks)
      if (res?.error) setError(res.error)
    })
  }

  return (
    <div className="pb-40">
      <ul className="grid sm:grid-cols-2 gap-4">
        {books.map((b) => {
          const rank = picks.indexOf(b.id)
          const full = picks.length >= needed && rank < 0
          return (
            <li key={b.id}>
              <div
                className={`card p-4 h-full flex flex-col transition ${
                  rank >= 0 ? 'ring-4 ring-honey/70 -translate-y-0.5' : full ? 'opacity-60' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => toggle(b.id)}
                  className="flex gap-4 text-left relative"
                  aria-pressed={rank >= 0}
                >
                  <Cover url={b.cover_url} title={b.title} className="w-20 h-32 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="font-serif text-lg font-semibold text-bark leading-tight">
                      {b.title}
                    </h3>
                    <p className="text-sm text-wood">{b.author ?? 'Unknown author'}</p>
                    <span
                      className={`inline-block mt-3 rounded-full px-3 py-1 text-xs font-bold ${
                        rank >= 0 ? BADGE[rank] : 'bg-cream text-wood'
                      }`}
                    >
                      {rank >= 0 ? `★ ${ORD[rank]} choice` : full ? 'picks full' : 'tap to pick'}
                    </span>
                  </div>
                </button>
                <div className="mt-3">
                  <Synopsis text={b.synopsis} />
                  <div className="mt-2"><GoodreadsLink bookId={b.id} /></div>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      <div style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        className="fixed bottom-0 inset-x-0 z-10 bg-paper/95 backdrop-blur border-t border-[#e0cba8] shadow-[0_-6px_20px_-10px_rgba(74,46,28,.35)]">
        <div className="max-w-3xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
          <ol className="flex-1 grid grid-cols-3 gap-2">
            {Array.from({ length: needed }).map((_, i) => {
              const b = picks[i] ? byId.get(picks[i]) : null
              return (
                <li
                  key={i}
                  className={`rounded-xl px-2 py-1.5 text-xs min-h-[44px] ${
                    b ? BADGE[i] : 'border border-dashed border-[#d3bb94] text-wood/60'
                  }`}
                >
                  <span className="font-bold">{ORD[i]}</span>
                  <span className="block truncate">{b ? b.title : '—'}</span>
                </li>
              )
            })}
          </ol>
          <button
            type="button"
            onClick={submit}
            disabled={picks.length !== needed || pending}
            className="btn-primary"
          >
            {pending
              ? 'Saving…'
              : picks.length < needed
              ? `Pick ${needed - picks.length} more`
              : 'Cast my vote 🗳️'}
          </button>
        </div>
        {error && <p className="text-center text-sm text-rust pb-2">{error}</p>}
      </div>
    </div>
  )
}
