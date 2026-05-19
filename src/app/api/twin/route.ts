import { NextRequest, NextResponse } from 'next/server'
import { verifyAuth } from '@/lib/auth'
import { db } from '@/lib/db'
import { initDatabase } from '@/lib/init-db'
import { Persona } from '@/lib/persona'

function slugify(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
  return base || 'twin'
}

export async function GET(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  await initDatabase()
  const result = await db.execute({
    sql: 'SELECT * FROM twins WHERE user_id = ?',
    args: [user.userId],
  })
  if (!result.rows.length) return NextResponse.json({ twin: null })
  const row = result.rows[0]
  return NextResponse.json({
    twin: {
      id: row.id,
      slug: row.slug,
      displayName: row.display_name,
      persona: row.persona_json,
      isActive: row.is_active,
      visitCount: row.visit_count,
      messageCount: row.message_count,
    },
  })
}

export async function POST(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const persona = body.persona as Persona
    if (!persona?.displayName) {
      return NextResponse.json({ error: 'Persona with displayName required' }, { status: 400 })
    }

    await initDatabase()

    let slug = slugify(persona.displayName)
    const existingSlug = await db.execute({
      sql: 'SELECT slug FROM twins WHERE slug = ? AND user_id != ?',
      args: [slug, user.userId],
    })
    if (existingSlug.rows.length) {
      slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`
    }

    const existing = await db.execute({
      sql: 'SELECT id FROM twins WHERE user_id = ?',
      args: [user.userId],
    })

    const personaJson = JSON.stringify(persona)

    if (existing.rows.length) {
      await db.execute({
        sql: `UPDATE twins SET display_name = ?, persona_json = ?, slug = ?, updated_at = NOW() WHERE user_id = ?`,
        args: [persona.displayName, personaJson, slug, user.userId],
      })
    } else {
      const twinId = crypto.randomUUID()
      await db.execute({
        sql: `INSERT INTO twins (id, user_id, slug, display_name, persona_json) VALUES (?, ?, ?, ?, ?)`,
        args: [twinId, user.userId, slug, persona.displayName, personaJson],
      })
    }

    await db.execute({
      sql: 'UPDATE users SET display_name = ? WHERE id = ?',
      args: [persona.displayName, user.userId],
    })

    return NextResponse.json({ slug, shareUrl: `/t/${slug}` })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Failed to save twin' }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest) {
  const user = await verifyAuth(request)
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await request.json()
  await initDatabase()

  if (typeof body.isActive === 'boolean') {
    await db.execute({
      sql: 'UPDATE twins SET is_active = ?, updated_at = NOW() WHERE user_id = ?',
      args: [body.isActive, user.userId],
    })
  }

  return NextResponse.json({ ok: true })
}
