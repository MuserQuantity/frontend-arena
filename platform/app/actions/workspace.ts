'use server'

import { after } from 'next/server'
import { revalidatePath } from 'next/cache'
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@/lib/db'
import { modelRequests, models, prompts, results, reviews } from '@/lib/db/schema'
import { AuthError, requireViewer } from '@/lib/session'
import { CATEGORIES, EFFORTS, MAX_HTML_BYTES } from '@/lib/constants'
import { getHarnessSettings } from '@/lib/harness/settings'
import { applyTargetStatus, createReview, logEvent, runReview } from '@/lib/harness/run'

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string }

function fail(error: unknown): ActionResult {
  if (error instanceof AuthError) return { ok: false, error: error.message }
  if (error instanceof z.ZodError) return { ok: false, error: error.issues[0]?.message ?? '输入有误' }
  if (error instanceof UserFacingError) return { ok: false, error: error.message }
  console.error('[workspace]', error)
  return { ok: false, error: '操作失败，请稍后再试' }
}

class UserFacingError extends Error {}

function refresh() {
  revalidatePath('/', 'layout')
}

function scheduleReview(reviewId: number) {
  after(() => runReview(reviewId))
}

const checkbox = z
  .union([z.literal('on'), z.literal('true'), z.literal(''), z.null()])
  .transform((v) => v === 'on' || v === 'true')

const promptSchema = z.object({
  id: z.coerce.number().int().positive().optional(),
  title: z.string().trim().min(2, '标题至少 2 个字').max(80, '标题最多 80 个字'),
  summary: z.string().trim().max(200, '简介最多 200 个字'),
  body: z.string().trim().min(10, '提示词正文太短').max(20000, '提示词正文过长'),
  category: z.enum(CATEGORIES, { message: '请选择分类' }),
  timeLimitSec: z.coerce.number().int().min(60, '时限至少 1 分钟'),
  submitToPlatform: checkbox,
})

export async function savePrompt(formData: FormData): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    const input = promptSchema.parse({
      id: formData.get('id') || undefined,
      title: formData.get('title'),
      summary: formData.get('summary') ?? '',
      body: formData.get('body'),
      category: formData.get('category'),
      timeLimitSec: formData.get('timeLimitSec'),
      submitToPlatform: formData.get('submitToPlatform'),
    })
    const settings = await getHarnessSettings()
    if (input.timeLimitSec > settings.maxTimeLimitSec) {
      throw new UserFacingError(`执行时限不能超过 ${Math.round(settings.maxTimeLimitSec / 60)} 分钟`)
    }
    const values = {
      title: input.title,
      summary: input.summary || input.title,
      body: input.body,
      category: input.category,
      timeLimitSec: input.timeLimitSec,
      updatedAt: new Date(),
    }

    let promptId: number
    if (input.id) {
      const [existing] = await db
        .select({ status: prompts.platformStatus })
        .from(prompts)
        .where(and(eq(prompts.id, input.id), eq(prompts.ownerId, viewer.id)))
        .limit(1)
      if (!existing) throw new UserFacingError('提示词不存在')
      if (existing.status === 'approved' || existing.status === 'pending') {
        throw new UserFacingError('已上架或审核中的提示词不能修改，请先撤回或联系管理员')
      }
      await db.update(prompts).set(values).where(eq(prompts.id, input.id))
      promptId = input.id
    } else {
      const [row] = await db
        .insert(prompts)
        .values({ ...values, ownerId: viewer.id, platformStatus: 'none' })
        .returning({ id: prompts.id })
      promptId = row.id
    }

    if (input.submitToPlatform) {
      await db
        .update(prompts)
        .set({ platformStatus: 'pending' })
        .where(eq(prompts.id, promptId))
      scheduleReview(await createReview('prompt', promptId, viewer.id))
    }
    refresh()
    return {
      ok: true,
      message: input.submitToPlatform ? '已保存并提交平台审核' : '已保存到个人提示词',
    }
  } catch (error) {
    return fail(error)
  }
}

