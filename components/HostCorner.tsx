'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useState } from 'react'
import CozyChair from './CozyChair'

/** The little nook in the bottom-right corner that leads to the host page. */
export default function HostCorner({
  hostName,
  month,
}: {
  hostName: string | null
  month: string | null
}) {
  const path = usePathname()
  const [open, setOpen] = useState(false)
  // The host page has its own header, and the ballot has a bar along the bottom.
  if (path.startsWith('/host') || path.startsWith('/vote')) return null


  return (
    <div className="flex justify-center items-end gap-2 px-4 pt-4 sm:fixed sm:bottom-3 sm:right-3 sm:z-20 sm:p-0 sm:justify-end">
      {open && (
        <div className="relative max-w-[230px] rounded-2xl rounded-br-sm bg-paper border border-[#e0cba8] shadow-card p-4 text-sm animate-[fadeIn_.2s_ease-out]">
          <button
            onClick={() => setOpen(false)}
            className="absolute top-1.5 right-2.5 text-wood/60 hover:text-rust"
            aria-label="Close"
          >
            ×
          </button>
          <p className="font-serif text-lg text-bark leading-tight">
            {hostName ? `Psst, ${hostName}!` : 'Psst, host!'}
          </p>
          <p className="mt-1 text-ink/90">
            {hostName && month
              ? `It's your month to pick. Pull up the comfy chair, pour yourself something warm, and choose ${month}'s contenders.`
              : 'Pull up the comfy chair, pour yourself something warm, and gather the next batch of books.'}
          </p>
          <Link href="/host" className="btn-primary btn-small mt-3 w-full">
            Come on in ☕
          </Link>
          <p className="text-[11px] text-wood/70 mt-2 text-center">Club PIN required</p>
        </div>
      )}
      <button
        onClick={() => setOpen((o) => !o)}
        className="group flex flex-col items-center rounded-2xl bg-paper/90 border border-[#e0cba8] shadow-card px-2 pt-1.5 pb-1 hover:-translate-y-0.5 transition"
        aria-expanded={open}
        aria-label="Open the host corner"
      >
        <CozyChair className="w-16 h-14 sm:w-20 sm:h-[72px] group-hover:rotate-[-3deg] transition" />
        <span className="text-[11px] font-bold tracking-wide text-wood uppercase">Host corner</span>
      </button>
    </div>
  )
}
