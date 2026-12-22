import sharp from 'sharp'
import { readResultWithAccess } from '@/lib/result-access'

export const dynamic = 'force-dynamic'

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const res = await readResultWithAccess(Number((await context.params).id), 'thumbnail')
  const privateHeaders = { 'Cache-Control': 'private, no-store', 'Cross-Origin-Resource-Policy': 'same-origin' }
  if (!res || !Buffer.isBuffer(res.content)) return new Response(null, { status: 404, headers: privateHeaders })

  const format = new URL(request.url).searchParams.get('format')?.toLowerCase()
  const headers = res.isPublic
    ? {
        // Short, so an unlisted result's screenshot disappears soon after.
        'Cache-Control': 'public, max-age=300',
        'Cross-Origin-Resource-Policy': 'cross-origin',
      }
    : privateHeaders

  if (format === 'jpg' || format === 'jpeg') {
    const jpeg = await sharp(res.content).jpeg({ quality: 88, mozjpeg: true }).toBuffer()
    return new Response(new Uint8Array(jpeg), { headers: { ...headers, 'Content-Type': 'image/jpeg' } })
  }
  if (format === 'png') {
    const png = await sharp(res.content).png({ compressionLevel: 9 }).toBuffer()
    return new Response(new Uint8Array(png), { headers: { ...headers, 'Content-Type': 'image/png' } })
  }
  return new Response(new Uint8Array(res.content), { headers: { ...headers, 'Content-Type': 'image/webp' } })
}
