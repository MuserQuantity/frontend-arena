'use server'

import { after } from 'next/server'
import { revalidatePath } from 'next/cache'
import { and, eq, notInArray, sql } from 'drizzle-orm'
import { z } from 'zod'
import { unlistedPromptFilter } from '@/lib/data'
import { db } from '@/lib/db'
import { modelRequests, models, prompts, results, reviews, user } from '@/lib/db/schema'
import { AuthError, requireAdmin } from '@/lib/session'
import { promptBodySchema, promptCategorySchema, promptTimeLimitSchema } from '@/lib/prompt-input'
import { harnessSettingsSchema, saveHarnessSettings } from '@/lib/harness/settings'
import { applyTargetStatus, lockCurrentPrompt, logEvent, reviewTargetColumns, runReview } from '@/lib/harness/run'
import type { ActionResult } from './workspace'

class UserFacingError extends Error {}

function fail(error: unknown): ActionResult {
  if (error instanceof AuthError || error instanceof UserFacingError) {
    return { ok: false, error: error.message }
  }
  if (error instanceof z.ZodError) return { ok: false, error: error.issues[0]?.message ?? '输入有误' }
  console.error('[admin]', error)
  return { ok: false, error: '操作失败，请稍后再试' }
}

function refresh() {
  revalidatePath('/', 'layout')
}

const decisionSchema = z.object({
  reviewId: z.number().int().positive(),
  decision: z.enum(['approved', 'rejected']),
  note: z.string().trim().max(1000),
})

async function changeReview(reviewId: number, actor: string, status: 'approved' | 'rejected' | 'queued', note = '') {
  await db.transaction(async (tx) => {
    const [row] = await tx.select(reviewTargetColumns).from(reviews).where(eq(reviews.id, reviewId))
    if (!row) throw new UserFacingError('审核单不存在')
    if (row.status === 'withdrawn') throw new UserFacingError('提交者已撤回')
    if (row.kind === 'model' && status === 'approved') {
      throw new UserFacingError('通过新增模型需要先填写模型信息')
    }
    if (row.kind === 'model' && row.status === 'approved') {
      throw new UserFacingError('模型已上线，如需下线请在「模型」页停用')
    }
    if (status === 'queued' && row.status === 'ai_reviewing') throw new UserFacingError('正在审核中')

    if (row.kind === 'prompt' && !(await lockCurrentPrompt(tx, row))) {
      throw new UserFacingError('提示词已下架、修改或重新送审，此审核单已失效')
    }

    const now = new Date()
    const [changed] = await tx
      .update(reviews)
      .set({
        status,
        updatedAt: now,
        ...(status !== 'queued' && { decidedBy: actor, reviewNote: note, decidedAt: now }),
      })
      .where(and(eq(reviews.id, reviewId), eq(reviews.status, row.status)))
      .returning({ id: reviews.id })
    if (!changed) throw new UserFacingError('审核状态已变化，请刷新后重试')
    await applyTargetStatus(row.kind, row.targetId, status, tx)
    await logEvent(reviewId, actor, status === 'queued' ? 'rerun' : status, note, tx)
  })
}

export async function decideReview(
  reviewId: number,
  decision: 'approved' | 'rejected',
  note: string,
): Promise<ActionResult> {
  try {
    const admin = await requireAdmin()
    const input = decisionSchema.parse({ reviewId, decision, note })
    await changeReview(input.reviewId, admin.id, input.decision, input.note)
    refresh()
    return { ok: true, message: input.decision === 'approved' ? '已通过' : '已拒绝' }
  } catch (error) {
    return fail(error)
  }
}

export async function rerunReview(reviewId: number): Promise<ActionResult> {
  try {
    const admin = await requireAdmin()
    await changeReview(z.int().positive().parse(reviewId), admin.id, 'queued')
    after(() => runReview(reviewId))
    refresh()
    return { ok: true, message: '已重新提交 AI 审核' }
  } catch (error) {
    return fail(error)
  }
}

