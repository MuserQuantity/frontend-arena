import { and, desc, eq, inArray, ne, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import {
  modelRequests,
  models,
  prompts,
  results,
  reviewEvents,
  reviews,
  user,
  type HarnessCheck,
} from '@/lib/db/schema'
import {
  MAX_DAILY_REVIEWS,
  MAX_OPEN_REVIEWS,
  OPEN_REVIEW_STATUSES,
  type ReviewKind,
  type ReviewStatus,
} from '@/lib/constants'
import { getHarnessSettings, type HarnessSettings } from './settings'
import {
  modelRequestChecks,
  normalizeModelName,
  promptChecks,
  resultChecks,
} from './checks'
import { judgeModelRequest, judgePrompt, judgeResult, type JudgeVerdict } from './judge'

type ReviewWriter = Pick<typeof db, 'insert'>
type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0]
export const reviewTargetColumns = {
  id: reviews.id,
  kind: reviews.kind,
  targetId: reviews.targetId,
  userId: reviews.userId,
  status: reviews.status,
}
type ReviewTarget = Pick<typeof reviews.$inferSelect, keyof typeof reviewTargetColumns>

export class ReviewLimitError extends Error {}

export async function logEvent(reviewId: number, actor: string, action: string, note = '', writer: ReviewWriter = db) {
  await writer.insert(reviewEvents).values({ reviewId, actor, action, note })
}

/**
 * Queues a review, or throws ReviewLimitError. Change the target in the same
 * transaction, so a refused submission leaves it as it was.
 */
export async function createReview(kind: ReviewKind, targetId: number, userId: string, tx: Transaction) {
  // Locking the user row makes concurrent submissions count one after another.
  const [submitter] = await tx.select({ role: user.role }).from(user).where(eq(user.id, userId)).for('no key update')
  if (submitter?.role !== 'admin') {
    // Withdrawn and rejected reviews count towards the day: each one may have used an AI call.
    const [{ open, today }] = await tx
      .select({
        open: sql<number>`(count(*) filter (where ${inArray(reviews.status, [...OPEN_REVIEW_STATUSES])}))::int`,
        today: sql<number>`(count(*) filter (where ${reviews.createdAt} > now() - interval '24 hours'))::int`,
      })
      .from(reviews)
      .where(eq(reviews.userId, userId))
    if (open >= MAX_OPEN_REVIEWS) {
      throw new ReviewLimitError(`你已有 ${open} 个申请在审核中（上限 ${MAX_OPEN_REVIEWS} 个），请等待审核完成或撤回后再提交`)
    }
    if (today >= MAX_DAILY_REVIEWS) {
      throw new ReviewLimitError(`24 小时内最多提交 ${MAX_DAILY_REVIEWS} 次审核，请稍后再试`)
    }
  }
  const [row] = await tx
    .insert(reviews)
    .values({ kind, targetId, userId, status: 'queued' })
    .returning({ id: reviews.id })
  await logEvent(row.id, userId, 'submitted', '', tx)
  return row.id
}

/** Lock the prompt before its review, just as edit, delete and resubmit do. */
export async function lockCurrentPrompt(tx: Transaction, review: ReviewTarget) {
  const expected = review.status === 'approved' || review.status === 'rejected' ? review.status : 'pending'
  const [target] = await tx
    .select({ id: prompts.id })
    .from(prompts)
    .where(
      and(
        eq(prompts.id, review.targetId),
        eq(prompts.ownerId, review.userId),
        eq(prompts.platformStatus, expected),
      ),
    )
    .for('update')
  if (!target) return false

  // A resubmission may have committed while we were waiting for the lock.
  const [latest] = await tx
    .select({ id: reviews.id })
    .from(reviews)
    .where(and(eq(reviews.kind, 'prompt'), eq(reviews.targetId, target.id)))
    .orderBy(desc(reviews.id))
    .limit(1)
  return latest?.id === review.id
}

