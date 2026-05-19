'use client'

import Link from 'next/link'
import { useParams } from 'next/navigation'
import { useEffect, useState } from 'react'
import { TwinChat } from '@/components/TwinChat'

export default function PublicTwinPage() {
  const params = useParams()
  const slug = params.slug as string
  const [displayName, setDisplayName] = useState<string | null>(null)
  const [offline, setOffline] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(`/api/twin/${slug}`)
      .then((r) => r.json())
      .then((data) => {
        if (data.offline) {
          setOffline(true)
          return
        }
        if (data.error) {
          setError(data.error)
          return
        }
        setDisplayName(data.displayName)
      })
      .catch(() => setError('Could not load twin'))
  }, [slug])

  if (error) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <p className="text-lg">{error}</p>
        <Link href="/" className="mt-4 text-purple-400 hover:underline">
          Make your own twin
        </Link>
      </main>
    )
  }

  if (offline) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
        <p className="text-lg">This twin is paused right now.</p>
        <Link href="/" className="mt-4 text-purple-400 hover:underline">
          Make your own twin
        </Link>
      </main>
    )
  }

  if (!displayName) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-[var(--muted)]">Loading twin...</p>
      </main>
    )
  }

  return (
    <main className="mx-auto min-h-screen max-w-lg px-6 py-8">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold">{displayName}&apos;s Internet Twin</h1>
        <p className="mt-1 text-sm text-[var(--muted)]">
          You are chatting with an AI version — {displayName} is offline
        </p>
      </div>
      <TwinChat slug={slug} displayName={displayName} />
      <p className="mt-8 text-center text-sm text-[var(--muted)]">
        Want your own?{' '}
        <Link href="/signup" className="text-purple-400 hover:underline">
          Create your twin
        </Link>
      </p>
    </main>
  )
}
