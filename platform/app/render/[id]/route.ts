import { readResult } from '@/lib/result-access'
import { injectStorageShim, sandboxedDocument } from '@/lib/sandbox'

export const dynamic = 'force-dynamic'

const notFound = () =>
  sandboxedDocument(
    '<!doctype html><meta charset="utf-8"><body style="font:14px system-ui;color:#71717a;display:grid;place-items:center;height:100vh;margin:0">结果不存在或无权查看</body>',
    404,
  )

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  const html = await readResult(Number((await context.params).id), 'html')
  return typeof html === 'string' ? sandboxedDocument(injectStorageShim(html)) : notFound()
}
