export default function GoodreadsLink({ bookId }: { bookId: string }) {
  return (
    <a
      href={`/goodreads/${bookId}`}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-block text-xs font-semibold text-sage hover:text-rust underline-offset-2 hover:underline"
    >
      See on Goodreads ↗
    </a>
  )
}
