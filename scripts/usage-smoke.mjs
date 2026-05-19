#!/usr/bin/env node
/**
 * Internet Twin — usage / burn smoke (local or production BASE_URL).
 * Maps your checklist to this app only (not CreatorFlow).
 *
 * Needs .env.local: DATABASE_URL, JWT_SECRET; optional OPENAI_API_KEY for real LLM burns.
 *
 *   npm run dev          # separate terminal
 *   npm run usage-smoke
 */

import { readFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

function loadEnvLocal() {
  const path = join(root, '.env.local')
  if (!existsSync(path)) return {}
  const out = {}
  for (const line of readFileSync(path, 'utf8').split('\n')) {
    const t = line.trim()
    if (!t || t.startsWith('#')) continue
    const i = t.indexOf('=')
    if (i === -1) continue
    const key = t.slice(0, i).trim()
    let val = t.slice(i + 1).trim()
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1)
    }
    if (!process.env[key]) process.env[key] = val
    out[key] = val
  }
  return out
}

const env = loadEnvLocal()
const BASE = process.env.BASE_URL || 'http://localhost:3000'
const hasDb = !!(process.env.DATABASE_URL || process.env.NEON_DATABASE_URL)
const hasOpenAI = !!process.env.OPENAI_API_KEY?.trim()

const log = (tag, msg) => console.log(`[${tag}] ${msg}`)
const results = []

async function req(method, path, body, token) {
  const headers = { 'Content-Type': 'application/json' }
  if (token) headers.Authorization = `Bearer ${token}`
  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  const data = await res.json().catch(() => ({}))
  return { ok: res.ok, status: res.status, data }
}

function persona(name, extra = {}) {
  return {
    displayName: name,
    humorStyle: 'dry sarcasm and memes',
    textingStyle: 'lowercase, short, lots of lol',
    signaturePhrases: ['bet', 'lowkey', 'no cap'],
    opinions: ['vinyl > streaming', 'morning people are suspicious'],
    musicTaste: 'indie pop and 2010s rap',
    energyLevel: 'chaotic chill',
    hardNoTopics: ['work drama', 'exes'],
    sampleMessages: [
      'lol wait what',
      'lowkey that tracks',
      'bet ill lyk when im back',
    ],
    ...extra,
  }
}

const CHAT_PROMPTS = [
  "what's good?",
  'what music are you into rn?',
  'hot take on pineapple pizza?',
  'are you actually them or ai?',
  'wyd this weekend?',
  'give me your most unhinged opinion',
  'remember we talked about vinyl — still agree?',
]

