import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { initDatabase } from '@/lib/init-db'
import { parsePersona } from '@/lib/persona'

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ slug: string }> }
) {
  const { slug } = await params
  await initDatabase()

  const result = await db.execute({
    sql: 'SELECT id, slug, display_name, persona_json, is_active, visit_count FROM twins WHERE slug = ?',
    args: [slug],
  })

  if (!result.rows.length) {
    return NextResponse.json({ error: 'Twin not found' }, { status: 404 })
  }

  const row = result.rows[0]
  if (!row.is_active) {
    return NextResponse.json({ error: 'Twin is offline', offline: true }, { status: 403 })
  }

  await db.execute({
    sql: 'UPDATE twins SET visit_count = visit_count + 1 WHERE id = ?',
    args: [row.id],
  })

  const persona = parsePersona(row.persona_json)
  return NextResponse.json({
    slug: row.slug,
    displayName: row.display_name,
    persona: persona
      ? {
          displayName: persona.displayName,
          energyLevel: persona.energyLevel,
          humorStyle: persona.humorStyle,
        }
      : null,
  })
}
