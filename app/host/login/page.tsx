import { login } from './actions'
import CozyChair from '@/components/CozyChair'

export default async function HostLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  const { error } = await searchParams
  return (
    <div className="card max-w-sm mx-auto mt-8 p-6 text-center">
      <CozyChair className="w-28 h-24 mx-auto" />
      <h2 className="font-serif text-2xl text-bark mt-2">Come sit in the host corner</h2>
      <p className="text-sm text-wood mt-1 mb-4">Whisper the club PIN and the comfy chair is yours.</p>
      <form action={login} className="space-y-3">
        <input type="password" name="pin" placeholder="Club PIN" className="field" autoFocus />
        {error && <p className="text-sm text-rust">That PIN didn&apos;t work.</p>}
        <button type="submit" className="btn-primary w-full">Come on in</button>
      </form>
    </div>
  )
}
