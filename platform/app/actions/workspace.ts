'use server'

import { after } from 'next/server'
import { revalidatePath } from 'next/cache'
import { and, eq, inArray } from 'drizzle-orm'
import { z } from 'zod'
import { EDITABLE_PROMPT_STATUSES, OPEN_REVIEW_STATUSES } from '@/lib/constants'
import { db } from '@/lib/db'
import { modelRequests, prompts, results, reviews } from '@/lib/db/schema'
import { AuthError, requireViewer } from '@/lib/session'
import { localizeUserMessage } from '@/lib/i18n/server'
import { saveResult } from '@/lib/result-submission'
import { promptBodySchema, promptCategorySchema } from '@/lib/prompt-input'
import {
  applyTargetStatus,
  createReview,
  lockCurrentPrompt,
  logEvent,
  ReviewLimitError,
  reviewTargetColumns,
  runReview,
} from '@/lib/harness/run'

export type ActionResult = { ok: true; message?: string } | { ok: false; error: string }

async function fail(error: unknown): Promise<ActionResult> {
  if (error instanceof AuthError || error instanceof ReviewLimitError) {
    return { ok: false, error: await localizeUserMessage(error.message) }
  }
  if (error instanceof z.ZodError) {
    return { ok: false, error: await localizeUserMessage(error.issues[0]?.message ?? '输入有误') }
  }
  if (error instanceof UserFacingError) return { ok: false, error: await localizeUserMessage(error.message) }
  console.error('[workspace]', error)
  return { ok: false, error: await localizeUserMessage('操作失败，请稍后再试') }
}

async function success(message: string): Promise<ActionResult> {
  return { ok: true, message: await localizeUserMessage(message) }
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
  body: promptBodySchema,
  category: promptCategorySchema,
  submitToPlatform: checkbox,
})

export async function savePrompt(formData: FormData): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    const input = await promptSchema.parseAsync({
      id: formData.get('id') || undefined,
      title: formData.get('title'),
      summary: formData.get('summary') ?? '',
      body: formData.get('body'),
      category: formData.get('category'),
      submitToPlatform: formData.get('submitToPlatform'),
    })
    const values = {
      title: input.title,
      summary: input.summary || input.title,
      body: input.body,
      category: input.category,
      updatedAt: new Date(),
    }

    const reviewId = await db.transaction(async (tx) => {
      let promptId: number
      if (input.id) {
        const [existing] = await tx
          .select({ status: prompts.platformStatus })
          .from(prompts)
          .where(and(eq(prompts.id, input.id), eq(prompts.ownerId, viewer.id)))
          .limit(1)
          .for('update')
        if (!existing) throw new UserFacingError('提示词不存在')
        if (!EDITABLE_PROMPT_STATUSES.includes(existing.status)) {
          throw new UserFacingError('已上架或审核中的提示词不能修改，请先撤回或联系管理员')
        }
        // An admin may restore the previously public version, never a subsequent private edit.
        await tx
          .update(prompts)
          .set({ ...values, platformStatus: 'none' })
          .where(eq(prompts.id, input.id))
        promptId = input.id
      } else {
        const [row] = await tx
          .insert(prompts)
          .values({ ...values, ownerId: viewer.id, platformStatus: 'none' })
          .returning({ id: prompts.id })
        promptId = row.id
      }

      if (!input.submitToPlatform) return null
      await tx
        .update(prompts)
        .set({ platformStatus: 'pending' })
        .where(eq(prompts.id, promptId))
      return createReview('prompt', promptId, viewer.id, tx)
    })
    if (reviewId) scheduleReview(reviewId)
    refresh()
    return success(input.submitToPlatform ? '已保存并提交平台审核' : '已保存到个人提示词')
  } catch (error) {
    return fail(error)
  }
}

