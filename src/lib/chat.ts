import { Persona, buildSystemPrompt } from './persona'

export async function generateTwinReply(
  persona: Persona,
  history: { role: 'user' | 'assistant'; content: string }[],
  userMessage: string
): Promise<string> {
  const system = buildSystemPrompt(persona)
  const apiKey = process.env.OPENAI_API_KEY

  if (apiKey) {
    try {
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
          messages: [
            { role: 'system', content: system },
            ...history.slice(-12).map((m) => ({ role: m.role, content: m.content })),
            { role: 'user', content: userMessage },
          ],
          max_tokens: 200,
          temperature: 0.9,
        }),
      })
      if (res.ok) {
        const data = await res.json()
        const text = data.choices?.[0]?.message?.content?.trim()
        if (text) return text
      }
    } catch (e) {
      console.error('OpenAI error:', e)
    }
  }

  return fallbackReply(persona, userMessage)
}

function fallbackReply(persona: Persona, msg: string): string {
  const lower = msg.toLowerCase()
  const phrase = persona.signaturePhrases[0] || 'lol'
  const pick = <T>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)]

  if (/music|song|listen|spotify|playlist/.test(lower)) {
    return persona.musicTaste
      ? `been on a ${persona.musicTaste} kick lately ${phrase}`
      : `idk what im feeling rn ${phrase} ask me when im back`
  }
  if (/how are you|wyd|what'?s up|sup/.test(lower)) {
    return pick([
      `just vibing ${phrase}`,
      `around lol wbu`,
      `${persona.energyLevel} mode activated ${phrase}`,
    ])
  }
  if (/who are you|are you real|ai|bot/.test(lower)) {
    return `im ${persona.displayName}'s internet twin — they're offline rn. still me-ish tho ${phrase}`
  }
  if (persona.opinions.length && /think|opinion|hot take/.test(lower)) {
    return `${pick(persona.opinions)} ${phrase}`
  }
  return pick([
    `lol fair ${phrase}`,
    `hmm ${phrase} id have to ask the real me`,
    `${persona.humorStyle ? 'honestly same' : 'yeah'} ${phrase}`,
    `lowkey ${phrase}`,
  ])
}
