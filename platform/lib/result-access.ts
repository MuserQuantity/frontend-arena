import { eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { prompts, results } from '@/lib/db/schema'
import { getViewer } from '@/lib/session'

/** HTML and screenshots have identical visibility, but only read the requested payload. */
export async function readResult(id: number, field: 'html' | 'thumbnail') {
  if (!Number.isInteger(id) || id <= 0 || id > 2147483647) return null
  const [row] = await db
    .select({
      content: results[field],
      userId: results.userId,
      status: results.platformStatus,
      promptStatus: prompts.platformStatus,
    })
    .from(results)
    .innerJoin(prompts, eq(prompts.id, results.promptId))
    .where(eq(results.id, id))
  if (!row) return null
  if (row.status !== 'approved' || row.promptStatus !== 'approved') {
    const viewer = await getViewer()
    if (!viewer || (viewer.id !== row.userId && viewer.role !== 'admin')) return null
  }
  return row.content
}
