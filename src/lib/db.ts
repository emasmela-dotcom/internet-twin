import { neon } from '@neondatabase/serverless'

let sqlClient: ReturnType<typeof neon> | null = null

function getClient() {
  if (sqlClient) return sqlClient
  const rawUrl = process.env.DATABASE_URL || process.env.NEON_DATABASE_URL || ''
  const databaseUrl = rawUrl.trim().replace(/^['"]+|['"]+$/g, '')
  if (!databaseUrl.startsWith('postgresql://') && !databaseUrl.startsWith('postgres://')) {
    return null
  }
  sqlClient = neon(databaseUrl)
  return sqlClient
}

interface DbInterface {
  execute: (query: { sql: string; args?: unknown[] }) => Promise<{ rows: Record<string, unknown>[] }>
}

export const db: DbInterface = {
  execute: async (query) => {
    const client = getClient()
    if (!client) return { rows: [] }

    let sqlQuery = query.sql
    const args = query.args || []
    if (args.length > 0) {
      let i = 1
      sqlQuery = sqlQuery.replace(/\?/g, () => `$${i++}`)
    }

    let result: unknown
    if (args.length === 0) {
      const t = Object.assign([sqlQuery], { raw: [sqlQuery] }) as TemplateStringsArray
      result = await client(t)
    } else {
      const parts: string[] = []
      const values: unknown[] = []
      let text = sqlQuery
      let idx = 1
      while (text.includes(`$${idx}`)) {
        const ph = `$${idx}`
        const pos = text.indexOf(ph)
        parts.push(text.substring(0, pos))
        values.push(args[idx - 1])
        text = text.substring(pos + ph.length)
        idx++
      }
      parts.push(text)
      const t = Object.assign([...parts], { raw: [...parts] }) as TemplateStringsArray
      result = await client(t, ...values)
    }

    return { rows: Array.isArray(result) ? (result as Record<string, unknown>[]) : [] }
  },
}
