import { after } from 'next/server'
import { eq } from 'drizzle-orm'
import sharp from 'sharp'
import { z } from 'zod'
import { EFFORTS, MAX_HTML_BYTES, MAX_THUMBNAIL_BYTES } from '@/lib/constants'
import { db } from '@/lib/db'
import { models, prompts, results } from '@/lib/db/schema'
import { createReview, runReview } from '@/lib/harness/run'
import { PUBLIC_ID } from '@/lib/public-id'

// durationSec is a postgres integer; this storage bound is not a product time limit.
const MAX_STORED_DURATION_SEC = 2_147_483_647
const durationPart = z.coerce.number().int().min(0)
const resultSchema = z.object({
  // Older authenticated v1 scripts submit the integer returned by GET /prompts.
  promptId: z.union([z.string().regex(PUBLIC_ID), z.coerce.number().int().positive().max(2147483647)], {
    error: '请选择有效的提示词',
  }),
  modelId: z.string().min(1, '请选择模型').max(50),
  minutes: durationPart.max(Math.floor(MAX_STORED_DURATION_SEC / 60)).default(0),
  seconds: durationPart.max(59, '秒数需在 0-59 之间').default(0),
  effort: z.enum(EFFORTS, { message: '请选择思考强度' }),
  agent: z.string().trim().min(1, '请填写 Harness').max(80, 'Harness 最多 80 个字'),
  provider: z.string().trim().min(1, '请填写 Provider').max(80, 'Provider 最多 80 个字'),
  notes: z.string().trim().max(1000).default(''),
  submitToPlatform: z
    .enum(['on', 'true', 'false', ''])
    .optional()
    .transform((v) => v === 'true' || v === 'on'),
})

const fail = (error: string) => ({ ok: false as const, error })

async function makeThumbnail(file: File) {
  const input = Buffer.from(await file.arrayBuffer())
  // Reject non-raster content before invoking a decoder, regardless of the file name.
  const png = input.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))
  const jpeg = input[0] === 0xff && input[1] === 0xd8 && input[2] === 0xff
  const webp = input.toString('latin1', 0, 4) === 'RIFF' && input.toString('latin1', 8, 12) === 'WEBP'
  if (!png && !jpeg && !webp) return null
  return sharp(input, { limitInputPixels: 20_000_000 }).rotate().resize(640, 400).webp({ quality: 85 }).toBuffer()
}

// Both entry points authenticate the caller before reaching this non-action module.
// Throws ReviewLimitError when the caller has submitted too many reviews.
export async function saveResult(userId: string, form: FormData) {
  const parsed = resultSchema.safeParse(Object.fromEntries(form))
  if (!parsed.success) return fail(parsed.error.issues[0].message)
  const { promptId: reference, modelId, minutes, seconds, submitToPlatform, ...meta } = parsed.data
  const durationSec = minutes * 60 + seconds
  if (durationSec <= 0) return fail('请填写执行用时')
  if (durationSec > MAX_STORED_DURATION_SEC) return fail('执行用时超出可记录范围')

  const file = form.get('file')
  if (file instanceof File && file.size > MAX_HTML_BYTES) return fail('HTML 文件不能超过 2 MB')
  const html = file instanceof File && file.size ? await file.text() : form.get('html')
  if (typeof html !== 'string' || !html.trim()) return fail('请上传 HTML 文件或粘贴 HTML 代码')
  if (Buffer.byteLength(html) > MAX_HTML_BYTES) return fail('HTML 内容不能超过 2 MB')

  const [prompt] = await db
    .select({ id: prompts.id, ownerId: prompts.ownerId, status: prompts.platformStatus })
    .from(prompts)
    .where(typeof reference === 'string' ? eq(prompts.publicId, reference) : eq(prompts.id, reference))
  const listed = prompt?.status === 'approved'
  if (!prompt || (!listed && prompt.ownerId !== userId)) return fail('提示词不存在')
  if (submitToPlatform && !listed) return fail('只有已上架的平台提示词才能提交平台结果')
  const promptId = prompt.id

  const [model] = await db.select({ status: models.status }).from(models).where(eq(models.id, modelId))
  if (model?.status !== 'active') return fail('模型不可用，如需新模型请先提交新增申请')

  const image = form.get('thumbnail')
  let thumbnail = null
  if (image instanceof File && image.size) {
    if (image.size > MAX_THUMBNAIL_BYTES) return fail('缩略图不能超过 2 MB')
    thumbnail = await makeThumbnail(image).catch(() => null)
    if (!thumbnail) return fail('请上传有效的 PNG、JPEG 或 WebP 图片，最多 2000 万像素')
  } else if (image && (!(image instanceof File) || image.name)) {
    return fail('缩略图必须是非空图片文件')
  }

  const status = submitToPlatform ? 'pending' : 'none'
  const { id, publicId, reviewId } = await db.transaction(async (tx) => {
    const [row] = await tx
      .insert(results)
      .values({ userId, promptId, modelId, html, thumbnail, durationSec, ...meta, platformStatus: status })
      .returning({ id: results.id, publicId: results.publicId })
    const reviewId = submitToPlatform ? await createReview('result', row.id, userId, tx) : null
    return { ...row, reviewId }
  })
  if (reviewId) after(() => runReview(reviewId))
  return { ok: true as const, id, publicId, status }
}
