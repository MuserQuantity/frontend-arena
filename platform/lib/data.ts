import { and, asc, desc, eq, inArray, isNotNull, or, sql } from 'drizzle-orm'
import { db } from '@/lib/db'
import { modelRequests, models, prompts, results, reviews, user } from '@/lib/db/schema'
import { resultDisplayStatus, type PlatformStatus } from '@/lib/constants'

export type BoardModel = {
  id: string
  name: string
  vendor: string
  icon: string
  color: string
  releaseDate: string
}

export type BoardResult = {
  id: string
  model: Pick<BoardModel, 'id' | 'name' | 'color' | 'icon'>
  hasThumbnail: boolean
  durationSec: number
  effort: string
  agent: string
  provider: string
  notes: string
  status: PlatformStatus
  authorName: string
  authorNameKey: '平台' | null
  createdAt: string
}

export type BoardPrompt = {
  id: string
  title: string
  summary: string
  body?: string
  category: string
  status: PlatformStatus
  ownerName: string
  ownerNameKey: '平台' | '我' | null
  results: BoardResult[]
}

export type PreviewPrompt = Pick<BoardPrompt, 'title' | 'summary' | 'category' | 'status' | 'results'>
type PromptThumbnail = { id: string; modelId: string } | null
export type ListedPrompt = Omit<BoardPrompt, 'body' | 'results'> & {
  thumbnail: PromptThumbnail
  resultCount: number
  repeatedModels: boolean
  listed: true
}
export type BoardResults = Record<string, BoardResult[]>

const resultColumns = {
  id: results.publicId,
  promptId: prompts.publicId,
  model: { id: models.id, name: models.name, color: models.color, icon: models.icon },
  hasThumbnail: sql<boolean>`${results.thumbnail} is not null`,
  durationSec: results.durationSec,
  effort: results.effort,
  agent: results.agent,
  provider: results.provider,
  notes: results.notes,
  status: results.platformStatus,
  createdAt: results.createdAt,
  authorName: user.name,
}

type ResultRow = Omit<BoardResult, 'status' | 'createdAt' | 'authorName' | 'authorNameKey'> & {
  promptId: string
  status: string
  createdAt: Date
  authorName: string | null
}

function resultsByPrompt(rows: ResultRow[]): BoardResults {
  const byPrompt: BoardResults = {}
  for (const { promptId, ...r } of rows) {
    const group = (byPrompt[promptId] ??= [])
    group.push({
      ...r,
      status: r.status as PlatformStatus,
      authorName: r.authorName ?? '平台',
      authorNameKey: r.authorName == null ? ('平台' as const) : null,
      createdAt: r.createdAt.toISOString(),
    })
  }
  return byPrompt
}

// ISO dates (including month-only releases) sort lexically. Unknown dates go last.
const modelOrder = [
  sql`case when ${models.releaseDate} ~ '^[0-9]{4}(-[0-9]{2}){0,2}$' then ${models.releaseDate} end desc nulls last`,
  asc(models.sortOrder),
  asc(models.name),
  asc(models.id),
]

// Older unlist actions wrote 'none'. Only the system owner has no private drafts.
export const unlistedPromptFilter = or(
  eq(prompts.platformStatus, 'unlisted'),
  and(eq(prompts.ownerId, 'system'), eq(prompts.platformStatus, 'none')),
)

// Reviews reference a live prompt, not a snapshot. Do not show later personal edits in history.
export const privatePromptDraft = sql<boolean>`(${prompts.platformStatus} = 'none' and ${prompts.ownerId} <> 'system')`

export async function getActiveModels(): Promise<BoardModel[]> {
  return db
    .select({
      id: models.id,
      name: models.name,
      vendor: models.vendor,
      icon: models.icon,
      color: models.color,
      releaseDate: models.releaseDate,
    })
    .from(models)
    .where(eq(models.status, 'active'))
    .orderBy(...modelOrder)
}

const activeResultModel = and(eq(models.id, results.modelId), eq(models.status, 'active'))
const newestResultsFirst = [desc(results.createdAt), desc(results.id)]

