#!/usr/bin/env node
/**
 * Apply Internet Twin schema to Neon (reads .env.local).
 *   npm run db:setup
 */

import { readFileSync, existsSync } from 'fs'
import { join, dirname } from 'path'
import { fileURLToPath } from 'url'
import { neon } from '@neondatabase/serverless'

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, '..')

function loadEnvLocal() {
  const path = join(root, '.env.local')
  if (!existsSync(path)) return false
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
  }
  return true
}

const STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS users (
    id VARCHAR(255) PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash TEXT NOT NULL,
    display_name VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS twins (
    id VARCHAR(255) PRIMARY KEY,
    user_id VARCHAR(255) NOT NULL UNIQUE,
    slug VARCHAR(100) UNIQUE NOT NULL,
    display_name VARCHAR(255) NOT NULL,
    persona_json JSONB NOT NULL DEFAULT '{}',
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    visit_count INTEGER NOT NULL DEFAULT 0,
    message_count INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS chat_sessions (
    id VARCHAR(255) PRIMARY KEY,
    twin_id VARCHAR(255) NOT NULL,
    visitor_label VARCHAR(255),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE TABLE IF NOT EXISTS twin_messages (
    id VARCHAR(255) PRIMARY KEY,
    session_id VARCHAR(255) NOT NULL,
    role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
  )`,
  `CREATE INDEX IF NOT EXISTS idx_twins_slug ON twins(slug)`,
  `CREATE INDEX IF NOT EXISTS idx_twins_user ON twins(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_sessions_twin ON chat_sessions(twin_id)`,
  `CREATE INDEX IF NOT EXISTS idx_messages_session ON twin_messages(session_id)`,
]

async function main() {
  if (!loadEnvLocal()) {
    console.error('Missing .env.local — copy .env.example and set DATABASE_URL from Neon.')
    process.exit(1)
  }

  const url = (process.env.DATABASE_URL || process.env.NEON_DATABASE_URL || '').trim()
  if (!url.startsWith('postgres')) {
    console.error('DATABASE_URL missing or invalid in .env.local')
    console.error('Neon → your project → Connect → copy the pooled connection string')
    process.exit(1)
  }

  const sql = neon(url)
  console.log('Connecting to Neon…')

  await sql.query('SELECT 1 AS ok')
  console.log('Connected.')

  for (let i = 0; i < STATEMENTS.length; i++) {
    const stmt = STATEMENTS[i]
    const label = stmt.match(/(?:TABLE|INDEX) (?:IF NOT EXISTS )?(\w+)/i)?.[1] || `step-${i + 1}`
    await sql.query(stmt)
    console.log(`OK  ${label}`)
  }

  const tables = await sql.query(
    `SELECT table_name
     FROM information_schema.tables
     WHERE table_schema = 'public'
       AND table_name IN ('users', 'twins', 'chat_sessions', 'twin_messages')
     ORDER BY table_name`
  )
  console.log('\nTables:', tables.map((r) => r.table_name).join(', '))
  console.log('\nDatabase ready.')
}

main().catch((e) => {
  console.error('Setup failed:', e.message || e)
  process.exit(1)
})
