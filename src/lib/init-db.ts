import { db } from './db'

export async function initDatabase() {
  await db.execute({
    sql: `
      CREATE TABLE IF NOT EXISTS users (
        id VARCHAR(255) PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password_hash TEXT NOT NULL,
        display_name VARCHAR(255),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `,
  })

  await db.execute({
    sql: `
      CREATE TABLE IF NOT EXISTS twins (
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
      )
    `,
  })

  await db.execute({
    sql: `
      CREATE TABLE IF NOT EXISTS chat_sessions (
        id VARCHAR(255) PRIMARY KEY,
        twin_id VARCHAR(255) NOT NULL,
        visitor_label VARCHAR(255),
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `,
  })

  await db.execute({
    sql: `
      CREATE TABLE IF NOT EXISTS twin_messages (
        id VARCHAR(255) PRIMARY KEY,
        session_id VARCHAR(255) NOT NULL,
        role VARCHAR(20) NOT NULL CHECK (role IN ('user', 'assistant')),
        content TEXT NOT NULL,
        created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `,
  })

  await db.execute({ sql: `CREATE INDEX IF NOT EXISTS idx_twins_slug ON twins(slug)` })
  await db.execute({ sql: `CREATE INDEX IF NOT EXISTS idx_twins_user ON twins(user_id)` })
  await db.execute({ sql: `CREATE INDEX IF NOT EXISTS idx_sessions_twin ON chat_sessions(twin_id)` })
  await db.execute({ sql: `CREATE INDEX IF NOT EXISTS idx_messages_session ON twin_messages(session_id)` })
}
