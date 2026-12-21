import { withApiKey } from '@/lib/api-key'
import { getSubmitPrompts } from '@/lib/data'

export function GET(request: Request) {
  return withApiKey(request, async (userId) => Response.json({ data: await getSubmitPrompts(userId, true) }))
}
