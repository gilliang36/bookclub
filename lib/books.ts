import 'server-only'

/**
 * Book lookups. Google Books is the main source (set GOOGLE_BOOKS_API_KEY so
 * the free daily allowance is ours alone). Open Library is the backup.
 */

export type BookHit = {
  sourceId: string
  title: string
  author: string | null
  year: number | null
  coverUrl: string | null
  synopsis?: string | null
}

const UA = { 'User-Agent': 'BookClubVoting/1.0' }
const TIMEOUT = 8000

async function getJson(url: string): Promise<any | null> {
  try {
    const res = await fetch(url, {
      headers: UA,
      signal: AbortSignal.timeout(TIMEOUT),
      cache: 'no-store',
    })
    if (!res.ok) return null
    return await res.json()
  } catch {
    return null
  }
}

function googleUrl(q: string, extra = '') {
  const key = process.env.GOOGLE_BOOKS_API_KEY
  return (
    `https://www.googleapis.com/books/v1/volumes?q=${encodeURIComponent(q)}` +
    `&printType=books&maxResults=20&langRestrict=en${extra}${key ? `&key=${key}` : ''}`
  )
}

function googleCover(info: any): string | null {
  const link = info?.imageLinks?.thumbnail || info?.imageLinks?.smallThumbnail
  if (!link) return null
  // Ask for a bigger image than the default thumbnail.
  return String(link).replace('http://', 'https://').replace('&edge=curl', '') + '&fife=w480'
}

export function cleanText(raw: unknown, max = 1800): string | null {
  let text = typeof raw === 'string' ? raw : (raw as any)?.value
  if (!text || typeof text !== 'string') return null
  text = text
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&amp;/g, '&')
    .replace(/\*\*|__/g, '')
    // Open Library descriptions often end with a links/source section.
    .replace(/\n-{3,}[\s\S]*$/, '')
    .replace(/\(\[source\]\[\d+\]\)/gi, '')
    .replace(/\[(.*?)\]\[\d+\]/g, '$1')
    .replace(/\n\s*\[\d+\]:.*$/gm, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
  if (!text) return null
  if (text.length > max) text = text.slice(0, max).replace(/\s+\S*$/, '') + '…'
  return text
}

async function searchOpenLibrary(q: string): Promise<BookHit[]> {
  const data = await getJson(
    `https://openlibrary.org/search.json?q=${encodeURIComponent(q)}` +
      `&fields=key,title,author_name,cover_i,first_publish_year&limit=8`
  )
  if (!data?.docs) return []
  return data.docs.map((d: any) => ({
    sourceId: `ol:${d.key}`,
    title: d.title,
    author: d.author_name?.slice(0, 2).join(', ') ?? null,
    year: d.first_publish_year ?? null,
    coverUrl: d.cover_i
      ? `https://covers.openlibrary.org/b/id/${d.cover_i}-L.jpg`
      : null,
  }))
}

async function searchGoogle(q: string): Promise<BookHit[]> {
  const data = await getJson(googleUrl(q))
  if (!data?.items) return []
  return data.items.map((item: any) => {
    const v = item.volumeInfo ?? {}
    const year = parseInt(String(v.publishedDate ?? '').slice(0, 4), 10)
    return {
      sourceId: `gb:${item.id}`,
      title: v.subtitle ? `${v.title}: ${v.subtitle}` : v.title,
      author: v.authors?.slice(0, 2).join(', ') ?? null,
      year: Number.isFinite(year) ? year : null,
      coverUrl: googleCover(v),
      synopsis: cleanText(v.description),
    }
  })
}

export async function searchBooks(q: string): Promise<BookHit[]> {
  const query = q.trim()
  if (!query) return []
  const google = await searchGoogle(query)
  const hits = google.length ? google : await searchOpenLibrary(query)
  // Google lists many editions of the same book; keep the best one of each,
  // preferring editions that have a cover and a summary.
  const score = (h: BookHit) => (h.coverUrl ? 2 : 0) + (h.synopsis ? 1 : 0)
  const best = new Map<string, BookHit>()
  for (const h of hits) {
    if (!h.title) continue
    const key = `${h.title}|${h.author ?? ''}`.toLowerCase().replace(/[^a-z0-9|]/g, '')
    const prev = best.get(key)
    if (!prev || score(h) > score(prev)) best.set(key, h)
  }
  return Array.from(best.values())
}

