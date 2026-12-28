'use server'

import { revalidatePath } from 'next/cache'
import { and, eq } from 'drizzle-orm'
import { getStoredKey, issueKey } from '@/lib/api-key'
import { db } from '@/lib/db'
import { apiKeys } from '@/lib/db/schema'
import { requireViewer } from '@/lib/session'
import { localizeUserMessage } from '@/lib/i18n/server'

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
  return { ok: false as const, error: await localizeUserMessage('密钥状态已变化，请刷新后重试') }
}

/** Return the signed-in user's own stored API key (decrypted on demand, never embedded in SSR HTML). */
export async function revealApiKey() {
  const viewer = await requireViewer()
  const key = await getStoredKey(viewer.id)
  if (!key) {
    return { ok: false as const, error: await localizeUserMessage('当前没有可查看的 API Key，请先生成或轮换一次密钥') }
  }
  return { ok: true as const, key }
}

function success(key: string | null) {
  revalidatePath('/me')
  revalidatePath('/api')
  revalidatePath('/')
  return { ok: true as const, key }
}
