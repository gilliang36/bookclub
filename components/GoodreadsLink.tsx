export default function GoodreadsLink({
  title,
  author,
}: {
  title: string
  author: string | null
}) {
  const q = `${title} ${author?.split(',')[0] ?? ''}`.trim()
  return (
    <a
      href={`https://www.goodreads.com/search?q=${encodeURIComponent(q)}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block text-xs font-semibold text-sage hover:text-rust underline-offset-2 hover:underline"
    >
      See on Goodreads ↗
    </a>
  )
}
