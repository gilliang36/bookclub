'use client'

import { useState, useTransition } from 'react'
import { rateBook } from '@/app/ratings/actions'
import type { Member } from '@/lib/data'

export function Stars({ value, className = '' }: { value: number; className?: string }) {
  const pct = Math.max(0, Math.min(100, (value / 5) * 100))
  return (
    <span className={`relative inline-block leading-none ${className}`} aria-label={`${value} out of 5 stars`}>
      <span className="text-[#e3d3b6]">★★★★★</span>
      <span className="absolute inset-0 overflow-hidden text-honey" style={{ width: `${pct}%` }}>
        ★★★★★
      </span>
    </span>
  )
}

/** Tap your name, then tap 1–5 stars. Only the club average is shown. */
export default function RateBook({
  bookId,
  members,
  ratedBy,
  average,
}: {
  bookId: string
  members: Member[]
  ratedBy: string[]
  average: { avg: number; count: number } | null
}) {
  const [who, setWho] = useState<string | null>(null)
  const [hover, setHover] = useState(0)
  const [done, setDone] = useState<string[]>(ratedBy)
  const [msg, setMsg] = useState<string | null>(null)
  const [pending, start] = useTransition()

  function rate(stars: number) {
    if (!who) return
    start(async () => {
      const res = await rateBook(bookId, who, stars)
      if (res?.error) return setMsg(res.error)
      setDone((d) => Array.from(new Set([...d, who])))
      setMsg(`Thanks, ${members.find((m) => m.id === who)?.name}! ⭐`)
      setWho(null)
    })
  }

  return (
    <section className="card p-5 text-center">
      <h3 className="font-serif text-xl text-bark">How did we like it?</h3>
      {average ? (
        <p className="mt-2 flex items-center justify-center gap-2">
          <Stars value={average.avg} className="text-2xl" />
          <span className="font-semibold text-bark">{average.avg.toFixed(1)}</span>
          <span className="text-xs text-wood">
            ({average.count} {average.count === 1 ? 'rating' : 'ratings'})
          </span>
        </p>
      ) : (
        <p className="text-sm text-wood mt-1">No ratings yet. Be the first!</p>
      )}

      <p className="text-xs text-wood/80 mt-4 mb-2">
        {who ? 'Now tap your stars:' : 'Tap your name to rate it (only the average is shown):'}
      </p>
      {!who ? (
        <div className="flex flex-wrap justify-center gap-2">
          {members.map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => {
                setWho(m.id)
                setMsg(null)
              }}
              className="btn-soft btn-small"
            >
              {m.name} {done.includes(m.id) && '✓'}
            </button>
          ))}
        </div>
      ) : (
        <div>
          <div className="flex justify-center gap-1" onMouseLeave={() => setHover(0)}>
            {[1, 2, 3, 4, 5].map((n) => {
              const fill = hover >= n ? 100 : hover >= n - 0.5 ? 50 : 0
              return (
                <span key={n} className="relative inline-block text-4xl leading-none p-1 select-none">
                  <span className="relative inline-block">
                    <span className="text-[#e3d3b6]">★</span>
                    <span
                      className="absolute inset-y-0 left-0 overflow-hidden text-honey"
                      style={{ width: `${fill}%` }}
                      aria-hidden
                    >
                      ★
                    </span>
                  </span>
                  {/* Left half of the star is a half star, right half a whole star. */}
                  {[n - 0.5, n].map((v, i) => (
                    <button
                      key={v}
                      type="button"
                      disabled={pending}
                      onMouseEnter={() => setHover(v)}
                      onClick={() => rate(v)}
                      className={`absolute top-0 bottom-0 w-1/2 ${i === 0 ? 'left-0' : 'right-0'}`}
                      aria-label={`${v} stars`}
                    />
                  ))}
                </span>
              )
            })}
          </div>
          <p className="text-xs text-wood/70 mt-1">Tap the left side of a star for a half.</p>
          <button type="button" onClick={() => setWho(null)} className="text-xs text-wood mt-2 hover:text-rust">
            ← not me
          </button>
        </div>
      )}
      {msg && <p className="text-sm text-bark mt-3">{msg}</p>}
    </section>
  )
}