// The anonymous homepage reuses the catalog for the picker. Both queries need
// one public result reference per prompt, never the image bytes or full history.
const latestThumbnail = db
  .selectDistinctOn([results.promptId], {
    promptId: results.promptId,
    id: results.publicId,
    modelId: results.modelId,
  })
  .from(results)
  .innerJoin(models, activeResultModel)
  .where(and(eq(results.platformStatus, 'approved'), isNotNull(results.thumbnail)))
  .orderBy(results.promptId, ...newestResultsFirst)
  .as('latest_thumbnail')

const thumbnail = { id: latestThumbnail.id, modelId: latestThumbnail.modelId }
const listedThumbnail = and(eq(latestThumbnail.promptId, prompts.id), eq(prompts.platformStatus, 'approved'))

/** Navigation, filters and totals share one lightweight catalog, without prompt bodies. */
export async function getPlatformIndex(): Promise<ListedPrompt[]> {
  const rows = await db
    .select({
      id: prompts.publicId,
      title: prompts.title,
      summary: prompts.summary,
      category: prompts.category,
      ownerName: user.name,
      thumbnail,
      resultCount: sql<number>`count(${models.id})::int`,
      repeatedModels: sql<boolean>`count(distinct ${models.id}) < count(${models.id})`,
    })
    .from(prompts)
    .leftJoin(user, eq(user.id, prompts.ownerId))
    .leftJoin(results, and(eq(results.promptId, prompts.id), eq(results.platformStatus, 'approved')))
    .leftJoin(models, activeResultModel)
    .leftJoin(latestThumbnail, listedThumbnail)
    .where(eq(prompts.platformStatus, 'approved'))
    .groupBy(prompts.id, user.name, thumbnail.id, thumbnail.modelId)
    .orderBy(asc(prompts.sortOrder), asc(prompts.id))
  return rows.map((p) => ({
    ...p,
    status: 'approved',
    listed: true,
    ownerName: p.ownerName ?? '平台',
    ownerNameKey: p.ownerName == null ? ('平台' as const) : null,
  }))
}

export async function getPlatformResults(promptIds: string[]): Promise<BoardResults> {
  if (!promptIds.length) return {}
  const rows = await db
    .select(resultColumns)
    .from(results)
    .innerJoin(prompts, and(eq(prompts.id, results.promptId), eq(prompts.platformStatus, 'approved')))
    .innerJoin(models, activeResultModel)
    .leftJoin(user, eq(user.id, results.userId))
    .where(and(eq(results.platformStatus, 'approved'), inArray(prompts.publicId, promptIds)))
    .orderBy(...newestResultsFirst)
  return resultsByPrompt(rows)
}

/** The signed-in user's own prompts and submissions, including unlisted runs. */
export async function getPersonalBoard(userId: string) {
  const promptRows = await db
    .select({
      internalId: prompts.id,
      id: prompts.publicId,
      title: prompts.title,
      summary: prompts.summary,
      body: prompts.body,
      category: prompts.category,
      status: prompts.platformStatus,
    })
    .from(prompts)
    .where(eq(prompts.ownerId, userId))
    .orderBy(desc(prompts.createdAt))
  if (!promptRows.length) return []
  const resultRows = await db
    .select(resultColumns)
    .from(results)
    .innerJoin(prompts, eq(prompts.id, results.promptId))
    .innerJoin(models, eq(models.id, results.modelId))
    .leftJoin(user, eq(user.id, results.userId))
    .where(and(eq(results.userId, userId), eq(prompts.ownerId, userId)))
    .orderBy(...newestResultsFirst)
  const byPrompt = resultsByPrompt(resultRows)
  return promptRows.map((p) => ({
    ...p,
    status: p.status as PlatformStatus,
    ownerName: '我',
    ownerNameKey: '我' as const,
    results: (byPrompt[p.id] ?? []).map((r) => ({ ...r, status: resultDisplayStatus(r.status, p.status) })),
  }))
}