export async function requestPromptListing(promptId: number): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    const [updated] = await db
      .update(prompts)
      .set({ platformStatus: 'pending', updatedAt: new Date() })
      .where(
        and(
          eq(prompts.id, promptId),
          eq(prompts.ownerId, viewer.id),
          inArray(prompts.platformStatus, ['none', 'rejected']),
        ),
      )
      .returning({ id: prompts.id })
    if (!updated) throw new UserFacingError('当前状态不能申请上架')
    scheduleReview(await createReview('prompt', promptId, viewer.id))
    refresh()
    return { ok: true, message: '已提交平台审核' }
  } catch (error) {
    return fail(error)
  }
}

export async function deletePrompt(promptId: number): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    const [existing] = await db
      .select({ status: prompts.platformStatus })
      .from(prompts)
      .where(and(eq(prompts.id, promptId), eq(prompts.ownerId, viewer.id)))
      .limit(1)
    if (!existing) throw new UserFacingError('提示词不存在')
    if (existing.status === 'approved') {
      throw new UserFacingError('已上架的提示词需由管理员下架后才能删除')
    }
    await db
      .update(reviews)
      .set({ status: 'withdrawn', updatedAt: new Date() })
      .where(
        and(
          eq(reviews.kind, 'prompt'),
          eq(reviews.targetId, promptId),
          inArray(reviews.status, ['queued', 'needs_human']),
        ),
      )
    await db.delete(results).where(and(eq(results.promptId, promptId), eq(results.userId, viewer.id)))
    await db.delete(prompts).where(and(eq(prompts.id, promptId), eq(prompts.ownerId, viewer.id)))
    refresh()
    return { ok: true, message: '提示词已删除' }
  } catch (error) {
    return fail(error)
  }
}

const durationPart = z.coerce.number().int().min(0)

const resultSchema = z.object({
  promptId: z.coerce.number().int().positive(),
  modelId: z.string().min(1, '请选择模型'),
  minutes: durationPart.max(24 * 60),
  seconds: durationPart.max(59, '秒数需在 0-59 之间'),
  effort: z.enum(EFFORTS, { message: '请选择思考强度' }),
  agent: z.string().trim().min(1, '请填写 Harness').max(80, 'Harness 最多 80 个字'),
  provider: z.string().trim().min(1, '请填写 Provider').max(80, 'Provider 最多 80 个字'),
  notes: z.string().trim().max(1000),
  submitToPlatform: checkbox,
})

export async function submitResult(formData: FormData): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    const input = resultSchema.parse({
      promptId: formData.get('promptId'),
      modelId: formData.get('modelId'),
      minutes: formData.get('minutes') || 0,
      seconds: formData.get('seconds') || 0,
      effort: formData.get('effort'),
      agent: formData.get('agent') ?? '',
      provider: formData.get('provider') ?? '',
      notes: formData.get('notes') ?? '',
      submitToPlatform: formData.get('submitToPlatform'),
    })
    const durationSec = input.minutes * 60 + input.seconds
    if (durationSec <= 0) throw new UserFacingError('请填写执行用时')

    const file = formData.get('file')
    const pasted = formData.get('html')
    let html = ''
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_HTML_BYTES) throw new UserFacingError('HTML 文件不能超过 2 MB')
      html = await file.text()
    } else if (typeof pasted === 'string') {
      html = pasted
    }
    if (!html.trim()) throw new UserFacingError('请上传 HTML 文件或粘贴 HTML 代码')
    if (new TextEncoder().encode(html).length > MAX_HTML_BYTES) {
      throw new UserFacingError('HTML 内容不能超过 2 MB')
    }

    const [prompt] = await db
      .select({ ownerId: prompts.ownerId, status: prompts.platformStatus })
      .from(prompts)
      .where(eq(prompts.id, input.promptId))
      .limit(1)
    const isOwner = prompt?.ownerId === viewer.id
    const isListed = prompt?.status === 'approved'
    if (!prompt || (!isOwner && !isListed)) throw new UserFacingError('提示词不存在')
    if (input.submitToPlatform && !isListed) {
      throw new UserFacingError('只有已上架的平台提示词才能提交平台结果')
    }

    const [model] = await db
      .select({ status: models.status })
      .from(models)
      .where(eq(models.id, input.modelId))
      .limit(1)
    if (!model || model.status !== 'active') {
      throw new UserFacingError('模型不可用，如需新模型请先提交新增申请')
    }

    const [row] = await db
      .insert(results)
      .values({
        userId: viewer.id,
        promptId: input.promptId,
        modelId: input.modelId,
        html,
        durationSec,
        effort: input.effort,
        agent: input.agent,
        provider: input.provider,
        notes: input.notes,
        platformStatus: input.submitToPlatform ? 'pending' : 'none',
      })
      .returning({ id: results.id })

    if (input.submitToPlatform) {
      scheduleReview(await createReview('result', row.id, viewer.id))
    }
    refresh()
    return {
      ok: true,
      message: input.submitToPlatform ? '结果已提交，AI 正在审核' : '结果已保存到个人空间',
    }
  } catch (error) {
    return fail(error)
  }
}

