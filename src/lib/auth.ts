import { NextRequest } from 'next/server'
import jwt from 'jsonwebtoken'
import { db } from './db'

const JWT_SECRET =
  process.env.JWT_SECRET ||
  (process.env.NODE_ENV === 'development' ? 'dev-internet-twin-secret-change-me' : '')

export interface AuthUser {
  userId: string
  email: string
}

export function generateToken(userId: string, email: string): string {
  if (!JWT_SECRET) throw new Error('JWT_SECRET not configured')
  return jwt.sign({ userId, email, type: 'access' }, JWT_SECRET, { expiresIn: '30d' })
}

export async function verifyAuth(request: NextRequest): Promise<AuthUser | null> {
  if (!JWT_SECRET) return null
  const authHeader = request.headers.get('authorization')
  const token = authHeader?.replace('Bearer ', '')
  if (!token) return null

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: string; email: string; type?: string }
    if (decoded.type && decoded.type !== 'access') return null

    const user = await db.execute({
      sql: 'SELECT id FROM users WHERE id = ?',
      args: [decoded.userId],
    })
    if (!user.rows.length) return null
    return { userId: decoded.userId, email: decoded.email }
  } catch {
    return null
  }
}
