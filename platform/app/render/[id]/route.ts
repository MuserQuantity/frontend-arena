import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { prompts, results } from '@/lib/db/schema'
import { getViewer } from '@/lib/session'
import { injectStorageShim, sandboxedDocument } from '@/lib/sandbox'

export const dynamic = 'force-dynamic'

const notFound = () =>
  sandboxedDocument(
    '<!doctype html><meta charset="utf-8"><body style="font:14px system-ui;color:#71717a;display:grid;place-items:center;height:100vh;margin:0">结果不存在或无权查看</body>',
    404,
  )

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const id = Number((await context.params).id)
  if (!Number.isInteger(id) || id <= 0) return notFound()

  const [row] = await db
    .select({
      html: results.html,
      userId: results.userId,
      status: results.platformStatus,
      promptStatus: prompts.platformStatus,
    })
    .from(results)
    .innerJoin(prompts, eq(prompts.id, results.promptId))
    .where(eq(results.id, id))
    .limit(1)
  if (!row) return notFound()

  const isPublic = row.status === 'approved' && row.promptStatus === 'approved'
  if (!isPublic) {
    const viewer = await getViewer()
    if (!viewer || (viewer.id !== row.userId && viewer.role !== 'admin')) return notFound()
  }

  return sandboxedDocument(injectStorageShim(row.html))
}
