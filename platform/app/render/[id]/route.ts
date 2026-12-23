import { revalidateAsset } from '@/lib/asset-cache'
import { readRenderPayload } from '@/lib/result-access'
import { injectShareMeta, injectStorageShim, sandboxedDocument } from '@/lib/sandbox'
import { formatResultShareMeta } from '@/lib/share'

export const dynamic = 'force-dynamic'

const notFound = () =>
  sandboxedDocument(
    '<!doctype html><meta charset="utf-8"><body style="font:14px system-ui;color:#71717a;display:grid;place-items:center;height:100vh;margin:0">结果不存在或无权查看</body>',
    404,
  )

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  const payload = await readRenderPayload((await context.params).id)
  if (!payload || typeof payload.html !== 'string') return notFound()
  let html = injectStorageShim(payload.html)
  if (payload.isPublic) {
    html = injectShareMeta(html, formatResultShareMeta(payload.shareInput))
  }
  const document = sandboxedDocument(html)
  if (payload.isPublic) {
    const cached = revalidateAsset(request, document.headers, 'html', html)
    if (cached) return cached
  }
  return document
}