/** Only the authenticated v1 API accepts or returns legacy prompt numbers. */
export async function getSubmitPrompts(userId: string, publicId?: string) {
  const rows = await db
    .select({
      id: prompts.id,
      publicId: prompts.publicId,
      title: prompts.title,
      body: prompts.body,
      category: prompts.category,
      status: prompts.platformStatus,
    })
    .from(prompts)
    .where(
      and(
        or(eq(prompts.platformStatus, 'approved'), eq(prompts.ownerId, userId)),
        publicId ? eq(prompts.publicId, publicId) : undefined,
      ),
    )
    .orderBy(
      asc(prompts.sortOrder),
      sql`case when ${prompts.platformStatus} = 'approved' then ${prompts.id} end`,
      desc(prompts.createdAt),
    )
  return rows.map(({ status, ...p }) => ({ ...p, listed: status === 'approved' }))
}

export type SubmitPrompt = Awaited<ReturnType<typeof getSubmitPrompts>>[number]

export type AgentPrompt = {
  id: string
  title: string
  summary: string
  category: string
  listed: boolean
  thumbnail: PromptThumbnail
}

/** Prompts available in the agent quick-run picker: listed platform prompts plus the signed-in user's own. */
export async function getAgentPrompts(userId?: string | null): Promise<AgentPrompt[]> {
  const rows = await db
    .select({
      id: prompts.publicId,
      title: prompts.title,
      summary: prompts.summary,
      category: prompts.category,
      status: prompts.platformStatus,
      thumbnail,
    })
    .from(prompts)
    .leftJoin(latestThumbnail, listedThumbnail)
    .where(
      userId
        ? or(eq(prompts.platformStatus, 'approved'), eq(prompts.ownerId, userId))
        : eq(prompts.platformStatus, 'approved'),
    )
    .orderBy(
      asc(prompts.sortOrder),
      sql`case when ${prompts.platformStatus} = 'approved' then ${prompts.id} end`,
      desc(prompts.createdAt),
    )
  return rows.map(({ status, ...p }) => ({ ...p, listed: status === 'approved' }))
}

export async function getModelStats() {
  const rows = await db
    .select({
      modelId: results.modelId,
      count: sql<number>`count(*)::int`,
      // Imported results without a recorded run time store 0; leave them out of the average.
      avgSec: sql<number>`coalesce(round(avg(nullif(${results.durationSec}, 0))), 0)::int`,
    })
    .from(results)
    .innerJoin(prompts, eq(prompts.id, results.promptId))
    .where(and(eq(results.platformStatus, 'approved'), eq(prompts.platformStatus, 'approved')))
    .groupBy(results.modelId)
  return new Map(rows.map((r) => [r.modelId, r]))
}

export async function getModelsWithMeta() {
  return db
    .select()
    .from(models)
    .orderBy(...modelOrder)
}


export async function getMyResults(userId: string) {
  const rows = await db
    .select({
      id: results.id,
      publicId: results.publicId,
      promptTitle: prompts.title,
      promptStatus: prompts.platformStatus,
      promptOwner: prompts.ownerId,
      modelId: results.modelId,
      modelName: models.name,
      durationSec: results.durationSec,
      effort: results.effort,
      agent: results.agent,
      provider: results.provider,
      status: results.platformStatus,
      createdAt: results.createdAt,
    })
    .from(results)
    .innerJoin(prompts, eq(prompts.id, results.promptId))
    .leftJoin(models, eq(models.id, results.modelId))
    .where(eq(results.userId, userId))
    .orderBy(desc(results.createdAt))
    .limit(200)
  return rows.map(({ promptOwner, ...r }) => ({
    ...r,
    promptHidden: !(r.promptStatus === 'approved' || promptOwner === userId),
    createdAt: r.createdAt.toISOString(),
  }))
}

export async function getMyReviews(userId: string) {
  const rows = await db
    .select()
    .from(reviews)
    .where(eq(reviews.userId, userId))
    .orderBy(desc(reviews.createdAt))
    .limit(100)
  return describeReviews(rows, true)
}

