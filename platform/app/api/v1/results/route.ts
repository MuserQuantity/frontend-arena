import { withApiKey } from '@/lib/api-key'
import { MAX_RESULT_REQUEST_BYTES } from '@/lib/constants'
import { ReviewLimitError } from '@/lib/harness/run'
import { saveResult } from '@/lib/result-submission'
import { resultPageUrl } from '@/lib/share'

export const maxDuration = 120

export function POST(request: Request) {
  return withApiKey(request, async (userId) => {
    if (!/^multipart\/form-data;/i.test(request.headers.get('content-type') ?? '')) {
      return Response.json({ error: '请使用 multipart/form-data' }, { status: 415 })
    }
    const length = request.headers.get('content-length')
    if (!length) return Response.json({ error: '请提供 Content-Length' }, { status: 411 })
    if (Number(length) > MAX_RESULT_REQUEST_BYTES) {
      return Response.json({ error: '请求体不能超过 5 MB' }, { status: 413 })
    }
    const form = await request.formData().catch(() => null)
    if (!form) return Response.json({ error: '表单格式错误' }, { status: 400 })
    try {
      const result = await saveResult(userId, form)
      if (!result.ok) return Response.json(result, { status: 400 })
      return Response.json({ ...result, previewUrl: resultPageUrl(result.publicId) }, { status: 201 })
    } catch (error) {
      if (!(error instanceof ReviewLimitError)) throw error
      return Response.json({ ok: false, error: error.message }, { status: 429 })
    }
  })
}