/** Mirror a review outcome in the same transaction as the decision. */
export async function applyTargetStatus(
  kind: string,
  targetId: number,
  status: ReviewStatus,
  writer: Transaction,
) {
  const now = new Date()
  if (kind === 'prompt' || kind === 'result') {
    const platformStatus =
      status === 'approved'
        ? 'approved'
        : status === 'rejected'
          ? 'rejected'
          : status === 'withdrawn'
            ? 'none'
            : 'pending'
    if (kind === 'prompt') {
      await writer
        .update(prompts)
        .set({
          platformStatus,
          updatedAt: now,
          ...(platformStatus === 'approved'
            ? {
                sortOrder: sql`(select coalesce(max("sortOrder"), 0) + 10 from prompts where "platformStatus" = 'approved' and id <> ${targetId})`,
              }
            : {}),
        })
        .where(and(eq(prompts.id, targetId), inArray(prompts.platformStatus, ['pending', 'approved', 'rejected'])))
    } else {
      await writer
        .update(results)
        .set({ platformStatus, updatedAt: now })
        .where(eq(results.id, targetId))
    }
    return
  }
  if (kind === 'model') {
    const requestStatus =
      status === 'approved' ? 'approved' : status === 'rejected' ? 'rejected' : status === 'withdrawn' ? 'withdrawn' : 'pending'
    await writer
      .update(modelRequests)
      .set({ status: requestStatus, updatedAt: now })
      .where(eq(modelRequests.id, targetId))
  }
}

type Evaluation =
  | { missing: true }
  | {
      missing: false
      checks: HarnessCheck[]
      runJudge: () => Promise<JudgeVerdict>
    }

async function evaluate(review: ReviewTarget, settings: HarnessSettings): Promise<Evaluation> {
  if (review.kind === 'result') {
    const [row] = await db
      .select({
        html: results.html,
        thumbnail: results.thumbnail,
        durationSec: results.durationSec,
        effort: results.effort,
        agent: results.agent,
        provider: results.provider,
        modelId: results.modelId,
        promptTitle: prompts.title,
        promptBody: prompts.body,
        promptStatus: prompts.platformStatus,
        timeLimitSec: prompts.timeLimitSec,
        modelName: models.name,
        modelStatus: models.status,
      })
      .from(results)
      .innerJoin(prompts, eq(prompts.id, results.promptId))
      .leftJoin(models, eq(models.id, results.modelId))
      .where(eq(results.id, review.targetId))
      .limit(1)
    if (!row) return { missing: true }
    const checks = resultChecks({
      html: row.html,
      durationSec: row.durationSec,
      timeLimitSec: row.timeLimitSec,
      promptListed: row.promptStatus === 'approved',
      modelActive: row.modelStatus === 'active',
    })
    return {
      missing: false,
      checks,
      runJudge: () =>
        judgeResult({
          model: settings.model,
          rubric: settings.rubric,
          promptTitle: row.promptTitle,
          promptBody: row.promptBody,
          modelName: row.modelName ?? row.modelId,
          html: row.html,
          thumbnail: row.thumbnail,
          durationSec: row.durationSec,
          timeLimitSec: row.timeLimitSec,
          effort: row.effort,
          agent: row.agent,
          provider: row.provider,
          checks,
        }),
    }
  }

  if (review.kind === 'prompt') {
    const [row] = await db
      .select()
      .from(prompts)
      .where(
        and(
          eq(prompts.id, review.targetId),
          eq(prompts.ownerId, review.userId),
          eq(prompts.platformStatus, 'pending'),
        ),
      )
    if (!row) return { missing: true }
    const listed = await db
      .select({ title: prompts.title })
      .from(prompts)
      .where(and(eq(prompts.platformStatus, 'approved'), ne(prompts.id, row.id)))
    const existingTitles = listed.map((p) => p.title)
    const checks = promptChecks({
      title: row.title,
      body: row.body,
      timeLimitSec: row.timeLimitSec,
      maxTimeLimitSec: settings.maxTimeLimitSec,
      duplicateTitle: existingTitles.some((t) => t.trim() === row.title.trim()),
    })
    return {
      missing: false,
      checks,
      runJudge: () =>
        judgePrompt({
          model: settings.model,
          rubric: settings.rubric,
          title: row.title,
          summary: row.summary,
          body: row.body,
          category: row.category,
          timeLimitSec: row.timeLimitSec,
          existingTitles,
          checks,
        }),
    }
  }

  if (review.kind === 'model') {
    const [row] = await db
      .select()
      .from(modelRequests)
      .where(eq(modelRequests.id, review.targetId))
      .limit(1)
    if (!row) return { missing: true }
    const allModels = await db.select({ id: models.id, name: models.name }).from(models)
    const key = normalizeModelName(row.name)
    const existing = allModels.find(
      (m) => normalizeModelName(m.name) === key || normalizeModelName(m.id) === key,
    )
    const pendingDupes = await db
      .select({ id: modelRequests.id, name: modelRequests.name })
      .from(modelRequests)
      .where(and(eq(modelRequests.status, 'pending'), ne(modelRequests.id, row.id)))
    const checks = modelRequestChecks({
      existingModel: existing?.name ?? null,
      pendingDuplicate: pendingDupes.some((r) => normalizeModelName(r.name) === key),
    })
    return {
      missing: false,
      checks,
      runJudge: () =>
        judgeModelRequest({
          model: settings.model,
          rubric: settings.rubric,
          name: row.name,
          vendor: row.vendor,
          url: row.url,
          note: row.note,
          existingModels: allModels.map((m) => m.name),
          checks,
        }),
    }
  }

  return { missing: true }
}

