import { and, eq } from 'drizzle-orm'
import { db } from '@/lib/db'
import { prompts } from '@/lib/db/schema'
import { PUBLIC_ID } from '@/lib/public-id'

/** The public disclosure on the board. Personal drafts never use this route. */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const headers = { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex, noarchive' }
  if (!PUBLIC_ID.test(id)) return new Response(null, { status: 404, headers })
  const [row] = await db
    .select({ body: prompts.body })
    .from(prompts)
    .where(and(eq(prompts.publicId, id), eq(prompts.platformStatus, 'approved')))
  return row ? Response.json(row, { headers }) : new Response(null, { status: 404, headers })
}
