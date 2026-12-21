import { createHash, randomBytes } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { apiKeys } from '@/lib/db/schema'

const digest = (key: string) => createHash('sha256').update(key).digest('hex')

export async function getKeyInfo(userId: string) {
  const [row] = await db
    .select({ suffix: apiKeys.suffix, createdAt: apiKeys.createdAt })
    .from(apiKeys)
    .where(eq(apiKeys.userId, userId))
  return row ?? null
}

// Match the key the user saw, so a stale tab can't replace a newer key.
export async function issueKey(userId: string, previousSuffix: string | null) {
  const key = `fa_${randomBytes(32).toString('base64url')}`
  const values = { keyHash: digest(key), suffix: key.slice(-8), createdAt: new Date() }
  const changed =
    previousSuffix === null
      ? await db
          .insert(apiKeys)
          .values({ userId, ...values })
          .onConflictDoNothing()
          .returning({ id: apiKeys.userId })
      : await db
          .update(apiKeys)
          .set(values)
          .where(and(eq(apiKeys.userId, userId), eq(apiKeys.suffix, previousSuffix)))
          .returning({ id: apiKeys.userId })
  return changed.length ? key : null
}

export async function withApiKey(request: Request, handle: (userId: string) => Promise<Response>) {
  const key = /^Bearer (fa_[a-zA-Z0-9_-]{43})$/i.exec(request.headers.get('authorization') ?? '')?.[1]
  const [owner] = key
    ? await db
        .select({ id: apiKeys.userId })
        .from(apiKeys)
        .where(eq(apiKeys.keyHash, digest(key)))
    : []
  const response = owner
    ? await handle(owner.id)
    : Response.json({ error: '请提供有效的个人 API Key' }, { status: 401, headers: { 'WWW-Authenticate': 'Bearer' } })
  response.headers.set('Cache-Control', 'private, no-store')
  return response
}