type Decision = {
  status: Extract<ReviewStatus, 'approved' | 'rejected' | 'needs_human'>
  verdict: string | null
  confidence: number | null
  summary: string
  checks: HarnessCheck[]
  error: string
  event: string
}

function decide(
  kind: string,
  checks: HarnessCheck[],
  settings: HarnessSettings,
  judge: { verdict?: JudgeVerdict; error?: string } | null,
): Decision {
  const hardFails = checks.filter((c) => c.severity === 'hard' && !c.pass)
  if (hardFails.length) {
    return {
      status: 'rejected',
      verdict: 'reject',
      confidence: 1,
      summary: `未通过硬性检查：${hardFails.map((c) => `${c.label}（${c.detail}）`).join('；')}。`,
      checks,
      error: '',
      event: 'auto_rejected',
    }
  }
  if (!judge) {
    return {
      status: 'needs_human',
      verdict: null,
      confidence: null,
      summary: 'AI 审核已关闭，确定性检查已通过，转交管理员人工审核。',
      checks,
      error: '',
      event: 'escalated',
    }
  }
  if (!judge.verdict) {
    return {
      status: 'needs_human',
      verdict: null,
      confidence: null,
      summary: 'AI 审核调用失败，转交管理员人工审核。',
      checks,
      error: judge.error ?? 'unknown error',
      event: 'escalated',
    }
  }

  const v = judge.verdict
  // Only a screenshot the AI is sure about can be listed without an admin.
  if (v.thumbnail) {
    checks = [...checks, { id: 'thumbnail-review', label: '缩略图核对', severity: 'soft', ...v.thumbnail }]
  }
  const merged: HarnessCheck[] = [
    ...checks,
    ...v.checks.map((c, i) => ({
      id: `ai-${i}`,
      label: c.label,
      pass: c.pass,
      severity: 'ai' as const,
      detail: c.detail,
    })),
  ]
  const softFail = checks.some((c) => c.severity === 'soft' && !c.pass)
  const base = { verdict: v.verdict, confidence: v.confidence, summary: v.summary, checks: merged, error: '' }

  if (v.verdict === 'reject' && v.confidence >= settings.rejectThreshold) {
    return { ...base, status: 'rejected', event: 'auto_rejected' }
  }
  // Model requests always need an admin to configure the new model, and soft
  // check failures mean the AI may be missing context — both go to a human.
  if (
    v.verdict === 'approve' &&
    v.confidence >= settings.approveThreshold &&
    !softFail &&
    kind !== 'model'
  ) {
    return { ...base, status: 'approved', event: 'auto_approved' }
  }
  return { ...base, status: 'needs_human', event: 'escalated' }
}

