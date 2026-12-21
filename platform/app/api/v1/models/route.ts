import { withApiKey } from '@/lib/api-key'
import { getActiveModels } from '@/lib/data'

export function GET(request: Request) {
  return withApiKey(request, async () => Response.json({ data: await getActiveModels() }))
}
