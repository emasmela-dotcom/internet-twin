import { NextRequest, NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { initDatabase } from '@/lib/init-db'
import { parsePersona } from '@/lib/persona'
import { generateTwinReply } from '@/lib/chat'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { slug, message, sessionId, visitorLabel } = body

    if (!slug || !message?.trim()) {
      return NextResponse.json({ error: 'slug and message required' }, { status: 400 })
    }

    await initDatabase()

    const twinResult = await db.execute({
      sql: 'SELECT id, display_name, persona_json, is_active FROM twins WHERE slug = ?',
      args: [slug],
    })
    if (!twinResult.rows.length) {
      return NextResponse.json({ error: 'Twin not found' }, { status: 404 })
    }

    const twin = twinResult.rows[0]
    if (!twin.is_active) {
      return NextResponse.json({ error: 'Twin is offline' }, { status: 403 })
    }

    const persona = parsePersona(twin.persona_json)
    if (!persona) {
      return NextResponse.json({ error: 'Twin not configured' }, { status: 500 })
    }

    let sid = sessionId as string | undefined
    if (!sid) {
      sid = crypto.randomUUID()
      await db.execute({
        sql: 'INSERT INTO chat_sessions (id, twin_id, visitor_label) VALUES (?, ?, ?)',
        args: [sid, twin.id, visitorLabel || 'friend'],
      })
    }

    await db.execute({
      sql: 'INSERT INTO twin_messages (id, session_id, role, content) VALUES (?, ?, ?, ?)',
      args: [crypto.randomUUID(), sid, 'user', message.trim()],
    })

    const historyResult = await db.execute({
      sql: `SELECT role, content FROM twin_messages WHERE session_id = ? ORDER BY created_at ASC LIMIT 20`,
      args: [sid],
    })
    const history = historyResult.rows.map((r) => ({
      role: r.role as 'user' | 'assistant',
      content: r.content as string,
    }))

    const reply = await generateTwinReply(persona, history.slice(0, -1), message.trim())

    await db.execute({
      sql: 'INSERT INTO twin_messages (id, session_id, role, content) VALUES (?, ?, ?, ?)',
      args: [crypto.randomUUID(), sid, 'assistant', reply],
    })

    await db.execute({
      sql: 'UPDATE twins SET message_count = message_count + 1 WHERE id = ?',
      args: [twin.id],
    })

    return NextResponse.json({ reply, sessionId: sid })
  } catch (e) {
    console.error('Chat error:', e)
    return NextResponse.json({ error: 'Chat failed' }, { status: 500 })
  }
}