/**
 * Runs deterministic checks, then the AI judge, and either auto-decides or
 * escalates to the admin queue. Safe to call repeatedly: only a review in
 * `queued` / `needs_human` can be claimed.
 */
export async function runReview(reviewId: number) {
  const [claimed] = await db
    .update(reviews)
    .set({ status: 'ai_reviewing', aiError: '', updatedAt: new Date() })
    .where(and(eq(reviews.id, reviewId), inArray(reviews.status, ['queued', 'needs_human'])))
    .returning({ ...reviewTargetColumns, updatedAt: reviews.updatedAt })
  if (!claimed) return

  // An admin can decide and start another run while the previous AI call is still in flight.
  const stillClaimed = and(
    eq(reviews.id, reviewId),
    eq(reviews.status, 'ai_reviewing'),
    eq(reviews.updatedAt, claimed.updatedAt),
  )
  await logEvent(reviewId, 'harness', 'harness_started')

  try {
    const settings = await getHarnessSettings()
    const evaluation = await evaluate(claimed, settings)

    if (evaluation.missing) {
      const [withdrawn] = await db
        .update(reviews)
        .set({ status: 'withdrawn', aiSummary: '提交对象已删除或不再属于本次审核。', updatedAt: new Date() })
        .where(stillClaimed)
        .returning({ id: reviews.id })
      if (withdrawn) await logEvent(reviewId, 'harness', 'target_missing')
      return
    }

    const hardFail = evaluation.checks.some((c) => c.severity === 'hard' && !c.pass)
    let judge: { verdict?: JudgeVerdict; error?: string } | null = null
    if (!hardFail && settings.enabled) {
      try {
        judge = { verdict: await evaluation.runJudge() }
      } catch (error) {
        console.error('[harness] judge failed', error)
        judge = { error: error instanceof Error ? error.message.slice(0, 500) : String(error) }
      }
    }

    const decision = decide(claimed.kind, evaluation.checks, settings, judge)
    const auto = decision.status !== 'needs_human'
    await db.transaction(async (tx) => {
      if (claimed.kind === 'prompt' && !(await lockCurrentPrompt(tx, claimed))) {
        await tx.update(reviews).set({ status: 'withdrawn', updatedAt: new Date() }).where(stillClaimed)
        return
      }
      const [updated] = await tx
        .update(reviews)
        .set({
          status: decision.status,
          aiVerdict: decision.verdict,
          aiConfidence: decision.confidence,
          aiSummary: decision.summary,
          aiChecks: decision.checks,
          aiModel: judge ? settings.model : '',
          aiError: decision.error,
          decidedBy: auto ? 'harness' : null,
          decidedAt: auto ? new Date() : null,
          updatedAt: new Date(),
        })
        .where(stillClaimed)
        .returning({ id: reviews.id })

      if (!updated) return
      await applyTargetStatus(claimed.kind, claimed.targetId, decision.status, tx)
      await logEvent(
        reviewId,
        'harness',
        decision.event,
        decision.confidence !== null ? `置信度 ${Math.round(decision.confidence * 100)}%` : '',
        tx,
      )
    })
  } catch (error) {
    console.error('[harness] review failed', error)
    const [updated] = await db
      .update(reviews)
      .set({
        status: 'needs_human',
        aiError: error instanceof Error ? error.message.slice(0, 500) : String(error),
        aiSummary: 'AI 审核执行异常，转交管理员人工审核。',
        updatedAt: new Date(),
      })
      .where(stillClaimed)
      .returning({ id: reviews.id })
    if (updated) await logEvent(reviewId, 'harness', 'escalated', '执行异常')
  }
}
