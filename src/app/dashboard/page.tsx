'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from 'react'
import { authFetch, clearToken, getToken } from '@/lib/client-auth'
import { Copy, ExternalLink, Power } from 'lucide-react'

interface TwinData {
  slug: string
  displayName: string
  isActive: boolean
  visitCount: number
  messageCount: number
}

export default function DashboardPage() {
  const router = useRouter()
  const [twin, setTwin] = useState<TwinData | null>(null)
  const [loading, setLoading] = useState(true)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (!getToken()) {
      router.push('/login')
      return
    }
    void (async () => {
    const res = await authFetch('/api/twin')
    const data = await res.json()
    if (!data.twin) {
      router.push('/onboarding')
      return
    }
    setTwin(data.twin)
    setLoading(false)
    })()
  }, [router])

  async function toggleActive() {
    if (!twin) return
    const res = await authFetch('/api/twin', {
      method: 'PATCH',
      body: JSON.stringify({ isActive: !twin.isActive }),
    })
    if (res.ok) setTwin({ ...twin, isActive: !twin.isActive })
  }

  function copyLink() {
    if (!twin) return
    const url = `${window.location.origin}/t/${twin.slug}`
    navigator.clipboard.writeText(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  function logout() {
    clearToken()
    router.push('/')
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-[var(--muted)]">Loading...</p>
      </main>
    )
  }

  if (!twin) return null

  const shareUrl = typeof window !== 'undefined' ? `${window.location.origin}/t/${twin.slug}` : `/t/${twin.slug}`

  return (
    <main className="mx-auto min-h-screen max-w-2xl px-6 py-12">
      <div className="flex items-center justify-between">
        <Link href="/" className="text-xl font-bold">
          Internet<span className="gradient-text">Twin</span>
        </Link>
        <button type="button" onClick={logout} className="text-sm text-[var(--muted)] hover:text-white">
          Log out
        </button>
      </div>

      <h1 className="mt-10 text-3xl font-bold">Hey, {twin.displayName}</h1>
      <p className="mt-2 text-[var(--muted)]">Your twin is {twin.isActive ? 'live' : 'paused'}.</p>

      <div className="glow-card mt-8 rounded-2xl p-6">
        <p className="text-sm text-[var(--muted)]">Share link</p>
        <p className="mt-2 break-all font-mono text-sm text-purple-200">{shareUrl}</p>
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" onClick={copyLink} className="btn-primary text-sm">
            <Copy className="mr-2 inline h-4 w-4" />
            {copied ? 'Copied!' : 'Copy link'}
          </button>
          <Link href={`/t/${twin.slug}`} className="btn-ghost text-sm" target="_blank">
            <ExternalLink className="mr-2 inline h-4 w-4" />
            Preview chat
          </Link>
          <button type="button" onClick={toggleActive} className="btn-ghost text-sm">
            <Power className="mr-2 inline h-4 w-4" />
            {twin.isActive ? 'Pause twin' : 'Go live'}
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-4">
        <div className="glow-card rounded-2xl p-5">
          <p className="text-3xl font-bold">{twin.visitCount}</p>
          <p className="text-sm text-[var(--muted)]">Visits</p>
        </div>
        <div className="glow-card rounded-2xl p-5">
          <p className="text-3xl font-bold">{twin.messageCount}</p>
          <p className="text-sm text-[var(--muted)]">Messages</p>
        </div>
      </div>

      <Link href="/onboarding" className="mt-8 inline-block text-sm text-purple-400 hover:underline">
        Retrain your twin
      </Link>
    </main>
  )
}