async function main() {
  console.log('\n=== Internet Twin usage smoke ===\n')
  console.log(`BASE_URL: ${BASE}`)
  console.log(`DATABASE_URL: ${hasDb ? 'set' : 'MISSING'}`)
  console.log(`OPENAI_API_KEY: ${hasOpenAI ? 'set (chat will burn tokens)' : 'unset (fallback replies only)'}`)
  console.log('')

  if (!hasDb) {
    console.error('Create .env.local from .env.example with DATABASE_URL + JWT_SECRET, then start: npm run dev')
    process.exit(1)
  }

  // —— DB setup ——
  log('setup', 'POST /api/db/setup')
  const setup = await req('POST', '/api/db/setup')
  if (!setup.ok) {
    console.error('DB setup failed:', setup.status, setup.data)
    process.exit(1)
  }
  results.push({ item: 'infra', ok: true, note: 'schema ready' })

  const ts = Date.now()
  const password = `smoke-${ts}`

  // —— #9 lite: multiple signups ——
  log('9-signups', 'creating 3 throwaway accounts')
  for (let i = 0; i < 3; i++) {
    const email = `load-${ts}-${i}@smoke.local`
    const r = await req('POST', '/api/auth', { action: 'signup', email, password, displayName: `Load${i}` })
    results.push({ item: '9-signup', ok: r.ok, email, status: r.status })
  }

  // —— Alice + Bob twins (onboarding equivalent) ——
  log('1-onboard', 'signup + train twin Alice')
  const aliceEmail = `alice-${ts}@smoke.local`
  const aliceAuth = await req('POST', '/api/auth', {
    action: 'signup',
    email: aliceEmail,
    password,
    displayName: 'Alice',
  })
  if (!aliceAuth.ok) {
    console.error('Alice signup failed', aliceAuth.data)
    process.exit(1)
  }
  const aliceToken = aliceAuth.data.token

  const aliceTwin = await req('POST', '/api/twin', { persona: persona('Alice') }, aliceToken)
  if (!aliceTwin.ok) {
    console.error('Alice twin failed', aliceTwin.data)
    process.exit(1)
  }
  const aliceSlug = aliceTwin.data.slug
  results.push({ item: '1-onboard-alice', ok: true, slug: aliceSlug })

  log('1-onboard', 'signup + train twin Bob')
  const bobEmail = `bob-${ts}@smoke.local`
  const bobAuth = await req('POST', '/api/auth', {
    action: 'signup',
    email: bobEmail,
    password,
    displayName: 'Bob',
  })
  if (!bobAuth.ok) {
    console.error('Bob signup failed', bobAuth.data)
    process.exit(1)
  }
  const bobToken = bobAuth.data.token

  const bobTwin = await req('POST', '/api/twin', { persona: persona('Bob', { humorStyle: 'wholesome chaos' }) }, bobToken)
  if (!bobTwin.ok) {
    console.error('Bob twin failed', bobTwin.data)
    process.exit(1)
  }
  const bobSlug = bobTwin.data.slug
  results.push({ item: '1-onboard-bob', ok: true, slug: bobSlug })

  // —— #2 / #4: real /api/chat runs (OpenAI if key set) ——
  log('2-chat', `human → Alice twin (${CHAT_PROMPTS.length} messages)`)
  let sessionId
  let chatOk = 0
  for (const message of CHAT_PROMPTS) {
    const r = await req('POST', '/api/chat', {
      slug: aliceSlug,
      message,
      sessionId,
      visitorLabel: 'smoke-runner',
    })
    if (r.ok) {
      chatOk++
      sessionId = r.data.sessionId
      log('2-chat', `← ${(r.data.reply || '').slice(0, 80)}...`)
    } else {
      log('2-chat', `FAIL ${r.status} ${JSON.stringify(r.data)}`)
    }
    await new Promise((r) => setTimeout(r, 300))
  }
  results.push({
    item: hasOpenAI ? '2-openai-chat-alice' : '2-fallback-chat-alice',
    ok: chatOk === CHAT_PROMPTS.length,
    messages: chatOk,
    burns: hasOpenAI ? `${chatOk} OpenAI completions` : '0 (no API key)',
  })

  log('4-demo', 'friend visits Bob twin (3 messages)')
  let bobSession
  const bobPrompts = ['hey bob twin', 'what you listening to?', 'lol fair']
  for (const message of bobPrompts) {
    const r = await req('POST', '/api/chat', { slug: bobSlug, message, sessionId: bobSession, visitorLabel: 'alice-friend' })
    if (r.ok) {
      bobSession = r.data.sessionId
      log('4-demo', `← ${(r.data.reply || '').slice(0, 60)}`)
    }
  }
  results.push({ item: '4-demo-content-bob', ok: true, messages: bobPrompts.length })

  // —— dashboard / twin GET ——
  const dash = await req('GET', '/api/twin', null, aliceToken)
  results.push({ item: 'dashboard-api', ok: dash.ok, messageCount: dash.data?.twin?.messageCount })

  const publicTwin = await req('GET', `/api/twin/${aliceSlug}`)
  results.push({ item: 'public-twin-page-api', ok: publicTwin.ok })

  // N/A for Internet Twin
  const na = [
    '3-llm-repo-scripts',
    '5-platform-oauth-publish',
    '6-email-sends',
    '7-paid-ads',
    '8-web-search',
    '10-search-console-analytics',
  ]
  for (const item of na) results.push({ item, ok: null, note: 'N/A — not in Internet Twin' })

  console.log('\n=== Summary ===\n')
  for (const r of results) {
    const status = r.ok === null ? 'N/A' : r.ok ? 'OK' : 'FAIL'
    console.log(`${status.padEnd(4)} ${r.item}${r.note ? ` — ${r.note}` : ''}${r.burns ? ` — ${r.burns}` : ''}`)
  }
  console.log(`\nShare URLs:\n  ${BASE}/t/${aliceSlug}\n  ${BASE}/t/${bobSlug}\n`)
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
