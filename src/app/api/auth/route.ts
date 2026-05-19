import { NextRequest, NextResponse } from 'next/server'
import bcrypt from 'bcryptjs'
import { db } from '@/lib/db'
import { generateToken } from '@/lib/auth'
import { initDatabase } from '@/lib/init-db'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const email = (body.email as string)?.trim().toLowerCase()
    const password = (body.password as string)?.trim()
    const action = body.action as string
    const displayName = (body.displayName as string)?.trim()

    if (!email || !password || !action) {
      return NextResponse.json({ error: 'Email, password, and action required' }, { status: 400 })
    }

    await initDatabase()

    if (action === 'signup') {
      const existing = await db.execute({
        sql: 'SELECT id FROM users WHERE LOWER(email) = ?',
        args: [email],
      })
      if (existing.rows.length) {
        return NextResponse.json({ error: 'Account already exists' }, { status: 400 })
      }

      const userId = crypto.randomUUID()
      const hash = await bcrypt.hash(password, 10)
      await db.execute({
        sql: 'INSERT INTO users (id, email, password_hash, display_name) VALUES (?, ?, ?, ?)',
        args: [userId, email, hash, displayName || email.split('@')[0]],
      })

      const token = generateToken(userId, email)
      return NextResponse.json({
        token,
        user: { id: userId, email, displayName: displayName || email.split('@')[0] },
      })
    }

    if (action === 'login') {
      const result = await db.execute({
        sql: 'SELECT id, email, password_hash, display_name FROM users WHERE LOWER(email) = ?',
        args: [email],
      })
      if (!result.rows.length) {
        return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
      }
      const user = result.rows[0]
      const ok = await bcrypt.compare(password, user.password_hash as string)
      if (!ok) {
        return NextResponse.json({ error: 'Invalid email or password' }, { status: 401 })
      }

      const token = generateToken(user.id as string, user.email as string)
      return NextResponse.json({
        token,
        user: {
          id: user.id,
          email: user.email,
          displayName: user.display_name,
        },
      })
    }

    return NextResponse.json({ error: 'Invalid action' }, { status: 400 })
  } catch (e) {
    console.error('Auth error:', e)
    return NextResponse.json({ error: 'Server error' }, { status: 500 })
  }
}
