import Cover from './Cover'
import Synopsis from './Synopsis'
import GoodreadsLink from './GoodreadsLink'
import type { Book } from '@/lib/data'

export default function BookList({ books }: { books: Book[] }) {
  return (
    <ul className="space-y-4">
      {books.map((b) => (
        <li key={b.id} className="card p-4 flex gap-4">
          <Cover url={b.cover_url} title={b.title} className="w-24 h-36 shrink-0" />
          <div className="min-w-0">
            <h3 className="font-serif text-xl font-semibold text-bark leading-tight">{b.title}</h3>
            <p className="text-sm text-wood mb-2">
              {b.author ?? 'Unknown author'}
              {b.year ? ` · ${b.year}` : ''}
            </p>
            <Synopsis text={b.synopsis} />
            <div className="mt-2"><GoodreadsLink title={b.title} author={b.author} /></div>
          </div>
        </li>
      ))}
    </ul>
  )
}