export async function requestResultListing(resultId: number): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    const [row] = await db
      .select({ status: results.platformStatus, promptStatus: prompts.platformStatus })
      .from(results)
      .innerJoin(prompts, eq(prompts.id, results.promptId))
      .where(and(eq(results.id, resultId), eq(results.userId, viewer.id)))
      .limit(1)
    if (!row) throw new UserFacingError('结果不存在')
    if (row.promptStatus !== 'approved') {
      throw new UserFacingError('对应提示词尚未上架，请先申请提示词上架')
    }
    if (row.status !== 'none' && row.status !== 'rejected') {
      throw new UserFacingError('当前状态不能申请上架')
    }
    await db
      .update(results)
      .set({ platformStatus: 'pending', updatedAt: new Date() })
      .where(eq(results.id, resultId))
    scheduleReview(await createReview('result', resultId, viewer.id))
    refresh()
    return { ok: true, message: '已提交平台审核' }
  } catch (error) {
    return fail(error)
  }
}

export async function deleteResult(resultId: number): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    const [row] = await db
      .select({ status: results.platformStatus })
      .from(results)
      .where(and(eq(results.id, resultId), eq(results.userId, viewer.id)))
      .limit(1)
    if (!row) throw new UserFacingError('结果不存在')
    if (row.status === 'approved') throw new UserFacingError('已上架的结果需由管理员下架后才能删除')
    await db
      .update(reviews)
      .set({ status: 'withdrawn', updatedAt: new Date() })
      .where(
        and(
          eq(reviews.kind, 'result'),
          eq(reviews.targetId, resultId),
          inArray(reviews.status, ['queued', 'needs_human']),
        ),
      )
    await db.delete(results).where(and(eq(results.id, resultId), eq(results.userId, viewer.id)))
    refresh()
    return { ok: true, message: '结果已删除' }
  } catch (error) {
    return fail(error)
  }
}

export async function withdrawReview(reviewId: number): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    const [row] = await db
      .update(reviews)
      .set({ status: 'withdrawn', updatedAt: new Date() })
      .where(
        and(
          eq(reviews.id, reviewId),
          eq(reviews.userId, viewer.id),
          inArray(reviews.status, ['queued', 'needs_human']),
        ),
      )
      .returning({ kind: reviews.kind, targetId: reviews.targetId })
    if (!row) throw new UserFacingError('当前状态不能撤回')
    await applyTargetStatus(row.kind, row.targetId, 'withdrawn')
    await logEvent(reviewId, viewer.id, 'withdrawn')
    refresh()
    return { ok: true, message: '已撤回' }
  } catch (error) {
    return fail(error)
  }
}

const modelRequestSchema = z.object({
  name: z.string().trim().min(2, '请填写模型名称').max(60),
  vendor: z.string().trim().max(40),
  url: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || /^https?:\/\/\S+$/i.test(v), '链接需以 http(s):// 开头'),
  note: z.string().trim().max(500),
})

export async function requestModel(formData: FormData): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    const input = modelRequestSchema.parse({
      name: formData.get('name'),
      vendor: formData.get('vendor') ?? '',
      url: formData.get('url') ?? '',
      note: formData.get('note') ?? '',
    })
    const [row] = await db
      .insert(modelRequests)
      .values({ ...input, userId: viewer.id })
      .returning({ id: modelRequests.id })
    scheduleReview(await createReview('model', row.id, viewer.id))
    refresh()
    return { ok: true, message: '申请已提交，AI 预审后由管理员确认' }
  } catch (error) {
    return fail(error)
  }
}
