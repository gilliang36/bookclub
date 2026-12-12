import type { Metadata } from 'next'
import Link from 'next/link'
import { Fraunces, Nunito } from 'next/font/google'
import './globals.css'

const serif = Fraunces({ subsets: ['latin'], variable: '--font-serif', display: 'swap' })
const sans = Nunito({ subsets: ['latin'], variable: '--font-sans', display: 'swap' })

export const metadata: Metadata = {
  title: 'The Book Nook · Next Read Vote',
  description: 'Rank your favorites and pick our next book club read.',
}

export const dynamic = 'force-dynamic'

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${serif.variable} ${sans.variable}`}>
      <body className="min-h-screen flex flex-col font-sans text-ink">
        <div className="shelf" aria-hidden />
        <header className="max-w-3xl w-full mx-auto px-4 pt-6 pb-2 flex items-end justify-between gap-4">
          <Link href="/" className="group">
            <p className="text-xs uppercase tracking-[.25em] text-wood/70">Book club</p>
            <h1 className="font-serif text-[26px] sm:text-4xl font-semibold text-bark leading-none whitespace-nowrap">
              The Book Nook <span className="inline-block group-hover:rotate-12 transition">☕</span>
            </h1>
          </Link>
          <nav className="flex flex-col sm:flex-row items-end sm:gap-4 text-sm font-semibold text-wood pb-1 whitespace-nowrap">
            <Link href="/" className="hover:text-rust">Vote</Link>
            <Link href="/history" className="hover:text-rust">Past picks</Link>
          </nav>
        </header>
        <main className="flex-1 max-w-3xl w-full mx-auto px-4 py-6">{children}</main>
        <footer className="text-center text-xs text-wood/60 py-6">
          🕯️ curled up with a good book ·{' '}
          <Link href="/host" className="underline-offset-2 hover:underline">host corner</Link>
        </footer>
      </body>
    </html>
  )
}
