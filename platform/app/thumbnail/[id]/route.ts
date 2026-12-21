import { readResult } from '@/lib/result-access'

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const image = await readResult(Number((await context.params).id), 'thumbnail')
  const headers = { 'Cache-Control': 'private, no-store', 'Cross-Origin-Resource-Policy': 'same-origin' }
  if (!Buffer.isBuffer(image)) return new Response(null, { status: 404, headers })
  return new Response(new Uint8Array(image), { headers: { ...headers, 'Content-Type': 'image/webp' } })
}
