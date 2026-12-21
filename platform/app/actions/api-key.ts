'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { issueKey } from '@/lib/api-key'
import { db } from '@/lib/db'
import { apiKeys } from '@/lib/db/schema'
import { requireViewer } from '@/lib/session'

export async function changeApiKey(action: 'create' | 'rotate' | 'revoke', suffix: string | null) {
  const viewer = await requireViewer()
  if (action === 'create' && suffix === null) {
    const key = await issueKey(viewer.id, null)
    if (key) return success(key)
  } else if (typeof suffix === 'string' && /^[\w-]{8}$/.test(suffix)) {
    if (action === 'rotate') {
      const key = await issueKey(viewer.id, suffix)
      if (key) return success(key)
    } else if (action === 'revoke') {
      const removed = await db
        .delete(apiKeys)
        .where(and(eq(apiKeys.userId, viewer.id), eq(apiKeys.suffix, suffix)))
        .returning({ id: apiKeys.userId })
      if (removed.length) return success(null)
    }
  }
  return { ok: false as const, error: '密钥状态已变化，请刷新后重试' }
}

function success(key: string | null) {
  revalidatePath('/me')
  return { ok: true as const, key }
}
