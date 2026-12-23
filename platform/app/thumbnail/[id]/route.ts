import sharp from 'sharp'
import { revalidateAsset } from '@/lib/asset-cache'
import { readResultWithAccess } from '@/lib/result-access'

export const dynamic = 'force-dynamic'

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const res = await readResultWithAccess((await context.params).id, 'thumbnail')
  const headers = new Headers({
    'Cache-Control': 'private, no-store',
    'Cross-Origin-Resource-Policy': 'same-origin',
    'X-Robots-Tag': 'noindex, noarchive',
  })
  if (!res || !Buffer.isBuffer(res.content)) return new Response(null, { status: 404, headers })

  const format = new URL(request.url).searchParams.get('format')?.toLowerCase()
  const jpeg = format === 'jpg' || format === 'jpeg'
  const type = jpeg ? 'jpeg' : format === 'png' ? 'png' : 'webp'
  if (res.isPublic) {
    headers.set('Cross-Origin-Resource-Policy', 'cross-origin')
    const cached = revalidateAsset(request, headers, type, res.content)
    if (cached) return cached
  }

  headers.set('Content-Type', `image/${type}`)
  let content = res.content
  if (jpeg) content = await sharp(content).jpeg({ quality: 88, mozjpeg: true }).toBuffer()
  if (type === 'png') content = await sharp(content).png({ compressionLevel: 9 }).toBuffer()
  return new Response(new Uint8Array(content), { headers })
}