async function googleDetails(sourceId: string, title: string, author: string | null) {
  if (sourceId.startsWith('gb:')) {
    const key = process.env.GOOGLE_BOOKS_API_KEY
    const data = await getJson(
      `https://www.googleapis.com/books/v1/volumes/${encodeURIComponent(
        sourceId.slice(3)
      )}${key ? `?key=${key}` : ''}`
    )
    const v = data?.volumeInfo
    if (v) return { synopsis: cleanText(v.description), cover: googleCover(v) }
  }
  const q = `intitle:${title}${author ? ` inauthor:${author.split(',')[0]}` : ''}`
  const data = await getJson(googleUrl(q))
  for (const item of data?.items ?? []) {
    const text = cleanText(item.volumeInfo?.description)
    if (text) return { synopsis: text, cover: googleCover(item.volumeInfo) }
  }
  return { synopsis: null, cover: null }
}

/** Fetch a synopsis (and a cover, if we don't have one) for a chosen book. */
export async function bookDetails(hit: BookHit): Promise<{
  synopsis: string | null
  coverUrl: string | null
}> {
  let synopsis: string | null = hit.synopsis ?? null
  let coverUrl = hit.coverUrl
  if (synopsis && coverUrl) return { synopsis, coverUrl }

  if (hit.sourceId.startsWith('ol:/works/')) {
    const work = await getJson(`https://openlibrary.org${hit.sourceId.slice(3)}.json`)
    synopsis = synopsis ?? cleanText(work?.description)
    if (!coverUrl && work?.covers?.[0] > 0) {
      coverUrl = `https://covers.openlibrary.org/b/id/${work.covers[0]}-L.jpg`
    }
  }

  if (!synopsis || !coverUrl) {
    const g = await googleDetails(hit.sourceId, hit.title, hit.author)
    synopsis = synopsis ?? g.synopsis
    coverUrl = coverUrl ?? g.cover
  }

  return { synopsis, coverUrl }
}


function pickIsbn(list: unknown): string | null {
  if (!Array.isArray(list)) return null
  const clean = list.map((x) => String(x).replace(/[^0-9X]/gi, ''))
  return clean.find((x) => x.length === 13) ?? clean.find((x) => x.length === 10) ?? null
}

/**
 * Find an ISBN for a book so Goodreads links go straight to the right page
 * (a plain Goodreads search sometimes lands on a study guide instead).
 */
export async function findIsbn(book: {
  title: string
  author: string | null
  source_id: string | null
}): Promise<string | null> {
  const src = book.source_id ?? ''
  if (src.startsWith('ol:/works/')) {
    const eds = await getJson(`https://openlibrary.org${src.slice(3)}/editions.json?limit=50`)
    for (const e of eds?.entries ?? []) {
      const isbn = pickIsbn(e.isbn_13) ?? pickIsbn(e.isbn_10)
      if (isbn) return isbn
    }
  }
  if (src.startsWith('gb:')) {
    const data = await getJson(googleUrl(`id:${src.slice(3)}`))
    const ids = data?.items?.[0]?.volumeInfo?.industryIdentifiers ?? []
    const isbn = pickIsbn(ids.map((i: any) => i.identifier))
    if (isbn) return isbn
  }
  const author = book.author?.split(',')[0] ?? ''
  const ol = await getJson(
    `https://openlibrary.org/search.json?title=${encodeURIComponent(book.title)}` +
      `&author=${encodeURIComponent(author)}&fields=isbn&limit=1`
  )
  const fromOl = pickIsbn(ol?.docs?.[0]?.isbn)
  if (fromOl) return fromOl
  const g = await getJson(
    googleUrl(`intitle:${book.title}${author ? ` inauthor:${author}` : ''}`)
  )
  for (const item of g?.items ?? []) {
    const isbn = pickIsbn(
      (item.volumeInfo?.industryIdentifiers ?? []).map((i: any) => i.identifier)
    )
    if (isbn) return isbn
  }
  return null
}
