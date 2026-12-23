import { BOARD_BATCH_SIZE } from '@/lib/constants'
import { getPlatformResults } from '@/lib/data'
import { PUBLIC_ID } from '@/lib/public-id'

export async function GET(request: Request) {
  const ids = new URL(request.url).searchParams.getAll('prompt')
  if (!ids.length || ids.length > BOARD_BATCH_SIZE || ids.some((id) => !PUBLIC_ID.test(id))) {
    return new Response(null, { status: 400 })
  }
  return Response.json(await getPlatformResults(ids), {
    headers: { 'Cache-Control': 'private, no-store', 'X-Robots-Tag': 'noindex' },
  })
}