export type ReviewListItem = {
  id: number
  kind: string
  targetId: number
  status: string
  aiVerdict: string | null
  aiConfidence: number | null
  aiSummary: string
  /** True when an admin (not Harness) made the final approve/reject call. */
  humanDecision: boolean
  reviewNote: string
  createdAt: string
  updatedAt: string
  submitter: string
  submitterKey: '未知用户' | null
  title: string
  titleKey: '（已删除）' | '（提示词已删除）' | '未公开提示词' | null
  subtitle: string
}

/** Attach a human-readable title for each review target. */
export async function describeReviews(
  rows: (typeof reviews.$inferSelect)[],
  personal = false,
): Promise<ReviewListItem[]> {
  if (!rows.length) return []
  const ids = (kind: string) => rows.filter((r) => r.kind === kind).map((r) => r.targetId)
  const promptIds = ids('prompt')
  const resultIds = ids('result')
  const modelReqIds = ids('model')
  const userIds = [...new Set(rows.map((r) => r.userId))]

  const [promptRows, resultRows, reqRows, userRows] = await Promise.all([
    promptIds.length
      ? db
          .select({
            id: prompts.id,
            title: prompts.title,
            category: prompts.category,
            privateDraft: privatePromptDraft,
          })
          .from(prompts)
          .where(inArray(prompts.id, promptIds))
      : [],
    resultIds.length
      ? db
          .select({
            id: results.id,
            promptTitle: prompts.title,
            promptStatus: prompts.platformStatus,
            promptOwner: prompts.ownerId,
            resultUserId: results.userId,
            modelName: models.name,
            modelId: results.modelId,
            durationSec: results.durationSec,
          })
          .from(results)
          .leftJoin(prompts, eq(prompts.id, results.promptId))
          .leftJoin(models, eq(models.id, results.modelId))
          .where(inArray(results.id, resultIds))
      : [],
    modelReqIds.length
      ? db
          .select({ id: modelRequests.id, name: modelRequests.name, vendor: modelRequests.vendor })
          .from(modelRequests)
          .where(inArray(modelRequests.id, modelReqIds))
      : [],
    db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, userIds)),
  ])

  const pMap = new Map(promptRows.map((p) => [p.id, p]))
  const rMap = new Map(resultRows.map((r) => [r.id, r]))
  const mMap = new Map(reqRows.map((m) => [m.id, m]))
  const uMap = new Map(userRows.map((u) => [u.id, u.name]))

  return rows.map((r) => {
    let title = ''
    let titleKey: ReviewListItem['titleKey'] = '（已删除）'
    let subtitle = ''
    if (r.kind === 'prompt') {
      const p = pMap.get(r.targetId)
      if (p) {
        const hidden = !personal && p.privateDraft
        if (hidden) {
          titleKey = '未公开提示词'
        } else {
          title = p.title
          titleKey = null
        }
        subtitle = hidden ? '' : p.category
      }
    } else if (r.kind === 'result') {
      const res = rMap.get(r.targetId)
      if (res) {
        if (!res.promptTitle) {
          titleKey = '（提示词已删除）'
        } else {
          const hidden = personal
            ? !(res.promptStatus === 'approved' || res.promptOwner === res.resultUserId)
            : res.promptStatus === 'none' && res.promptOwner !== 'system'
          if (hidden) {
            titleKey = '未公开提示词'
          } else {
            title = res.promptTitle
            titleKey = null
          }
        }
        subtitle = res.modelName ?? res.modelId
      }
    } else if (r.kind === 'model') {
      const m = mMap.get(r.targetId)
      if (m) {
        title = m.name
        titleKey = null
        subtitle = m.vendor
      }
    }
    const submitterName = uMap.get(r.userId)
    return {
      id: r.id,
      kind: r.kind,
      targetId: r.targetId,
      status: r.status,
      aiVerdict: r.aiVerdict,
      aiConfidence: r.aiConfidence,
      aiSummary: r.aiSummary,
      humanDecision:
        Boolean(r.decidedBy) &&
        r.decidedBy !== 'harness' &&
        (r.status === 'approved' || r.status === 'rejected'),
      reviewNote: r.reviewNote ?? '',
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      submitter: submitterName ?? '未知用户',
      submitterKey: submitterName == null ? '未知用户' : null,
      title,
      titleKey,
      subtitle,
    }
  })
}
