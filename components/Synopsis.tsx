export default function Synopsis({ text: raw }: { text: string | null }) {
  // Some summaries arrive with markdown stars (**like this**); drop them.
  const text = raw ? raw.replace(/\*\*|__/g, '').trim() : raw
  if (!text) {
    return <p className="text-sm italic text-wood/70">No summary found.</p>
  }
  const short = text.length > 260
  if (!short) return <p className="text-sm leading-relaxed whitespace-pre-line">{text}</p>
  return (
    <details className="group text-sm leading-relaxed">
      <summary className="list-none cursor-pointer">
        <span className="group-open:hidden whitespace-pre-line">
          {text.slice(0, 240).replace(/\s+\S*$/, '')}…{' '}
          <span className="text-rust font-semibold underline-offset-2 hover:underline">
            read more
          </span>
        </span>
        <span className="hidden group-open:inline text-rust font-semibold">show less</span>
      </summary>
      <p className="whitespace-pre-line mt-1">{text}</p>
    </details>
  )
}
