import { login } from './actions'

export default async function HostLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  return (
    <div className="card max-w-sm mx-auto mt-8 p-6 text-center">
      <p className="text-3xl" aria-hidden>🔑</p>
      <h2 className="font-serif text-2xl text-bark mb-4">Host corner</h2>
      <p className="text-sm text-wood -mt-2 mb-4">For whoever&apos;s choosing this month&apos;s books.</p>
      <form action={login} className="space-y-3">
        <input type="password" name="pin" placeholder="Club PIN" className="field" autoFocus />
        {error && <p className="text-sm text-rust">That PIN didn&apos;t work.</p>}
        <button type="submit" className="btn-primary w-full">Come on in</button>
      </form>
    </div>
  )
}
