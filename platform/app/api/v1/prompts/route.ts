import { withApiKey } from '@/lib/api-key'
import { getSubmitPrompts } from '@/lib/data'
import { PUBLIC_ID } from '@/lib/public-id'

export function GET(request: Request) {
  return withApiKey(request, async (userId) => {
    const publicId = new URL(request.url).searchParams.get('publicId')
    if (publicId !== null && !PUBLIC_ID.test(publicId)) {
      return Response.json({ error: '请提供完整的 publicId' }, { status: 400 })
    }
    return Response.json({ data: await getSubmitPrompts(userId, publicId ?? undefined) })
  })
}
