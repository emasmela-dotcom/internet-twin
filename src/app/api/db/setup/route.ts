import { NextResponse } from 'next/server'
import { initDatabase } from '@/lib/init-db'
import { db } from '@/lib/db'

export async function POST() {
  try {
    const probe = await db.execute({ sql: 'SELECT 1 as ok' })
    if (!probe.rows.length) {
      return NextResponse.json(
        { error: 'DATABASE_URL not configured' },
        { status: 503 }
      )
    }
    await initDatabase()
    return NextResponse.json({ ok: true, message: 'Database ready' })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: 'Setup failed' }, { status: 500 })
  }
}
