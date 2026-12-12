/* eslint-disable @next/next/no-img-element */
export default function Cover({
  url,
  title,
  className = '',
}: {
  url: string | null
  title: string
  className?: string
}) {
  if (!url) {
    return (
      <div
        className={`cover-fallback rounded-md shadow-book flex items-center justify-center p-2 text-center ${className}`}
      >
        <span className="font-serif text-paper text-xs leading-tight overflow-hidden px-1">{title}</span>
      </div>
    )
  }
  return (
    <img
      src={url}
      alt={`Cover of ${title}`}
      className={`rounded-md shadow-book object-cover bg-cream ${className}`}
      loading="lazy"
    />
  )
}
