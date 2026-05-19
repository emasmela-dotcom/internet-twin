'use client'

import { useEffect, useRef, useState } from 'react'
import { Send, Sparkles } from 'lucide-react'

type Message = { role: 'user' | 'assistant'; content: string }

export function TwinChat({ slug, displayName }: { slug: string; displayName: string }) {
  const [messages, setMessages] = useState<Message[]>([
    {
      role: 'assistant',
      content: `hey — im ${displayName}'s internet twin. they're offline rn but im basically them-ish. what's good?`,
    },
  ])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [sessionId, setSessionId] = useState<string | null>(null)
  const bottomRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  async function send() {
    const text = input.trim()
    if (!text || loading) return
    setInput('')
    setMessages((m) => [...m, { role: 'user', content: text }])
    setLoading(true)
    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slug, message: text, sessionId }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      if (data.sessionId) setSessionId(data.sessionId)
      setMessages((m) => [...m, { role: 'assistant', content: data.reply }])
    } catch {
      setMessages((m) => [...m, { role: 'assistant', content: 'lol something glitched — try again' }])
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-[min(70vh,600px)] flex-col overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface)]">
      <div className="flex items-center gap-2 border-b border-[var(--border)] px-4 py-3 text-sm text-[var(--muted)]">
        <Sparkles className="h-4 w-4 text-purple-400" />
        AI twin · {displayName} is offline
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-4">
        {messages.map((m, i) => (
          <div
            key={i}
            className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed ${
              m.role === 'user' ? 'ml-auto bg-purple-600/30' : 'mr-auto bg-white/5'
            }`}
          >
            {m.content}
          </div>
        ))}
        {loading && (
          <div className="mr-auto rounded-2xl bg-white/5 px-4 py-2.5 text-sm text-[var(--muted)]">typing...</div>
        )}
        <div ref={bottomRef} />
      </div>
      <div className="flex gap-2 border-t border-[var(--border)] p-3">
        <input
          className="input flex-1 rounded-full"
          placeholder="say something..."
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && (e.preventDefault(), send())}
          disabled={loading}
        />
        <button
          type="button"
          onClick={send}
          disabled={loading || !input.trim()}
          className="btn-primary flex h-12 w-12 items-center justify-center rounded-full p-0 disabled:opacity-50"
          aria-label="Send"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
    </div>
  )
}