export async function requestPromptListing(promptId: number): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    const reviewId = await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(prompts)
        .set({ platformStatus: 'pending', updatedAt: new Date() })
        .where(
          and(
            eq(prompts.id, promptId),
            eq(prompts.ownerId, viewer.id),
            inArray(prompts.platformStatus, [...EDITABLE_PROMPT_STATUSES]),
          ),
        )
        .returning({ id: prompts.id })
      if (!updated) throw new UserFacingError('当前状态不能申请上架')
      return createReview('prompt', promptId, viewer.id, tx)
    })
    scheduleReview(reviewId)
    refresh()
    return success('已提交平台审核')
  } catch (error) {
    return fail(error)
  }
}

export async function deletePrompt(promptId: number): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    await db.transaction(async (tx) => {
      const [existing] = await tx
        .select({ status: prompts.platformStatus })
        .from(prompts)
        .where(and(eq(prompts.id, promptId), eq(prompts.ownerId, viewer.id)))
        .for('update')
      if (!existing) throw new UserFacingError('提示词不存在')
      if (existing.status === 'approved') {
        throw new UserFacingError('已上架的提示词需由管理员下架后才能删除')
      }
      await tx
        .update(reviews)
        .set({ status: 'withdrawn', updatedAt: new Date() })
        .where(
          and(
            eq(reviews.kind, 'prompt'),
            eq(reviews.targetId, promptId),
            inArray(reviews.status, [...OPEN_REVIEW_STATUSES]),
          ),
        )
      await tx.delete(results).where(and(eq(results.promptId, promptId), eq(results.userId, viewer.id)))
      await tx.delete(prompts).where(and(eq(prompts.id, promptId), eq(prompts.ownerId, viewer.id)))
    })
    refresh()
    return success('提示词已删除')
  } catch (error) {
    return fail(error)
  }
}

export async function submitResult(formData: FormData): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    const result = await saveResult(viewer.id, formData)
    if (!result.ok) return { ok: false, error: await localizeUserMessage(result.error) }
    refresh()
    return success(result.status === 'pending' ? '结果已提交，正在审核' : '结果已保存到个人空间')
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
    const reviewId = await db.transaction(async (tx) => {
      await tx
        .update(results)
        .set({ platformStatus: 'pending', updatedAt: new Date() })
        .where(eq(results.id, resultId))
      return createReview('result', resultId, viewer.id, tx)
    })
    scheduleReview(reviewId)
    refresh()
    return success('已提交平台审核')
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
    return success('结果已删除')
  } catch (error) {
    return fail(error)
  }
}

export async function withdrawReview(reviewId: number): Promise<ActionResult> {
  try {
    const viewer = await requireViewer()
    await db.transaction(async (tx) => {
      const owned = and(eq(reviews.id, reviewId), eq(reviews.userId, viewer.id))
      const [row] = await tx.select(reviewTargetColumns).from(reviews).where(owned)
      if (!row || !['queued', 'needs_human'].includes(row.status)) throw new UserFacingError('当前状态不能撤回')
      // Retire a stale application without withdrawing the user's newer submission.
      const current = row.kind !== 'prompt' || (await lockCurrentPrompt(tx, row))
      const [changed] = await tx
        .update(reviews)
        .set({ status: 'withdrawn', updatedAt: new Date() })
        .where(and(owned, eq(reviews.status, row.status)))
        .returning({ id: reviews.id })
      if (!changed) throw new UserFacingError('审核状态已变化，请刷新后重试')
      if (current) await applyTargetStatus(row.kind, row.targetId, 'withdrawn', tx)
      await logEvent(reviewId, viewer.id, 'withdrawn', '', tx)
    })
    refresh()
    return success('已撤回')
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
    const reviewId = await db.transaction(async (tx) => {
      const [row] = await tx
        .insert(modelRequests)
        .values({ ...input, userId: viewer.id })
        .returning({ id: modelRequests.id })
      return createReview('model', row.id, viewer.id, tx)
    })
    scheduleReview(reviewId)
    refresh()
    return success('申请已提交，AI 预审后由管理员确认')
  } catch (error) {
    return fail(error)
  }
}
