'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { authFetch } from '@/lib/client-auth'
import { INTERVIEW_QUESTIONS, Persona, splitList } from '@/lib/persona'

export default function OnboardingPage() {
  const router = useRouter()
  const [step, setStep] = useState(0)
  const [displayName, setDisplayName] = useState('')
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const totalSteps = INTERVIEW_QUESTIONS.length + 1

  function setAnswer(key: string, value: string) {
    setAnswers((a) => ({ ...a, [key]: value }))
  }

  async function finish() {
    setLoading(true)
    setError('')
    const persona: Persona = {
      displayName: displayName.trim(),
      humorStyle: answers.humorStyle || '',
      textingStyle: answers.textingStyle || '',
      signaturePhrases: splitList(answers.signaturePhrases || ''),
      opinions: splitList(answers.opinions || ''),
      musicTaste: answers.musicTaste || '',
      energyLevel: answers.energyLevel || 'chill',
      hardNoTopics: splitList(answers.hardNoTopics || ''),
      sampleMessages: (answers.sampleMessages || '').split('\n').map((s) => s.trim()).filter(Boolean),
    }

    try {
      const res = await authFetch('/api/twin', {
        method: 'POST',
        body: JSON.stringify({ persona }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error)
      router.push('/dashboard')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save')
    } finally {
      setLoading(false)
    }
  }

  function next() {
    if (step === 0 && !displayName.trim()) {
      setError('Enter your name')
      return
    }
    setError('')
    if (step >= totalSteps - 1) {
      finish()
    } else {
      setStep((s) => s + 1)
    }
  }

  const q = step > 0 ? INTERVIEW_QUESTIONS[step - 1] : null

  return (
    <main className="mx-auto min-h-screen max-w-lg px-6 py-12">
      <p className="text-sm text-[var(--muted)]">
        Step {step + 1} of {totalSteps}
      </p>
      <div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full bg-purple-500 transition-all" style={{ width: `${((step + 1) / totalSteps) * 100}%` }} />
      </div>

      <h1 className="mt-8 text-2xl font-bold">
        {step === 0 ? 'What should friends call you?' : q?.label}
      </h1>

      <div className="mt-6">
        {step === 0 ? (
          <input
            className="input"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Alex"
            autoFocus
          />
        ) : q ? (
          <textarea
            className="input min-h-[120px]"
            value={answers[q.key] || ''}
            onChange={(e) => setAnswer(q.key, e.target.value)}
            placeholder={q.placeholder}
            autoFocus
          />
        ) : null}
      </div>

      {error && <p className="mt-4 text-sm text-pink-400">{error}</p>}

      <div className="mt-8 flex gap-3">
        {step > 0 && (
          <button type="button" className="btn-ghost" onClick={() => setStep((s) => s - 1)}>
            Back
          </button>
        )}
        <button type="button" className="btn-primary flex-1" onClick={next} disabled={loading}>
          {loading ? 'Saving...' : step >= totalSteps - 1 ? 'Launch twin' : 'Next'}
        </button>
      </div>
    </main>
  )
}
