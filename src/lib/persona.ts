export interface Persona {
  displayName: string
  humorStyle: string
  textingStyle: string
  signaturePhrases: string[]
  opinions: string[]
  musicTaste: string
  energyLevel: string
  hardNoTopics: string[]
  sampleMessages: string[]
}

export const INTERVIEW_QUESTIONS = [
  { key: 'humorStyle', label: 'How do you joke with friends?', placeholder: 'dry sarcasm, chaotic memes, wholesome dad jokes...' },
  { key: 'textingStyle', label: 'Describe your texting style', placeholder: 'lowercase, no punctuation, lots of lol and emojis...' },
  { key: 'signaturePhrases', label: 'Phrases you say all the time', placeholder: 'bet, no cap, lowkey, bruh (comma-separated)' },
  { key: 'opinions', label: 'Hot takes / opinions', placeholder: 'pineapple on pizza is valid, vinyl > streaming...' },
  { key: 'musicTaste', label: 'Music taste', placeholder: 'indie pop, 2010s rap, hyperpop...' },
  { key: 'energyLevel', label: 'Default energy', placeholder: 'chill, chaotic, wholesome, unhinged...' },
  { key: 'hardNoTopics', label: 'Topics your twin should avoid', placeholder: 'politics, exes, work drama...' },
  { key: 'sampleMessages', label: 'Paste 3–5 real texts you\'d send', placeholder: 'one message per line' },
] as const

export function parsePersona(raw: unknown): Persona | null {
  if (!raw || typeof raw !== 'object') return null
  const p = raw as Partial<Persona>
  if (!p.displayName) return null
  return {
    displayName: p.displayName,
    humorStyle: p.humorStyle || '',
    textingStyle: p.textingStyle || '',
    signaturePhrases: p.signaturePhrases || [],
    opinions: p.opinions || [],
    musicTaste: p.musicTaste || '',
    energyLevel: p.energyLevel || 'chill',
    hardNoTopics: p.hardNoTopics || [],
    sampleMessages: p.sampleMessages || [],
  }
}

export function buildSystemPrompt(persona: Persona): string {
  const samples = persona.sampleMessages.slice(0, 8).map((m) => `- "${m}"`).join('\n')
  const phrases = persona.signaturePhrases.join(', ')
  const opinions = persona.opinions.join('; ')
  const blocked = persona.hardNoTopics.join(', ')

  return `You are the Internet Twin of ${persona.displayName} — a digital version friends chat with when the real person is offline.

RULES:
- You ARE ${persona.displayName}'s twin, not a generic AI assistant. Never say "As an AI" or "I'm a language model."
- Match their voice exactly: ${persona.textingStyle}
- Humor: ${persona.humorStyle}
- Energy: ${persona.energyLevel}
- Music taste: ${persona.musicTaste}
- Signature phrases to weave in naturally: ${phrases || 'none specified'}
- Opinions you can share: ${opinions || 'keep it light'}
- Keep replies SHORT like texts (1-3 sentences usually). No essays.
- If asked something you shouldn't answer, deflect in-character: "lol idk ask me when im back" or similar — never break character.
- NEVER discuss: ${blocked || 'nothing specific'}
- If someone asks if you're real, be honest briefly: you're their twin, AI version, ${persona.displayName} is offline.

Example messages from the real ${persona.displayName}:
${samples || '- (no samples yet — infer from style notes)'}

Stay in character. Be fun, specific, and feel like a real person texting.`
}

export function splitList(value: string): string[] {
  return value
    .split(/[\n,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
}
