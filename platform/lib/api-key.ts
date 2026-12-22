import { createCipheriv, createDecipheriv, createHash, hkdfSync, randomBytes } from 'node:crypto'
import { and, eq, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { apiKeys } from '@/lib/db/schema'

const KEY_FORMAT = /^fa_[a-zA-Z0-9_-]{43}$/
const CIPHER_PREFIX = 'v1:'

const digest = (key: string) => createHash('sha256').update(key).digest('hex')

/** Derive a 32-byte AES-256-GCM key for encrypting personal API keys at rest. */
function vaultSecret(): Buffer {
  const raw =
    process.env.API_KEY_ENCRYPTION_KEY ||
    process.env.BETTER_AUTH_SECRET ||
    (process.env.NODE_ENV !== 'production' ? 'dev-local-api-key-vault-secret' : '')
  if (!raw) throw new Error('BETTER_AUTH_SECRET or API_KEY_ENCRYPTION_KEY is required to encrypt API keys')
  return Buffer.from(hkdfSync('sha256', raw, 'frontend-arena-api-key-vault', 'aes-256-gcm-v1', 32))
}

function encryptKey(userId: string, plaintext: string): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', vaultSecret(), iv)
  cipher.setAAD(Buffer.from(userId, 'utf8'))
  const encrypted = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return `${CIPHER_PREFIX}${iv.toString('base64url')}.${tag.toString('base64url')}.${encrypted.toString('base64url')}`
}

function decryptKey(userId: string, encoded: string): string | null {
  if (!encoded.startsWith(CIPHER_PREFIX)) return null
  const parts = encoded.slice(CIPHER_PREFIX.length).split('.')
  if (parts.length !== 3) return null
  try {
    const [ivB64, tagB64, dataB64] = parts
    const iv = Buffer.from(ivB64, 'base64url')
    const tag = Buffer.from(tagB64, 'base64url')
    const data = Buffer.from(dataB64, 'base64url')
    if (iv.length !== 12 || tag.length !== 16 || data.length === 0) return null
    const decipher = createDecipheriv('aes-256-gcm', vaultSecret(), iv)
    decipher.setAAD(Buffer.from(userId, 'utf8'))
    decipher.setAuthTag(tag)
    const plaintext = Buffer.concat([decipher.update(data), decipher.final()]).toString('utf8')
    return KEY_FORMAT.test(plaintext) ? plaintext : null
  } catch {
    return null
  }
}

export type KeyInfo = {
  suffix: string
  createdAt: Date
  /** True when an encrypted copy is stored so the owner can reveal/copy it anytime. */
  stored: boolean
}

export async function getKeyInfo(userId: string): Promise<KeyInfo | null> {
  const [row] = await db
    .select({
      suffix: apiKeys.suffix,
      createdAt: apiKeys.createdAt,
      stored: sql<boolean>`${apiKeys.keyEncrypted} is not null`,
    })
    .from(apiKeys)
    .where(eq(apiKeys.userId, userId))
  return row ?? null
}

/** Decrypt and return the owner's stored API key, or null for legacy/missing keys. */
export async function getStoredKey(userId: string): Promise<string | null> {
  const [row] = await db
    .select({ keyEncrypted: apiKeys.keyEncrypted })
    .from(apiKeys)
    .where(eq(apiKeys.userId, userId))
  if (!row?.keyEncrypted) return null
  return decryptKey(userId, row.keyEncrypted)
}

// Match the key the user saw, so a stale tab can't replace a newer key.
export async function issueKey(userId: string, previousSuffix: string | null) {
  const key = `fa_${randomBytes(32).toString('base64url')}`
  const values = {
    keyHash: digest(key),
    keyEncrypted: encryptKey(userId, key),
    suffix: key.slice(-8),
    createdAt: new Date(),
  }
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