const modelSchema = z.object({
  id: z
    .string()
    .trim()
    .regex(/^[a-z0-9][a-z0-9-]{1,48}$/, 'ID 只能包含小写字母、数字和连字符'),
  name: z.string().trim().min(2).max(60),
  vendor: z.string().trim().max(40),
  icon: z.string().trim().max(20),
  color: z.string().trim().regex(/^#[0-9a-fA-F]{6}$/, '颜色需为 #RRGGBB'),
  releaseDate: z.string().trim().refine(
    (date) => !date || /^\d{4}(-(0[1-9]|1[0-2]))?$/.test(date) || z.iso.date().safeParse(date).success,
    '请填写有效的发布日期（YYYY-MM-DD），日期不详可只填年月、年份或留空',
  ),
  description: z.string().trim().max(400),
  status: z.enum(['active', 'hidden']),
  sortOrder: z.coerce.number().int().min(0).max(100000),
})

function parseModel(formData: FormData) {
  return modelSchema.parse({
    id: formData.get('id'),
    name: formData.get('name'),
    vendor: formData.get('vendor') ?? '',
    icon: formData.get('icon') ?? '',
    color: formData.get('color'),
    releaseDate: formData.get('releaseDate') ?? '',
    description: formData.get('description') ?? '',
    status: formData.get('status') ?? 'active',
    sortOrder: formData.get('sortOrder') ?? 0,
  })
}

export async function saveModel(formData: FormData): Promise<ActionResult> {
  try {
    await requireAdmin()
    const input = parseModel(formData)
    const isNew = formData.get('mode') === 'create'
    if (isNew) {
      const [exists] = await db.select({ id: models.id }).from(models).where(eq(models.id, input.id))
      if (exists) throw new UserFacingError('该模型 ID 已存在')
      await db.insert(models).values(input)
    } else {
      const { id, ...rest } = input
      await db.update(models).set(rest).where(eq(models.id, id))
    }
    refresh()
    return { ok: true, message: isNew ? '模型已添加' : '模型已更新' }
  } catch (error) {
    return fail(error)
  }
}

export async function approveModelRequest(reviewId: number, formData: FormData): Promise<ActionResult> {
  try {
    const admin = await requireAdmin()
    const input = parseModel(formData)
    const note = String(formData.get('note') ?? '').trim().slice(0, 1000)
    // Claiming the review inside the transaction makes a repeated or concurrent
    // submit a no-op instead of creating a second model under a different ID.
    const linkedExisting = await db.transaction(async (tx) => {
      const [review] = await tx
        .update(reviews)
        .set({
          status: 'approved',
          decidedBy: admin.id,
          reviewNote: note,
          decidedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(reviews.id, reviewId),
            eq(reviews.kind, 'model'),
            notInArray(reviews.status, ['approved', 'withdrawn']),
          ),
        )
        .returning({ targetId: reviews.targetId })
      if (!review) throw new UserFacingError('该申请不存在、已通过或已被撤回')
      const [exists] = await tx.select({ id: models.id }).from(models).where(eq(models.id, input.id))
      if (!exists) await tx.insert(models).values(input)
      await tx
        .update(modelRequests)
        .set({ status: 'approved', modelId: input.id, updatedAt: new Date() })
        .where(eq(modelRequests.id, review.targetId))
      return Boolean(exists)
    })
    await logEvent(reviewId, admin.id, 'approved', linkedExisting ? `关联已有模型 ${input.id}` : `新增模型 ${input.id}`)
    refresh()
    return { ok: true, message: '模型已上线' }
  } catch (error) {
    return fail(error)
  }
}

export async function setPromptListing(promptId: number, listed: boolean): Promise<ActionResult> {
  try {
    await requireAdmin()
    z.int().positive().parse(promptId)
    z.boolean().parse(listed)
    const [updated] = await db
      .update(prompts)
      .set({
        platformStatus: listed ? 'approved' : 'unlisted',
        updatedAt: new Date(),
        ...(listed
          ? {
              sortOrder: sql`(select coalesce(max("sortOrder"), 0) + 10 from prompts where "platformStatus" = 'approved')`,
            }
          : {}),
      })
      .where(and(eq(prompts.id, promptId), listed ? unlistedPromptFilter : eq(prompts.platformStatus, 'approved')))
      .returning({ id: prompts.id })
    if (!updated) throw new UserFacingError('提示词已不存在或状态已变化，请刷新后重试')
    refresh()
    return { ok: true, message: listed ? '提示词已重新上架' : '提示词已移至「已下架」' }
  } catch (error) {
    return fail(error)
  }
}

export async function movePlatformPrompt(previousIds: number[], from: number, to: number): Promise<ActionResult> {
  try {
    await requireAdmin()
    const ids = z.array(z.int().positive()).min(2).parse(previousIds)
    const index = z.int().min(0).lt(ids.length)
    index.parse(from)
    index.parse(to)
    if (from === to) return { ok: true }

    await db.transaction(async (tx) => {
      // Lock by immutable ID, then compare the latest order with the admin's view.
      const listed = await tx
        .select({ id: prompts.id, sortOrder: prompts.sortOrder })
        .from(prompts)
        .where(eq(prompts.platformStatus, 'approved'))
        .orderBy(prompts.id)
        .for('update')
      listed.sort((a, b) => a.sortOrder - b.sortOrder || a.id - b.id)
      if (listed.length !== ids.length || listed.some((row, i) => row.id !== ids[i])) {
        throw new UserFacingError('平台提示词列表已变化，请按最新顺序重新拖动')
      }

      const [moved] = ids.splice(from, 1)
      ids.splice(to, 0, moved)
      await tx.execute(sql`
        update ${prompts} as p
        set "sortOrder" = ranking.pos * 10, "updatedAt" = now()
        from unnest(${sql.param(ids)}::int[]) with ordinality as ranking(id, pos)
        where p.id = ranking.id and p."platformStatus" = 'approved'
          and p."sortOrder" <> ranking.pos * 10
      `)
    })
    refresh()
    return { ok: true, message: '提示词顺序已保存' }
  } catch (error) {
    return fail(error)
  }
}

const promptMetaSchema = z.object({
  sortOrder: z.coerce.number().int().min(0).max(100000).optional(),
  timeLimitSec: promptTimeLimitSchema,
  category: promptCategorySchema,
})

export async function updatePromptMeta(promptId: number, formData: FormData): Promise<ActionResult> {
  try {
    await requireAdmin()
    const input = await promptMetaSchema.parseAsync({
      sortOrder: formData.get('sortOrder') ?? undefined,
      timeLimitSec: formData.get('timeLimitSec'),
      category: formData.get('category'),
    })
    const [updated] = await db
      .update(prompts)
      .set({ ...input, updatedAt: new Date() })
      .where(and(eq(prompts.id, promptId), eq(prompts.platformStatus, 'approved')))
      .returning({ id: prompts.id })
    if (!updated) throw new UserFacingError('提示词已不存在或已下架，请刷新后重试')
    refresh()
    return { ok: true, message: '已保存' }
  } catch (error) {
    return fail(error)
  }
}

const platformPromptSchema = z.object({
  title: z.string().trim().min(2).max(80),
  summary: z.string().trim().max(200),
  body: promptBodySchema,
  category: promptCategorySchema,
  timeLimitSec: promptTimeLimitSchema,
})

export async function createPlatformPrompt(formData: FormData): Promise<ActionResult> {
  try {
    const admin = await requireAdmin()
    const input = await platformPromptSchema.parseAsync({
      title: formData.get('title'),
      summary: formData.get('summary') ?? '',
      body: formData.get('body'),
      category: formData.get('category'),
      timeLimitSec: formData.get('timeLimitSec'),
    })
    await db.insert(prompts).values({
      ...input,
      summary: input.summary || input.title,
      ownerId: admin.id,
      platformStatus: 'approved',
      sortOrder: sql`(select coalesce(max("sortOrder"), 0) + 10 from prompts where "platformStatus" = 'approved')`,
    })
    refresh()
    return { ok: true, message: '平台提示词已发布' }
  } catch (error) {
    return fail(error)
  }
}

export async function unlistResult(resultId: number): Promise<ActionResult> {
  try {
    await requireAdmin()
    await db
      .update(results)
      .set({ platformStatus: 'rejected', updatedAt: new Date() })
      .where(eq(results.id, resultId))
    refresh()
    return { ok: true, message: '结果已下架' }
  } catch (error) {
    return fail(error)
  }
}

export async function setUserRole(userId: string, role: 'admin' | 'user'): Promise<ActionResult> {
  try {
    const admin = await requireAdmin()
    if (userId === admin.id) throw new UserFacingError('不能修改自己的角色')
    if (role !== 'admin' && role !== 'user') throw new UserFacingError('角色无效')
    const [updated] = await db
      .update(user)
      .set({ role, updatedAt: new Date() })
      .where(eq(user.id, userId))
      .returning({ id: user.id })
    if (!updated) throw new UserFacingError('用户不存在')
    refresh()
    return { ok: true, message: role === 'admin' ? '已设为管理员' : '已取消管理员' }
  } catch (error) {
    return fail(error)
  }
}

export async function updateHarnessSettings(formData: FormData): Promise<ActionResult> {
  try {
    await requireAdmin()
    const input = harnessSettingsSchema.parse({
      enabled: formData.get('enabled') === 'on',
      model: formData.get('model'),
      approveThreshold: Number(formData.get('approveThreshold')) / 100,
      rejectThreshold: Number(formData.get('rejectThreshold')) / 100,
      rubric: String(formData.get('rubric') ?? ''),
      defaultTimeLimitSec: Number(formData.get('defaultTimeLimitMin')) * 60,
      maxTimeLimitSec: Number(formData.get('maxTimeLimitMin')) * 60,
    })
    if (input.defaultTimeLimitSec > input.maxTimeLimitSec) {
      throw new UserFacingError('默认时限不能超过最大时限')
    }
    await saveHarnessSettings(input)
    refresh()
    return { ok: true, message: 'AI 审核设置已保存' }
  } catch (error) {
    return fail(error)
  }
}
